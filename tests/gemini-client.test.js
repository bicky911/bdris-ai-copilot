const test = require('node:test');
const assert = require('node:assert/strict');
const GeminiClient = require('../sidepanel/gemini-client.js');

test('defaults to the selected supported Gemini model', () => {
  const client = new GeminiClient('test-key');
  assert.equal(client.modelName, 'gemini-3.8-flash');
});

test('uses the lower-cost model when explicitly selected', () => {
  const client = new GeminiClient('test-key', 'gemini-3.5-flash-lite');
  assert.equal(client.modelName, 'gemini-3.5-flash-lite');
});

test('rejects unknown model IDs by returning to the known default', () => {
  const client = new GeminiClient('test-key', 'gemini-4-not-a-real-model');
  assert.equal(client.modelName, 'gemini-3.8-flash');
});

test('sends API key in header, preserves image MIME, and falls back after quota response', async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      return {
        ok: false,
        status: 429,
        text: async () => JSON.stringify({ error: { message: 'model quota exceeded' } })
      };
    }

    return {
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{ text: JSON.stringify({
              mode: 'new',
              person: { nameBn: 'পরীক্ষা', gender: '' },
              father: { nameBn: 'মোঃ আব্দুল করিম', nameEn: 'MD ABDUL KARIM' },
              mother: { nameBn: 'মোছাঃ রহিমা বেগম', nameEn: 'MOSAMMAT RAHIMA BEGUM' },
              applicant: { nid: '1234567890', relation: '', mobile: '' }
            }) }]
          }
        }]
      })
    };
  };

  try {
    const client = new GeminiClient('test-secret', 'gemini-3.8-flash');
    const result = await client.extractDocuments([{
      base64: 'aGVsbG8=',
      mimeType: 'image/png'
    }]);

    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /models\/gemini-3\.8-flash:generateContent$/);
    assert.match(calls[1].url, /models\/gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(new URL(calls[0].url).searchParams.has('key'), false);
    assert.equal(calls[0].options.headers['x-goog-api-key'], 'test-secret');

    const sent = JSON.parse(calls[0].options.body);
    assert.equal(sent.contents[0].parts[1].inlineData.mimeType, 'image/png');
    assert.equal(result.person.nameBn, 'পরীক্ষা');
    assert.equal(result.father.nameEn, 'MD ABDUL KARIM');
    assert.equal(result.mother.nameEn, 'MOSAMMAT RAHIMA BEGUM');
    assert.equal(result.person.nid, '1234567890');
  } finally {
    global.fetch = originalFetch;
  }
});

test('fallback diagnostics record a safe HTTP reason code', async () => {
  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      return {
        ok: false,
        status: 429,
        text: async () => JSON.stringify({ error: { message: 'quota exceeded' } })
      };
    }
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
        mode: 'new', person: { nameBn: 'পরীক্ষা', nid: '1234567890' },
        father: { nameBn: 'পিতা', nameEn: 'FATHER' },
        mother: { nameBn: 'মাতা', nameEn: 'MOTHER' }, applicant: {}
      }) }] } }] })
    };
  };
  try {
    const client = new GeminiClient('test-secret');
    const result = await client.extractDocuments([{ base64: 'aGVsbG8=', mimeType: 'image/jpeg' }]);
    assert.equal(calls, 2);
    assert.equal(result.extractionDiagnostics.modelRequests[0].usedFallback, true);
    assert.equal(result.extractionDiagnostics.modelRequests[0].fallbackReason, 'HTTP_429');
  } finally {
    global.fetch = originalFetch;
  }
});

test('correction mode retries missing person and parent English names using the source images', async () => {
  const originalFetch = global.fetch;
  const calls = [];
  const response = (value) => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] })
  });
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      return response({
        mode: 'correction',
        search: { brn17: '12345678901234567', dob: '1990-01-01' },
        person: { nameBn: 'সামিউল আলম', nameEn: '' },
        father: { nameBn: 'মোঃ আব্দুল করিম', nameEn: '' },
        mother: { nameBn: 'মোছাঃ রহিমা বেগম', nameEn: '' },
        corrections: []
      });
    }
    return response({
      personNameEn: 'SHAMIUL ALAM',
      personNameEnSource: 'printed',
      fatherNameEn: 'MD ABDUL KARIM',
      fatherNameEnSource: 'transliterated',
      motherNameEn: 'MOSAMMAT RAHIMA BEGUM',
      motherNameEnSource: 'transliterated'
    });
  };
  try {
    const client = new GeminiClient('test-secret');
    const result = await client.extractDocuments([{
      base64: 'data:image/jpeg;base64,aGVsbG8=', mimeType: 'image/jpeg'
    }], 'correction');
    assert.equal(calls.length, 2);
    const focusedPayload = JSON.parse(calls[1].options.body);
    assert.match(focusedPayload.contents[0].parts[0].text, /PERSON'S ENGLISH NAME/);
    assert.equal(focusedPayload.contents[0].parts[1].inlineData.data, 'aGVsbG8=');
    assert.equal(result.person.nameEn, 'SHAMIUL ALAM');
    assert.equal(result.father.nameEn, 'MD ABDUL KARIM');
    assert.equal(result.mother.nameEn, 'MOSAMMAT RAHIMA BEGUM');
    assert.equal(result.extractionDiagnostics.correctionNameRecoveryAttempted, true);
    assert.equal(result.extractionDiagnostics.personEnglishNameSource, 'printed');
    assert.equal(result.extractionDiagnostics.fatherEnglishNameSource, 'transliterated');
    assert.equal(result.extractionDiagnostics.motherEnglishNameSource, 'transliterated');
  } finally {
    global.fetch = originalFetch;
  }
});

test('correction mode does not spend a second request when all English names are already present', async () => {
  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls += 1;
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
        mode: 'correction',
        person: { nameBn: 'সামিউল আলম', nameEn: 'SHAMIUL ALAM' },
        father: { nameBn: 'পিতা', nameEn: 'FATHER NAME' },
        mother: { nameBn: 'মাতা', nameEn: 'MOTHER NAME' },
        corrections: []
      }) }] } }] })
    };
  };
  try {
    const client = new GeminiClient('test-secret');
    const result = await client.extractDocuments([{ base64: 'aGVsbG8=', mimeType: 'image/jpeg' }], 'correction');
    assert.equal(calls, 1);
    assert.equal(result.extractionDiagnostics.correctionNameRecoveryAttempted, false);
  } finally {
    global.fetch = originalFetch;
  }
});

test('does not retry permanent API errors such as an invalid key', async () => {
  const originalFetch = global.fetch;
  let calls = 0;

  global.fetch = async () => {
    calls += 1;
    return {
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: { message: 'API key not valid' } })
    };
  };

  try {
    const client = new GeminiClient('bad-key');
    await assert.rejects(
      () => client.extractDocuments([{ base64: 'aGVsbG8=', mimeType: 'image/jpeg' }]),
      /API key not valid/
    );
    assert.equal(calls, 1);
  } finally {
    global.fetch = originalFetch;
  }
});


test('new-registration prompt maps NID to Person to Register and keeps parent NIDs unused', () => {
  const client = new GeminiClient('test-key');
  const prompt = client.buildPrompt('new', null);
  assert.match(prompt, /Father\/mother NID numbers are not used/i);
  assert.match(prompt, /APPLICANT NID — HIGH PRIORITY EXTRACTION/i);
  assert.match(prompt, /copy it into person\.nid/i);
  assert.match(prompt, /Copy every digit carefully, preserving leading zeroes/i);
  assert.ok(prompt.includes('Never put it in applicant/contact or father/mother objects.'));
  assert.match(prompt, /PARENT NAME ENGLISH FIELD RULES/i);
  assert.match(prompt, /transliterate that Bengali name into Latin-script English/i);
  assert.match(prompt, /Do not leave nameEn blank merely because an English version is not printed/i);
  assert.match(prompt, /Do not ask for separate father\/mother documents/i);
  assert.match(prompt, /"relation": ""/);
});

test('correction prompt leaves applicant details blank unless supplied', () => {
  const client = new GeminiClient('test-key');
  const prompt = client.buildPrompt('correction', null);
  assert.match(prompt, /Applicant details are OPTIONAL/);
  assert.match(prompt, /"relation": ""/);
});

test('focused vision pass recovers missing person NID and parent English names', async () => {
  const originalFetch = global.fetch;
  const calls = [];
  const response = (value) => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] })
  });

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      return response({
        mode: 'new',
        person: { nameBn: 'পরীক্ষা', dob: '1990-01-01' },
        father: { nameBn: 'মোঃ আব্দুল করিম', nameEn: '' },
        mother: { nameBn: 'মোছাঃ রহিমা বেগম', nameEn: '' },
        applicant: { nid: '' }
      });
    }
    return response({
      applicantNid: '১২৩৪৫৬৭৮৯০',
      fatherNameEn: 'MD ABDUL KARIM',
      motherNameEn: 'MOSAMMAT RAHIMA BEGUM'
    });
  };

  try {
    const client = new GeminiClient('test-secret');
    const result = await client.extractDocuments([{
      base64: 'data:image/jpeg;base64,aGVsbG8=',
      mimeType: 'image/jpeg'
    }]);

    assert.equal(calls.length, 2);
    const focusedPayload = JSON.parse(calls[1].options.body);
    assert.match(focusedPayload.contents[0].parts[0].text, /PERSON-TO-BE-REGISTERED NID NUMBER/);
    assert.equal(focusedPayload.contents[0].parts[1].inlineData.data, 'aGVsbG8=');
    assert.equal(result.person.nid, '1234567890');
    assert.equal(result.father.nameEn, 'MD ABDUL KARIM');
    assert.equal(result.mother.nameEn, 'MOSAMMAT RAHIMA BEGUM');
    assert.equal(result.father.nationality, 'Bangladeshi');
    assert.equal(result.mother.nationality, 'Bangladeshi');
  } finally {
    global.fetch = originalFetch;
  }
});

test('NID normalization accepts Bengali digits and rejects non-standard lengths', () => {
  const client = new GeminiClient('test-key');
  assert.equal(client.normalizeNidNumber(' ১২৩৪৫৬৭৮৯০ '), '1234567890');
  assert.equal(client.normalizeNidNumber('১২৩৪৫৬৭৮'), '');
});

test('focused extraction is explicitly requested when the first result misses critical fields', () => {
  const client = new GeminiClient('test-key');
  const prompt = client.buildCriticalFieldsPrompt({
    father: { nameBn: 'মোঃ আব্দুল করিম' },
    mother: { nameBn: 'রহিমা বেগম' }
  });
  assert.match(prompt, /NID NUMBER \(highest priority\)/);
  assert.match(prompt, /father="মোঃ আব্দুল করিম"/);
  assert.match(prompt, /mother="রহিমা বেগম"/);
});

test('person NID is stored under person.nid, never as a contact/applicant field', async () => {
  const originalFetch = global.fetch;
  let call = 0;
  global.fetch = async () => {
    call += 1;
    const value = call === 1
      ? {
          mode: 'new',
          person: { nameBn: 'পরীক্ষা', nid: '1234567890', birthOrder: '2' },
          father: { nameBn: 'পিতা', nameEn: '' },
          mother: { nameBn: 'মাতা', nameEn: '' },
          applicant: { nid: '' }
        }
      : {
          personNid: '1234567890',
          fatherNameEn: 'FATHER NAME',
          motherNameEn: 'MOTHER NAME'
        };
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] })
    };
  };
  try {
    const client = new GeminiClient('test-key');
    const result = await client.extractDocuments([{ base64: 'aGVsbG8=', mimeType: 'image/jpeg' }]);
    assert.equal(result.person.nid, '1234567890');
    assert.equal(result.applicant.nid, '');
    assert.equal(result.person.birthOrder, '');
  } finally {
    global.fetch = originalFetch;
  }
});

test('birth order requires a matching explicit source label and evidence value', () => {
  const client = new GeminiClient('test-key');
  const accepted = { birthOrder: '2', birthOrderEvidence: 'পিতা ও মাতার কততম সন্তান: ২' };
  assert.equal(client.normalizeBirthOrder(accepted), '2');

  const invented = { birthOrder: '2', birthOrderEvidence: '' };
  assert.equal(client.normalizeBirthOrder(invented), '');
  assert.equal(invented.birthOrderEvidence, '');

  const mismatched = { birthOrder: '2', birthOrderEvidence: 'পিতা ও মাতার কততম সন্তান: ৩' };
  assert.equal(client.normalizeBirthOrder(mismatched), '');
});

test('repeated village names are reduced to one occurrence', () => {
  const client = new GeminiClient('test-key');
  assert.equal(client.normalizeRepeatedAreaName('নীলকণ্ঠ, নীলকণ্ঠ'), 'নীলকণ্ঠ');
  assert.equal(client.normalizeRepeatedAreaName('নীলকণ্ঠ নীলকণ্ঠ'), 'নীলকণ্ঠ');
  assert.equal(client.normalizeRepeatedAreaName('Neelkantha, Neelkantha'), 'Neelkantha');
});
