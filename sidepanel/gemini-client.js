/**
 * BDRIS AI Co-Pilot - Gemini Vision Extraction Engine
 * Uses a selectable supported model with a single explicit fallback.
 * Optimized for Bangladesh National ID (NID), EPI Card, and BDRIS Forms.
 */

class GeminiClient {
  static DEFAULT_MODEL = 'gemini-3.8-flash';
  static FALLBACK_MODEL = 'gemini-3.5-flash-lite';

  constructor(apiKey, modelName = GeminiClient.DEFAULT_MODEL) {
    this.apiKey = String(apiKey || '').trim();
    this.modelName = this.normalizeModelName(modelName);
    this.requestDiagnostics = [];
  }

  normalizeModelName(model) {
    const clean = String(model || '').replace(/^models\//, '').trim();
    const supported = new Set([
      GeminiClient.DEFAULT_MODEL,
      GeminiClient.FALLBACK_MODEL
    ]);
    return supported.has(clean) ? clean : GeminiClient.DEFAULT_MODEL;
  }

  async requestGeminiPayload(payload, onStatus, statusLabel = 'এআই মডেল') {
    const preferredModel = this.modelName;
    const models = [
      preferredModel,
      ...(preferredModel === GeminiClient.DEFAULT_MODEL ? [GeminiClient.FALLBACK_MODEL] : [GeminiClient.DEFAULT_MODEL])
    ];
    const failureReasons = [];
    let lastError = null;

    for (const model of models) {
      if (onStatus) onStatus(`${statusLabel} (${model}) দিয়ে পড়া হচ্ছে...`);
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 18000);
        let response;
        try {
          response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
            body: JSON.stringify(payload),
            signal: controller.signal
          });
        } finally {
          clearTimeout(timeoutId);
        }

        if (response.ok) {
          const data = await response.json();
          this.modelName = model;
          this.requestDiagnostics.push({
            requestedModel: preferredModel,
            actualModel: model,
            usedFallback: model !== preferredModel,
            fallbackReason: model !== preferredModel ? (failureReasons[0] || 'RETRY') : ''
          });
          return data;
        }

        const body = await response.text();
        let message = `API Error (${response.status}) on ${model}`;
        try {
          const parsed = JSON.parse(body);
          if (parsed.error?.message) message = parsed.error.message;
        } catch {}
        lastError = new Error(message);
        failureReasons.push(`HTTP_${response.status}`);
        if (![404, 429, 500, 502, 503, 504].includes(response.status)) break;
      } catch (error) {
        const reason = error.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR';
        failureReasons.push(reason);
        lastError = error.name === 'AbortError' ? new Error(`Model ${model} timed out.`) : error;
      }
    }

    this.requestDiagnostics.push({
      requestedModel: preferredModel,
      actualModel: '',
      usedFallback: false,
      fallbackReason: failureReasons[0] || 'REQUEST_FAILED'
    });
    throw lastError || new Error('Gemini API কল সফল হয়নি। API Key ও ইন্টারনেট সংযোগ পরীক্ষা করুন।');
  }

  parseJsonResponse(data) {
    const candidate = (data.candidates?.[0]?.content?.parts || [])
      .map((part) => typeof part.text === 'string' ? part.text : '')
      .filter(Boolean)
      .join('\n');
    if (!candidate) {
      const reason = data.promptFeedback?.blockReason;
      throw new Error(reason ? `Gemini অনুরোধটি ব্লক করেছে: ${reason}` : 'Gemini থেকে কোনো পাঠযোগ্য তথ্য পাওয়া যায়নি।');
    }
    try {
      return JSON.parse(candidate);
    } catch {
      const match = candidate.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
      const cleaned = candidate.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned);
    }
  }

  normalizeBirthOrder(person) {
    if (!person || typeof person !== 'object') return '';
    const order = String(person.birthOrder || '')
      .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      .replace(/[^0-9]/g, '');
    const evidence = String(person.birthOrderEvidence || '').trim();
    const evidenceMatch = evidence.match(/(?:কততম(?:\s*সন্তান)?|সন্তানের?\s*(?:ক্রম|সংখ্যা)|সন্তান\s*ক্রম|birth[ -]?order|order of birth|nth child)[^0-9০-৯]{0,12}([1-5]|[১-৫])/i);
    const evidenceOrder = evidenceMatch
      ? evidenceMatch[1].replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      : '';
    const supportedByEvidence = Boolean(order && evidenceOrder === order);
    person.birthOrder = supportedByEvidence ? String(Number(order)) : '';
    if (!supportedByEvidence) person.birthOrderEvidence = '';
    return person.birthOrder;
  }

  normalizeNidNumber(value) {
    const digits = String(value || '')
      .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      .replace(/[^0-9]/g, '');
    return [10, 13, 17].includes(digits.length) ? digits : '';
  }

  async extractCriticalApplicantAndParentFields(imagesBase64, parsedResult, onStatus) {
    const parts = [{ text: this.buildCriticalFieldsPrompt(parsedResult) }];
    for (const image of imagesBase64) {
      const raw = image.base64 || image.dataUrl || (typeof image === 'string' ? image : '');
      const data = String(raw || '').replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      if (!data) continue;
      parts.push({ inlineData: { mimeType: image.mimeType || 'image/jpeg', data } });
    }
    if (parts.length === 1) return {};
    const response = await this.requestGeminiPayload({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 }
    }, onStatus, 'গুরুত্বপূর্ণ তথ্য পুনরায় যাচাই');
    return this.parseJsonResponse(response);
  }

  buildCriticalFieldsPrompt(parsedResult = {}) {
    const fatherName = parsedResult.father?.nameBn || '';
    const motherName = parsedResult.mother?.nameBn || '';
    return `Second focused visual verification of Bangladesh NID/certificate images. Return ONLY JSON.

PERSON-TO-BE-REGISTERED NID NUMBER (highest priority):
- Inspect every uploaded image and both card sides.
- Locate the exact number printed beside "NID No", "NID Number", "জাতীয় পরিচয়পত্র নম্বর", "জাতীয় পরিচয়পত্র নং", or "ID NO".
- Copy all digits in order, preserve leading zeroes, convert Bengali digits to ASCII, remove spaces and hyphens.
- Accept only clearly readable 10, 13, or 17 digit NID. Never confuse DOB, card serial, voter number, QR/barcode data, or BRN with NID.
- If no explicit labelled NID number is readable, return an empty string. Never guess.

PARENTS' NAMES:
- On Bangladesh NID, read "পিতা:" as fatherNameBn and "মাতা:" as motherNameBn. Do not confuse either with the cardholder's own name.
- Copy any printed English spelling in uppercase. If only Bengali is printed, transliterate the full name into uppercase Latin letters; do not translate or omit words.
- First-pass Bengali hints (verify against the image): father="${fatherName}", mother="${motherName}".

Return exactly:
{
  "personNid": "",
  "fatherNameBn": "",
  "fatherNameEn": "",
  "motherNameBn": "",
  "motherNameEn": ""
}`;
  }

  normalizeEnglishName(value) {
    return String(value || '')
      .replace(/\\./g, ' ')
      .replace(/\\s+/g, ' ')
      .trim()
      .toUpperCase();
  }

  buildCorrectionNamesPrompt(parsedResult = {}) {
    const personNameBn = parsedResult.person?.nameBn || '';
    const fatherNameBn = parsedResult.father?.nameBn || '';
    const motherNameBn = parsedResult.mother?.nameBn || '';
    return `Focused visual verification for the English names in a Bangladesh BDRIS CORRECTION application. Inspect every uploaded image again. Return ONLY JSON.

PERSON'S ENGLISH NAME:
- Identify the person whose birth-registration record is being corrected, not the applicant/operator.
- Read the exact English spelling beside labels such as "Name", "Name in English", "নাম (ইংরেজি)", or the English-name section of the certificate.
- If the source contains only the Bengali name, transliterate the full Bengali name into uppercase Latin letters. Preserve all name parts and order; do not translate the meaning.
- First-pass Bengali hint: "${personNameBn}". Do not use this hint as a substitute for checking the image.

FATHER'S ENGLISH NAME:
- Identify the father only from the father/পিতা relationship label or matching parent section.
- Copy the printed English spelling exactly when present. If only the Bengali father name is shown, transliterate the full name into uppercase Latin letters, preserving every part and order.
- First-pass Bengali hint: "${fatherNameBn}". Never copy the person's own name into this field.

MOTHER'S ENGLISH NAME:
- Identify the mother only from the mother/মাতা relationship label or matching parent section.
- Copy the printed English spelling exactly when present. If only the Bengali mother name is shown, transliterate the full name into uppercase Latin letters, preserving every part and order.
- First-pass Bengali hint: "${motherNameBn}". Never copy the person's or father's name into this field.

Do not invent a name when the person cannot be identified. Leave that field empty. The first-pass hints are only clues; the images are authoritative. Return exactly:
{
  "personNameEn": "",
  "personNameEnSource": "printed | transliterated | unavailable",
  "fatherNameEn": "",
  "fatherNameEnSource": "printed | transliterated | unavailable",
  "motherNameEn": "",
  "motherNameEnSource": "printed | transliterated | unavailable"
}`;
  }

  async extractCorrectionNames(imagesBase64, parsedResult, onStatus) {
    const parts = [{ text: this.buildCorrectionNamesPrompt(parsedResult) }];
    for (const image of imagesBase64) {
      const raw = image.base64 || image.dataUrl || (typeof image === 'string' ? image : '');
      const data = String(raw || '').replace(/^data:image\\/[a-zA-Z+]+;base64,/, '');
      if (!data) continue;
      parts.push({ inlineData: { mimeType: image.mimeType || 'image/jpeg', data } });
    }
    if (parts.length === 1) return {};
    const response = await this.requestGeminiPayload({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 }
    }, onStatus, 'সংশোধনের ইংরেজি নাম পুনরায় যাচাই');
    return this.parseJsonResponse(response);
  }

  async extractDocuments(imagesBase64, mode = 'new', locationPreset = null, onStatus = null, memoryContext = '') {
    if (!this.apiKey) {
      throw new Error('Gemini API Key সেট করা নেই! অনুগ্রহ করে সেটিংস থেকে আপনার API Key দিন।');
    }

    if (!imagesBase64 || imagesBase64.length === 0) {
      throw new Error('কোনো ডকুমেন্ট পাওয়া যায়নি। অনুগ্রহ করে NID বা টিকা কার্ড আপলোড করুন।');
    }

    this.requestDiagnostics = [];
    const basePromptText = this.buildPrompt(mode, locationPreset);
    const promptText = memoryContext
      ? `${basePromptText}\n\n${String(memoryContext).slice(0, 5000)}`
      : basePromptText;

    const parts = [{ text: promptText }];
    for (const img of imagesBase64) {
      const mime = img.mimeType || 'image/jpeg';
      const raw = img.base64 || img.dataUrl || (typeof img === 'string' ? img : '');
      const cleanBase64 = String(raw || '').replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      if (!cleanBase64) continue;
      parts.push({
        inlineData: {
          mimeType: mime,
          data: cleanBase64
        }
      });
    }

    const payload = {
      contents: [{ role: 'user', parts: parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1
      }
    };

    const data = await this.requestGeminiPayload(payload, onStatus, 'এআই মডেল');
    if (onStatus) onStatus('বাংলা ও ইংরেজি ফর্ম ডেটা সাজানো হচ্ছে...');
    const parsedResult = this.parseJsonResponse(data);

    if (mode === 'new' && parsedResult && typeof parsedResult === 'object') {
      parsedResult.person = parsedResult.person && typeof parsedResult.person === 'object' ? parsedResult.person : {};
      this.normalizeBirthOrder(parsedResult.person);
      parsedResult.applicant = parsedResult.applicant && typeof parsedResult.applicant === 'object' ? parsedResult.applicant : {};
      parsedResult.father = parsedResult.father && typeof parsedResult.father === 'object' ? parsedResult.father : {};
      parsedResult.mother = parsedResult.mother && typeof parsedResult.mother === 'object' ? parsedResult.mother : {};

      const firstPassNid = this.normalizeNidNumber(
        parsedResult.person.nid || parsedResult.person.nidNumber || parsedResult.person.nidNo ||
        parsedResult.applicant.nid || parsedResult.applicant.nidNumber || parsedResult.applicant.nidNo
      );
      const missingParentEnglish =
        (parsedResult.father.nameBn && !parsedResult.father.nameEn) ||
        (parsedResult.mother.nameBn && !parsedResult.mother.nameEn);
      const missingParentNames = !parsedResult.father.nameBn || !parsedResult.mother.nameBn;

      let nidStatus = firstPassNid ? 'first-pass-only' : 'not-found';
      let nidConflict = false;
      let criticalPassFailed = false;
      // Spend the additional Gemini request only when a critical field is missing.
      if (!firstPassNid || missingParentEnglish || missingParentNames) {
        try {
          if (onStatus) onStatus('NID নম্বর ও বাবা-মায়ের নাম দ্বিতীয়বার যাচাই করা হচ্ছে...');
        const focused = await this.extractCriticalApplicantAndParentFields(imagesBase64, parsedResult, onStatus);
        const focusedNid = this.normalizeNidNumber(focused.personNid || focused.applicantNid || focused.nid || focused.nidNumber);

        if (firstPassNid && focusedNid && firstPassNid !== focusedNid) {
          parsedResult.person.nid = '';
          nidStatus = 'conflict-needs-review';
          nidConflict = true;
        } else if (focusedNid) {
          parsedResult.person.nid = focusedNid;
          nidStatus = firstPassNid ? 'two-pass-match' : 'second-pass-only';
        } else {
          parsedResult.person.nid = firstPassNid || '';
          nidStatus = firstPassNid ? 'first-pass-only' : 'not-found';
        }

        if (focused.fatherNameBn) parsedResult.father.nameBn = focused.fatherNameBn;
        if (focused.fatherNameEn) parsedResult.father.nameEn = String(focused.fatherNameEn).toUpperCase().trim();
        if (focused.motherNameBn) parsedResult.mother.nameBn = focused.motherNameBn;
        if (focused.motherNameEn) parsedResult.mother.nameEn = String(focused.motherNameEn).toUpperCase().trim();
      } catch (error) {
        criticalPassFailed = true;
        parsedResult.person.nid = firstPassNid || '';
        parsedResult.extractionDiagnostics = {
          ...(parsedResult.extractionDiagnostics || {}),
          criticalPass: 'failed',
          message: String(error.message || error).slice(0, 180)
        };
      }
      } else {
        parsedResult.person.nid = firstPassNid;
      }

      parsedResult.father.nationality = 'Bangladeshi';
      parsedResult.mother.nationality = 'Bangladeshi';
      parsedResult.extractionDiagnostics = {
        ...(parsedResult.extractionDiagnostics || {}),
        personNidFound: Boolean(parsedResult.person.nid),
        personNidLength: String(parsedResult.person.nid || '').length,
        personNidStatus: nidStatus,
        personNidConflict: nidConflict,
        criticalPassFailed: criticalPassFailed,
        fatherEnglishFound: Boolean(parsedResult.father.nameEn),
        motherEnglishFound: Boolean(parsedResult.mother.nameEn)
      };
    }

    if (mode === 'correction' && parsedResult && typeof parsedResult === 'object') {
      parsedResult.person = parsedResult.person && typeof parsedResult.person === 'object' ? parsedResult.person : {};
      parsedResult.father = parsedResult.father && typeof parsedResult.father === 'object' ? parsedResult.father : {};
      parsedResult.mother = parsedResult.mother && typeof parsedResult.mother === 'object' ? parsedResult.mother : {};

      const missingEnglishNames = !parsedResult.person.nameEn || !parsedResult.father.nameEn || !parsedResult.mother.nameEn;
      let correctionNameRecoveryFailed = false;
      if (missingEnglishNames) {
        try {
          if (onStatus) onStatus('ব্যক্তি ও বাবা-মায়ের ইংরেজি নাম দ্বিতীয়বার যাচাই করা হচ্ছে...');
          const focused = await this.extractCorrectionNames(imagesBase64, parsedResult, onStatus);
          if (!parsedResult.person.nameEn && focused.personNameEn) parsedResult.person.nameEn = this.normalizeEnglishName(focused.personNameEn);
          if (!parsedResult.father.nameEn && focused.fatherNameEn) parsedResult.father.nameEn = this.normalizeEnglishName(focused.fatherNameEn);
          if (!parsedResult.mother.nameEn && focused.motherNameEn) parsedResult.mother.nameEn = this.normalizeEnglishName(focused.motherNameEn);
          parsedResult.extractionDiagnostics = {
            ...(parsedResult.extractionDiagnostics || {}),
            correctionNameRecoveryAttempted: true,
            correctionNameRecoveryFailed: false,
            personEnglishNameSource: focused.personNameEnSource || '',
            fatherEnglishNameSource: focused.fatherNameEnSource || '',
            motherEnglishNameSource: focused.motherNameEnSource || ''
          };
        } catch (error) {
          correctionNameRecoveryFailed = true;
          parsedResult.extractionDiagnostics = {
            ...(parsedResult.extractionDiagnostics || {}),
            correctionNameRecoveryAttempted: true,
            correctionNameRecoveryFailed: true,
            correctionNameRecoveryError: error.name === 'AbortError' ? 'TIMEOUT' : 'REQUEST_FAILED'
          };
        }
      } else {
        parsedResult.extractionDiagnostics = {
          ...(parsedResult.extractionDiagnostics || {}),
          correctionNameRecoveryAttempted: false,
          correctionNameRecoveryFailed: false
        };
      }
      parsedResult.extractionDiagnostics = {
        ...(parsedResult.extractionDiagnostics || {}),
        personEnglishFound: Boolean(parsedResult.person.nameEn),
        fatherEnglishFound: Boolean(parsedResult.father.nameEn),
        motherEnglishFound: Boolean(parsedResult.mother.nameEn)
      };
    }

    // Remove repeated village/area phrases before they reach the review UI.
    if (parsedResult && typeof parsedResult === 'object') {
      for (const key of ['birthPlaceAddress', 'permanentAddress', 'presentAddress']) {
        if (!parsedResult[key] || typeof parsedResult[key] !== 'object') continue;
        parsedResult[key].villageBn = this.normalizeRepeatedAreaName(parsedResult[key].villageBn || '');
        parsedResult[key].villageEn = this.normalizeRepeatedAreaName(parsedResult[key].villageEn || '');
      }
    }

    // Apply location preset if some address fields are empty
    if (locationPreset && parsedResult) {
      this.applyLocationPreset(parsedResult, locationPreset);
    }

    if (parsedResult && typeof parsedResult === 'object') {
      parsedResult.extractionDiagnostics = {
        ...(parsedResult.extractionDiagnostics || {}),
        modelRequests: this.requestDiagnostics.slice(-5)
      };
    }

    return parsedResult;
  }

  normalizeRepeatedAreaName(value) {
    let text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const canonical = (part) => part.toLocaleLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
    const parts = [];
    for (const part of text.split(/[,;|]+/).map((item) => item.trim()).filter(Boolean)) {
      if (!parts.length || canonical(parts[parts.length - 1]) !== canonical(part)) parts.push(part);
    }
    text = parts.join(', ');
    let tokens = text.split(/\s+/);
    while (tokens.length > 1 && tokens.length % 2 === 0) {
      const half = tokens.length / 2;
      if (tokens.slice(0, half).map(canonical).join('|') !== tokens.slice(half).map(canonical).join('|')) break;
      tokens = tokens.slice(0, half);
    }
    return tokens.join(' ');
  }

  applyLocationPreset(data, preset) {
    const addressKeys = ['birthPlaceAddress', 'permanentAddress', 'presentAddress'];
    for (const key of addressKeys) {
      if (!data[key]) data[key] = {};
      if (!data[key].division && preset.division) data[key].division = preset.division;
      if (!data[key].district && preset.district) data[key].district = preset.district;
      if (!data[key].upazila && preset.upazila) data[key].upazila = preset.upazila;
      if (!data[key].union && preset.union) data[key].union = preset.union;
      if (!data[key].ward && preset.ward) data[key].ward = preset.ward;
      if (!data[key].postOfficeBn && preset.postOfficeBn) data[key].postOfficeBn = preset.postOfficeBn;
      if (!data[key].postOfficeEn && preset.postOfficeEn) data[key].postOfficeEn = preset.postOfficeEn;
      if (!data[key].postalCode && preset.postalCode) data[key].postalCode = preset.postalCode;
    }
  }

  buildPrompt(mode, locationPreset) {
    const presetInfo = locationPreset
      ? `\nDefault Geographic Preset (use if missing in document):\nDivision: ${locationPreset.division || ''}, District: ${locationPreset.district || ''}, Upazila: ${locationPreset.upazila || ''}, Post Office: ${locationPreset.postOfficeBn || ''}`
      : '';

    if (mode === 'correction') {
      return `You are an expert AI assistant for Bangladesh BDRIS (bdris.gov.bd) Information Corrections (/br/correction).
Examine the provided document (Birth Certificate, Death Registration Certificate, NID, or School Certificate).

CRITICAL BANGLADESH CORRECTION EXTRACTION RULES:
1. Search Credentials:
   - "search.brn17": 17-digit Registration Number (Birth Registration Number, Death Registration Number, or 17-digit number on certificate like "19738597519825020"). Must be exactly 17 digits.
   - "search.dob": Date of Birth in YYYY-MM-DD format (convert e.g. "12/08/1973" or "12 Aug 1973" to "1973-08-12").
2. Person Details:
   - "person.nameBn": Bengali name (e.g. "সামিউল আলম").
   - "person.nameEn": English name in ALL-CAPS (e.g. "SHAMIUL ALAM").
   - If English is printed, copy the exact spelling. If only Bengali is printed, transliterate the full name into uppercase Latin letters; do not translate or omit words.
   - "person.dob": Date of Birth in YYYY-MM-DD.
   - "person.gender": "male", "female", or "" if explicitly absent. Never infer gender from a face, name, or honorific.
3. Optional Parent Details:
   - Father and mother details are OPTIONAL. Do not require separate parent documents.
   - For each parent, copy the printed English spelling when visible; if only Bengali is visible, transliterate the full name into uppercase Latin letters. Never copy the registrant's name into a parent field.
   - Extract parent names or identifiers only when clearly visible on the documents the operator already supplied.
   - If a value is absent or unreadable, return an empty string. Never invent, infer, or use one person's name as another person's name.
4. Office Location:
   - If the certificate mentions an office like "Rangpur City Corporation", map to division: "রংপুর বিভাগ", district: "রংপুর", cityCorp: "রংপুর সিটি কর্পোরেশন".
5. Corrections Array:
   - Propose candidate fields for correction based on the document:
   [
     { "fieldKey": "personFirstNameBn", "fieldLabel": "নামের প্রথম অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "personLastNameBn", "fieldLabel": "নামের শেষ অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "personFirstNameEn", "fieldLabel": "First Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "personLastNameEn", "fieldLabel": "Last Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "fatherFirstNameBn", "fieldLabel": "পিতার প্রথম অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "fatherLastNameBn", "fieldLabel": "পিতার শেষ অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "fatherFirstNameEn", "fieldLabel": "Father First Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "fatherLastNameEn", "fieldLabel": "Father Last Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "motherFirstNameBn", "fieldLabel": "মাতার প্রথম অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "motherLastNameBn", "fieldLabel": "মাতার শেষ অংশ বাংলায়", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "motherFirstNameEn", "fieldLabel": "Mother First Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" },
     { "fieldKey": "motherLastNameEn", "fieldLabel": "Mother Last Name in English", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" }
   ]
6. WhatsApp / Low-Quality Photo Rules:
   - Photos may be rotated, skewed, dimly lit, or WhatsApp-compressed. Read carefully regardless of orientation.
   - NEVER guess or fabricate illegible NID/BRN digits — return "" if a digit is unreadable.
   - Cross-check Bengali & English spellings (e.g. if one is slightly blurry) and keep English names ALL-CAPS without dots.
7. Applicant details are OPTIONAL:
   - Do not require an applicant document, relation, or mobile number for extraction.
   - Extract relation/mobile only when explicitly shown in the supplied material; otherwise return empty strings.
   - Never guess the applicant's relationship or phone number.

Return strictly valid JSON:
{
  "mode": "correction",
  "search": {
    "brn17": "17-digit registration number",
    "dob": "YYYY-MM-DD"
  },
  "person": {
    "nameBn": "...",
    "nameEn": "...",
    "dob": "YYYY-MM-DD",
    "gender": "male | female"
  },
  "father": {
    "nameBn": "...",
    "nameEn": "..."
  },
  "mother": {
    "nameBn": "...",
    "nameEn": "..."
  },
  "officeAddress": {
    "division": "...",
    "district": "...",
    "cityCorpOrUpazila": "..."
  },
  "corrections": [
    { "fieldKey": "...", "fieldLabel": "...", "newValue": "...", "reason": "ভুল লিপিবদ্ধ করা হইয়াছিল" }
  ],
  "applicant": {
    "nid": "NID number printed on the applicant's own NID, digits only; otherwise empty",
    "relation": "",
    "mobile": ""
  }
}
${presetInfo}`;
    }

    return `You are an expert AI assistant for Bangladesh BDRIS (bdris.gov.bd) Birth Registration.
Carefully examine the provided document images (Bangladesh National ID / NID card, Birth Certificate, EPI card, or Hospital Slip).

CRITICAL BANGLADESH NATIONAL ID (NID) FIELD MAPPING RULES:
1. NID Card Layout:
   - "নাম:" (Bangla) = Cardholder's name in Bengali.
   - "Name:" (English) = Cardholder's name in English.
   - "পিতা:" = Cardholder's Father's name.
   - "মাতা:" = Cardholder's Mother's name.
   - "Date of Birth:" = Cardholder's Date of Birth (convert e.g. "15 Apr 1989" to "1989-04-15").
   - NID number labels ('NID No', 'NID Number', 'জাতীয় পরিচয়পত্র নম্বর') refer to the person-to-be-registered's 10-, 13-, or 17-digit identity number; copy it into person.nid, preserving leading zeroes.
   - Address on card (গ্রাম/রাস্তা, ডাকঘর, উপজেলা, জেলা) belongs to the cardholder.

2. APPLICANT NID — HIGH PRIORITY EXTRACTION:
   - Inspect EVERY uploaded image at full detail, including both sides of an NID card if both are attached.
   - Find the identifier beside labels such as "NID No", "NID Number", "জাতীয় পরিচয়পত্র নম্বর", "জাতীয় পরিচয়পত্র নং", or "ID NO" and put it in person.nid.
   - Copy every digit carefully, preserving leading zeroes. Convert Bengali numerals to ASCII digits and remove spaces or hyphens.
   - Put this number ONLY in person.nid. Never put it in applicant/contact or father/mother objects.
   - Accept standard 10-, 13-, or 17-digit NID lengths. Do not confuse date of birth, card serial, voter number, QR data, or a 17-digit birth-registration number with the NID.
   - If a digit is genuinely unreadable, do not invent it; leave person.nid empty and report that it was unreadable.
   - Put the supplied NID number in person.nid for the BDRIS 'Person to Register' section as explicitly requested by the operator.
   - If no NID document is attached, leave person.nid empty.

3. CARDHOLDER ROLE:
   - If ONLY an adult's NID is provided (no separate child's vaccination / EPI card or hospital slip attached):
     THE NID CARDHOLDER IS THE PERSON TO BE REGISTERED (Adult Birth Registration).
     * person.nameBn = Cardholder's name from "নাম:" line.
     * person.nameEn = Cardholder's English name from "Name:" line (ALL-CAPS, no dots).
     * person.dob = Cardholder's Date of Birth in YYYY-MM-DD.
     * person.gender = the explicit value printed on the document, if available; otherwise "" (do not infer from a photo, name, or title).
     * Father and mother names printed on the applicant's NID may be extracted as parent reference data.
     * Do not request or extract separate father/mother NID numbers.

4. If BOTH a child's document (EPI card or hospital birth slip) AND an adult's NID are attached:
   - Child's details go to person (name, dob, gender).
   - Put the supplied NID number in person.nid for the BDRIS 'Person to Register' section. Parent names from the card may populate the matching parent object only when the relationship is explicit.
   - Do not infer applicant relation or require applicant details.

5. PARENT NAME ENGLISH FIELD RULES:
   - Extract father.nameBn and mother.nameBn whenever their Bengali names are visible on the supplied NID/certificate.
   - If the source explicitly prints an English parent name, copy that exact spelling into nameEn in ALL-CAPS.
   - If a parent's name is printed only in Bengali (common on Bangladesh NID cards), transliterate that Bengali name into Latin-script English in nameEn. Use the closest readable pronunciation, preserve the name order, and do not translate meanings.
   - Do not leave nameEn blank merely because an English version is not printed. Never substitute the registrant/applicant's own name for a parent's name.
   - These generated transliterations are best-effort spellings and must be checked against the parent's own NID/BRN if available.

6. OPTIONAL DATA RULES:
   - Father/mother NID numbers are not used and must always be omitted/empty.
   - The supplied person's NID number is the only NID number to extract; put it in person.nid.
   - Father/mother names and BRNs, applicant relation, mobile number, and birth order are optional.
   - Do not ask for separate father/mother documents. Use only information present in the supplied documents.
   - If a value is absent or unreadable, leave it empty. Never fabricate identifiers or personal details.
   - Do not let missing optional details prevent returning the registrant's available name, DOB, gender, or address.
7. CITY CORPORATION & ADDRESS RULES:
   - If the address mentions "সিটি কর্পোরেশন" (e.g. "রংপুর সিটি কর্পোরেশন"):
     * birthPlaceAddress.upazila = "[District] সিটি কর্পোরেশন" (e.g. "রংপুর সিটি কর্পোরেশন", NOT rural sadar upazila).
     * birthPlaceAddress.union = "[District] সিটি কর্পোরেশন".
     * If Neelkantha (নীলকণ্ঠ) in Rangpur, ward = "19", postOffice = "রংপুর - ৫৪০০", villageEn = "Nilkontho".
     * If Dhap (ধাপ) in Rangpur, ward = "16", postOffice = "রংপুর - ৫৪০০", villageEn = "Dhap Bhotti" (or the sub-area name in English without Bengali digits).

8. WHATSAPP / LOW-QUALITY PHOTO RULES:
   - Photos may be rotated, skewed, cropped, or WhatsApp-compressed. Read carefully regardless of orientation.
   - NEVER guess or fabricate illegible NID/BRN digits — return "" if any digit cannot be read clearly.
   - NEVER guess the field "পিতা ও মাতার কততম সন্তান" / "সন্তানের ক্রম". If the uploaded document does not visibly show an explicit birth-order label followed by a value, set person.birthOrder to "".
   - When and only when an explicit birth-order value is visible, copy the exact short source phrase (including its label and number) into person.birthOrderEvidence. The evidence must contain both the label (for example "পিতা-মাতার কততম সন্তান") and the same number as person.birthOrder.
   - A guessed value such as 1 or 2 without matching source evidence MUST be rejected. Never infer from age, siblings, or document type.
   - Do not infer gender. Return an empty string when the document does not explicitly establish it.
   - In Bengali names, ALWAYS use Bengali visarga "ঃ" (e.g. "মোঃ", "মোছাঃ"), NEVER ASCII colon ":" ("মো:") or dot "." ("মো.").
   - If the Bengali address or village name contains Bengali digits (e.g. ৫/১), omit Bengali digits or convert to English digits in English fields (never leave Bengali characters/digits in English fields).

Return strictly valid JSON matching this schema:
{
  "mode": "new",
  "person": {
    "nameBn": "NID কার্ডের 'নাম:' লাইনের নাম",
    "nameEn": "NID কার্ডের 'Name:' লাইনের নাম (ALL CAPS, NO DOTS)",
    "nid": "NID number for the person being registered, digits only; empty if unreadable or absent",
    "dob": "YYYY-MM-DD",
    "gender": "male | female | third gender | \"\"",
    "birthOrder": "",
    "birthOrderEvidence": "Exact visible source phrase containing the birth-order label and number; otherwise empty"
  },
  "father": {
    "nameBn": "পিতার নাম, NID/সনদে যেভাবে আছে",
    "nameEn": "পিতার নামের ইংরেজি বানান; কেবল বাংলা থাকলে উচ্চারণ অনুযায়ী UPPERCASE transliteration",
    "brn": "",
    "nationality": ""
  },
  "mother": {
    "nameBn": "মাতার নাম, NID/সনদে যেভাবে আছে",
    "nameEn": "মাতার নামের ইংরেজি বানান; কেবল বাংলা থাকলে উচ্চারণ অনুযায়ী UPPERCASE transliteration",
    "brn": "",
    "nationality": ""
  },
  "birthPlaceAddress": {
    "country": "বাংলাদেশ",
    "division": "বিভাগ (e.g. রংপুর বিভাগ)",
    "district": "জেলা (e.g. রংপুর)",
    "upazila": "উপজেলা (e.g. রংপুর সদর)",
    "union": "ইউনিয়ন / সিটি কর্পোরেশন / পৌরসভা",
    "ward": "ওয়ার্ড নম্বর",
    "postOfficeBn": "ডাকঘর (বাংলা)",
    "postOfficeEn": "Post Office (English)",
    "postalCode": "পোস্ট কোড",
    "villageBn": "গ্রাম / পাড়া (বাংলা)",
    "villageEn": "Village / Area (English — UPPERCASE, NO Bengali digits)"
  },
  "applicant": {
    "nid": "",
    "relation": "",
    "mobile": ""
  }
}
${presetInfo}
Rules: English names must be UPPERCASE without dots. Dates must be YYYY-MM-DD.`;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GeminiClient;
}
