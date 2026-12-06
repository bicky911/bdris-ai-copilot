/**
 * BDRIS AI Co-Pilot - In-Page Content Script
 * Intelligent DOM scanner and autofill engine for https://bdris.gov.bd/
 * Supports New Birth Registration (/br/application) & Corrections (/br/correction).
 */

(() => {
  console.log('[BDRIS AI Co-Pilot] Content script active on:', window.location.href);

  let guidedAutofillObserver = null;
  let guidedAutofillPayload = null;
  let guidedLastFilledStep = '';
  let guidedAutofillBusy = false;

  // Bangladesh 64 Districts to Division Mapping
  const DISTRICT_TO_DIVISION = {
    // ঢাকা বিভাগ
    'ঢাকা': 'ঢাকা বিভাগ', 'গাজীপুর': 'ঢাকা বিভাগ', 'মানিকগঞ্জ': 'ঢাকা বিভাগ', 'মুন্সীগঞ্জ': 'ঢাকা বিভাগ',
    'মুন্সিগঞ্জ': 'ঢাকা বিভাগ', 'নারায়ণগঞ্জ': 'ঢাকা বিভাগ', 'নারায়ণগঞ্জ': 'ঢাকা বিভাগ', 'নরসিংদী': 'ঢাকা বিভাগ',
    'ফরিদপুর': 'ঢাকা বিভাগ', 'গোপালগঞ্জ': 'ঢাকা বিভাগ', 'মাদারীপুর': 'ঢাকা বিভাগ', 'রাজবাড়ী': 'ঢাকা বিভাগ',
    'রাজবাড়ি': 'ঢাকা বিভাগ', 'শরীয়তপুর': 'ঢাকা বিভাগ', 'শরীয়তপুর': 'ঢাকা বিভাগ', 'কিশোরগঞ্জ': 'ঢাকা বিভাগ', 'টাঙ্গাইল': 'ঢাকা বিভাগ',
    // চট্টগ্রাম বিভাগ
    'চট্টগ্রাম': 'চট্টগ্রাম বিভাগ', 'কক্সবাজার': 'চট্টগ্রাম বিভাগ', 'কুমিল্লা': 'চট্টগ্রাম বিভাগ', 'ফেনী': 'চট্টগ্রাম বিভাগ',
    'ব্রাহ্মণবাড়িয়া': 'চট্টগ্রাম বিভাগ', 'ব্রাহ্মণবাড়িয়া': 'চট্টগ্রাম বিভাগ', 'চাঁদপুর': 'চট্টগ্রাম বিভাগ', 'নোয়াখালী': 'চট্টগ্রাম বিভাগ',
    'নোয়াখালী': 'চট্টগ্রাম বিভাগ', 'লক্ষ্মীপুর': 'চট্টগ্রাম বিভাগ', 'লক্ষীপুর': 'চট্টগ্রাম বিভাগ', 'খাগড়াছড়ি': 'চট্টগ্রাম বিভাগ',
    'রাঙ্গামাটি': 'চট্টগ্রাম বিভাগ', 'বান্দরবান': 'চট্টগ্রাম বিভাগ',
    // রাজশাহী বিভাগ
    'রাজশাহী': 'রাজশাহী বিভাগ', 'বগুড়া': 'রাজশাহী বিভাগ', 'বগুড়া': 'রাজশাহী বিভাগ', 'জয়পুরহাট': 'রাজশাহী বিভাগ',
    'পাবনা': 'রাজশাহী বিভাগ', 'সিরাজগঞ্জ': 'রাজশাহী বিভাগ', 'নওগাঁ': 'রাজশাহী বিভাগ', 'নাটোর': 'রাজশাহী বিভাগ', 'চাঁপাইনবাবগঞ্জ': 'রাজশাহী বিভাগ',
    // খুলনা বিভাগ
    'খুলনা': 'খুলনা বিভাগ', 'বাগেরহাট': 'খুলনা বিভাগ', 'চুয়াডাঙ্গা': 'খুলনা বিভাগ', 'চুয়াডাঙ্গা': 'খুলনা বিভাগ',
    'যশোর': 'খুলনা বিভাগ', 'ঝিনাইদহ': 'খুলনা বিভাগ', 'কুষ্টিয়া': 'খুলনা বিভাগ', 'মাগুরা': 'খুলনা বিভাগ',
    'মেহেরপুর': 'খুলনা বিভাগ', 'নড়াইল': 'খুলনা বিভাগ', 'নড়াইল': 'খুলনা বিভাগ', 'সাতক্ষীরা': 'খুলনা বিভাগ',
    // বরিশাল বিভাগ
    'বরিশাল': 'বরিশাল বিভাগ', 'বরগুনা': 'বরিশাল বিভাগ', 'ভোলা': 'বরিশাল বিভাগ', 'ঝালকাঠি': 'বরিশাল বিভাগ',
    'পটুয়াখালী': 'বরিশাল বিভাগ', 'পিরোজপুর': 'বরিশাল বিভাগ',
    // সিলেট বিভাগ
    'সিলেট': 'সিলেট বিভাগ', 'হবিগঞ্জ': 'সিলেট বিভাগ', 'মৌলভীবাজার': 'সিলেট বিভাগ', 'সুনামগঞ্জ': 'সিলেট বিভাগ',
    // রংপুর বিভাগ
    'রংপুর': 'রংপুর বিভাগ', 'দিনাজপুর': 'রংপুর বিভাগ', 'গাইবান্ধা': 'রংপুর বিভাগ', 'কুড়িগ্রাম': 'রংপুর বিভাগ',
    'কুড়িগ্রাম': 'রংপুর বিভাগ', 'লালমনিরহাট': 'রংপুর বিভাগ', 'নীলফামারী': 'রংপুর বিভাগ', 'পঞ্চগড়': 'রংপুর বিভাগ', 'ঠাকুরগাঁও': 'রংপুর বিভাগ',
    // ময়মনসিংহ বিভাগ
    'ময়মনসিংহ': 'ময়মনসিংহ বিভাগ', 'ময়মনসিংহ': 'ময়মনসিংহ বিভাগ', 'জামালপুর': 'ময়মনসিংহ বিভাগ', 'নেত্রকোণা': 'ময়মনসিংহ বিভাগ',
    'নেত্রকোনা': 'ময়মনসিংহ বিভাগ', 'শেরপুর': 'ময়মনসিংহ বিভাগ'
  };

  const BN_TO_EN_DIGITS = { '০':'0', '১':'1', '২':'2', '৩':'3', '৪':'4', '৫':'5', '৬':'6', '৭':'7', '৮':'8', '৯':'9' };
  const EN_TO_BN_DIGITS = { '0':'০', '1':'১', '2':'২', '3':'৩', '4':'৪', '5':'৫', '6':'৬', '7':'৭', '8':'৮', '9':'৯' };

  function toEnglishDigits(str) {
    if (!str) return '';
    return String(str).replace(/[০-৯]/g, d => BN_TO_EN_DIGITS[d] || d);
  }

  function toBanglaDigits(str) {
    if (!str) return '';
    return String(str).replace(/[0-9]/g, d => EN_TO_BN_DIGITS[d] || d);
  }

  function toCleanEnglishText(str) {
    if (!str) return '';
    return toEnglishDigits(str)
      .replace(/[\u0980-\u09FF]/g, '')
      .replace(/[^A-Za-z0-9\s\-,./]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toCleanBanglaName(str) {
    if (!str) return '';
    return String(str)
      // Convert ASCII colon ':' or dot '.' after common Bengali prefixes (মো:, মো., মোছা:, ডা:) to Bengali visarga 'ঃ' (\u0983)
      .replace(/:/g, 'ঃ')
      .replace(/(^|\s)(মো|মোছা|ডা|মিঃ|মিসেস)\./g, '$1$2ঃ')
      // Strip any remaining non-Bengali characters (ASCII letters, digits, punctuation)
      .replace(/[^\u0980-\u09FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }


  function normalizeRepeatedAreaName(value) {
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

  function findPersonNidInput() {
    const step = document.querySelector('#signup-step-2');
    if (!step) return null;

    const direct = step.querySelector(
      '#personNid, #personNidNo, #personNidNumber, #nidNo, #nationalIdNo, ' +
      'input[name="person.nid"], input[name*="personNid" i], input[id*="personNid" i]'
    );
    if (direct) return direct;

    const normalizeLabel = (value) => String(value || '').replace(/[\s:*：]/g, '').toLocaleLowerCase();
    const labels = Array.from(step.querySelectorAll('label, .control-label, .form-label, .col-form-label'));
    const labelPatterns = ['জাতীয়পরিচয়পত্রনম্বর', 'জাতীয়পরিচয়পত্রনম্বর', 'জাতীয়পরিচয়পত্রনং', 'জাতীয়পরিচয়পত্রনং', 'nidnumber', 'nidno'];

    for (const label of labels) {
      const labelText = normalizeLabel(label.textContent);
      if (!labelPatterns.some((pattern) => labelText.includes(pattern))) continue;
      if (label.htmlFor) {
        const associated = document.getElementById(label.htmlFor);
        if (associated && step.contains(associated)) return associated;
      }
      let container = label;
      for (let depth = 0; depth < 4 && container && container !== step; depth++) {
        const candidate = container.querySelector('input:not([type="hidden"]):not([type="button"]):not([type="submit"])');
        if (candidate) return candidate;
        container = container.parentElement;
      }
    }

    const named = Array.from(step.querySelectorAll('input:not([type="hidden"])'))
      .filter((input) => /nid|national.?id/i.test(input.id + ' ' + input.name + ' ' + input.placeholder));
    return named.length === 1 ? named[0] : null;
  }

  function clearSelectToPlaceholder(selector) {
    const select = document.querySelector(selector);
    if (!select || !select.options) return false;
    const options = Array.from(select.options);
    const index = options.findIndex((option) => {
      const value = String(option.value || '').trim();
      const label = String(option.text || '').trim().toLowerCase();
      return value === '' || value === '-1' ||
        /^(?:--|choose|select|নির্বাচন|উল্লেখ নেই)/i.test(label);
    });
    if (index < 0) return false;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    highlightElement(select);
    return true;
  }

  // Message listener for Side Panel commands
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'PING') {
      sendResponse({
        url: window.location.href,
        title: document.title,
        activeStep: getActiveStepId()
      });
      return;
    }

    if (message.action === 'AUTOFILL_BDRIS') {
      handleAutofill(message.section, message.payload)
        .then((result) => sendResponse({ success: true, message: result }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true; // Keep channel open for async response
    }

    if (message.action === 'START_GUIDED_AUTOFILL_BDRIS') {
      startGuidedAutofill(message.payload)
        .then((result) => sendResponse({ success: true, message: result }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }

    if (message.action === 'STOP_GUIDED_AUTOFILL_BDRIS') {
      stopGuidedAutofill();
      sendResponse({ success: true, message: 'Guided Autofill বন্ধ করা হয়েছে।' });
      return;
    }

    if (message.action === 'ATTACH_FILES_BDRIS') {
      attachFilesToBdris(message.files || [])
        .then((result) => sendResponse({ success: true, message: result }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }
  });

  async function attachFilesToBdris(files) {
    if (!files.length) throw new Error('সংযুক্ত করার জন্য কোনো ছবি পাওয়া যায়নি।');

    const allFileInputs = Array.from(document.querySelectorAll('input[type="file"]'))
      .filter((el) => el.offsetParent !== null && !el.disabled);

    if (allFileInputs.length === 0) {
      throw new Error('এই পেজে কোনো সক্রিয় ফাইল আপলোড ফিল্ড পাওয়া যায়নি। অনুগ্রহ করে ডকুমেন্ট আপলোড ধাপে যান।');
    }

    // Avoid adding duplicate rows if the same filename is already queued in the upload table
    const pageUploadText = (document.querySelector('fieldset.active, form')?.innerText || '');
    const filesToAttach = files.filter((f) => !f.name || !pageUploadText.includes(f.name));
    if (filesToAttach.length === 0) {
      return 'ছবিগুলো ইতিমধ্যেই BDRIS আপলোড তালিকায় যুক্ত আছে।';
    }

    let attachedCount = 0;
    const firstInput = allFileInputs[0];

    if (firstInput.multiple || allFileInputs.length === 1) {
      const dt = new DataTransfer();
      for (let i = 0; i < filesToAttach.length; i++) {
        const f = filesToAttach[i];
        const resp = await fetch(f.dataUrl);
        const blob = await resp.blob();
        if (blob.size > 2 * 1024 * 1024) {
          throw new Error(`${f.name || 'ডকুমেন্ট'} 2 MB-এর বেশি। আবার কমপ্রেস করুন বা ছোট ছবি দিন।`);
        }
        const fileObj = new File([blob], f.name || `document_${i + 1}.jpg`, {
          type: blob.type || 'image/jpeg',
          lastModified: Date.now()
        });
        dt.items.add(fileObj);
        attachedCount++;
      }
      firstInput.files = dt.files;
      firstInput.dispatchEvent(new Event('input', { bubbles: true }));
      firstInput.dispatchEvent(new Event('change', { bubbles: true }));
      highlightElement(firstInput);
    } else {
      for (let i = 0; i < Math.min(allFileInputs.length, filesToAttach.length); i++) {
        const input = allFileInputs[i];
        const f = filesToAttach[i];
        const resp = await fetch(f.dataUrl);
        const blob = await resp.blob();
        if (blob.size > 2 * 1024 * 1024) {
          throw new Error(`${f.name || 'ডকুমেন্ট'} 2 MB-এর বেশি। আবার কমপ্রেস করুন বা ছোট ছবি দিন।`);
        }
        const fileObj = new File([blob], f.name || `document_${i + 1}.jpg`, {
          type: blob.type || 'image/jpeg',
          lastModified: Date.now()
        });

        const dt = new DataTransfer();
        dt.items.add(fileObj);
        input.files = dt.files;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        highlightElement(input);
        attachedCount++;
      }
    }

    return `${attachedCount}টি ডকুমেন্ট সফলভাবে BDRIS ফর্মে সংযুক্ত হয়েছে!`;
  }

  function getActiveFieldset() {
    const active = document.querySelector('fieldset.active');
    if (active) return active;
    return Array.from(document.querySelectorAll('form fieldset, fieldset'))
      .find((fieldset) => fieldset.offsetParent !== null) || null;
  }

  function getActiveStepId() {
    const activeFs = getActiveFieldset();
    return activeFs?.id || 'unknown';
  }

  function notifyGuidedAutofill(message) {
    try {
      chrome.runtime.sendMessage({ action: 'GUIDED_AUTOFILL_STATUS', message });
    } catch (error) {
      console.debug('[BDRIS AI Co-Pilot] Status notification unavailable:', error);
    }
  }

  async function startGuidedAutofill(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('ফর্মের তথ্য পাওয়া যায়নি। আগে নথি থেকে তথ্য বের করুন।');
    }
    if (window.location.pathname.includes('/br/correction') || payload.mode === 'correction') {
      throw new Error('Guided Autofill বর্তমানে নতুন জন্ম নিবন্ধনের জন্য। সংশোধনের জন্য আলাদা ধাপের অটোফিল ব্যবহার করুন।');
    }

    stopGuidedAutofill(true);
    guidedAutofillPayload = payload;
    guidedLastFilledStep = '';
    guidedAutofillObserver = new MutationObserver(() => {
      runGuidedAutofill().catch((error) => {
        stopGuidedAutofill(true);
        notifyGuidedAutofill(`অটোফিল বন্ধ হয়েছে: ${error.message}`);
      });
    });
    guidedAutofillObserver.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden']
    });

    await runGuidedAutofill();
    return 'Guided Autofill চালু। প্রতিটি ধাপ পূরণের পর BDRIS-এর পরবর্তী ধাপ বাটন নিজে চাপুন।';
  }

  function stopGuidedAutofill(silent = false) {
    if (guidedAutofillObserver) guidedAutofillObserver.disconnect();
    guidedAutofillObserver = null;
    guidedAutofillPayload = null;
    guidedAutofillBusy = false;
    guidedLastFilledStep = '';
    if (!silent) notifyGuidedAutofill('Guided Autofill বন্ধ করা হয়েছে।');
  }

  function findHumanCheckpoint() {
    const visible = (selector) => Array.from(document.querySelectorAll(selector))
      .find((element) => element.offsetParent !== null && !element.disabled);
    const captcha = visible('input[id*="captcha" i], input[name*="captcha" i], #captchaAns');
    if (captcha) {
      captcha.focus();
      highlightElement(captcha);
      return 'CAPTCHA পাওয়া গেছে। নিজে CAPTCHA লিখুন এবং BDRIS-এর নির্দেশনা অনুসরণ করুন।';
    }
    const otp = visible('input[id*="otp" i], input[name*="otp" i], input[autocomplete="one-time-code"]');
    if (otp) return 'SMS OTP ধাপ পাওয়া গেছে। OTP নিজে লিখুন; Guided Autofill এখানে থেমেছে।';
    return '';
  }

  async function runGuidedAutofill() {
    if (!guidedAutofillPayload || guidedAutofillBusy) return;

    const checkpoint = findHumanCheckpoint();
    if (checkpoint) {
      stopGuidedAutofill(true);
      notifyGuidedAutofill(checkpoint);
      return;
    }

    const stepId = getActiveStepId();
    const supportedSteps = new Set([
      'signup-step-1',
      'signup-step-2',
      'signup-step-3',
      'signup-step-4',
      'signup-step-5'
    ]);

    if (!supportedSteps.has(stepId)) {
      if (stepId !== 'unknown') {
        stopGuidedAutofill(true);
        notifyGuidedAutofill('নতুন বা অচেনা BDRIS ধাপ শনাক্ত হয়েছে। নিরাপত্তার জন্য Guided Autofill থেমেছে।');
      } else {
        notifyGuidedAutofill('পরিচিত BDRIS ধাপ শনাক্ত হয়নি। নতুন আবেদন ফর্মের প্রথম ধাপে গিয়ে আবার শুরু করুন।');
      }
      return;
    }
    if (stepId === guidedLastFilledStep) return;

    guidedAutofillBusy = true;
    guidedLastFilledStep = stepId;
    try {
      const report = await handleAutofill('all', guidedAutofillPayload);
      const stepNumber = stepId.replace('signup-step-', '');
      notifyGuidedAutofill(`ধাপ ${stepNumber} পূরণ হয়েছে: ${report}। যাচাই করে BDRIS-এর পরবর্তী ধাপ বাটন চাপুন।`);
    } catch (error) {
      guidedLastFilledStep = '';
      stopGuidedAutofill(true);
      throw error;
    } finally {
      guidedAutofillBusy = false;
      if (guidedAutofillPayload) {
        setTimeout(() => {
          runGuidedAutofill().catch((error) => {
            stopGuidedAutofill(true);
            notifyGuidedAutofill(`অটোফিল বন্ধ হয়েছে: ${error.message}`);
          });
        }, 0);
      }
    }
  }

  // Master Autofill Dispatcher
  async function handleAutofill(section, data) {
    const isCorrectionPage = window.location.href.includes('/br/correction') || data.mode === 'correction';

    if (isCorrectionPage && (section === 'search' || section === 'all')) {
      return await autofillCorrectionPage(data);
    }

    let report = [];
    const activeFieldset = getActiveFieldset();
    const stepId = activeFieldset ? activeFieldset.id : '';

    if (section === 'all') {
      if (stepId === 'signup-step-1' || document.querySelector('#signup-step-1.active')) {
        await fillOfficeStep1(data);
        report.push('ধাপ ১ (অফিস)');
      } else if (stepId === 'signup-step-2' || document.querySelector('#signup-step-2.active')) {
        const personStep = await fillPersonStep2(data);
        report.push('ধাপ ২ (ব্যক্তি ও জন্মস্থান)');
        if (personStep?.personNidMissing) report.push('⚠ নিবন্ধনাধীন ব্যক্তির NID ঘর পাওয়া যায়নি');
      } else if (stepId === 'signup-step-3' || document.querySelector('#signup-step-3.active')) {
        await fillParentsStep3(data);
        report.push('ধাপ ৩ (পিতা-মাতা)');
      } else if (stepId === 'signup-step-4' || document.querySelector('#signup-step-4.active')) {
        await fillAddressStep4(data);
        report.push('ধাপ ৪ (স্থায়ী ও বর্তমান ঠিকানা)');
      } else if (stepId === 'signup-step-5' || document.querySelector('#signup-step-5.active')) {
        await fillContactStep5(data);
        report.push('ধাপ ৫ (আবেদনকারী)');
      } else {
        // Fallback: fill visible controls
        await fillOfficeStep1(data);
        const personStep = await fillPersonStep2(data);
        if (personStep?.personNidMissing) report.push('⚠ নিবন্ধনাধীন ব্যক্তির NID ঘর পাওয়া যায়নি');
        await fillParentsStep3(data);
        await fillAddressStep4(data);
        await fillContactStep5(data);
        report.push('সকল দৃশ্যমান ফিল্ড');
      }
    } else {
      switch (section) {
        case 'office':
          await fillOfficeStep1(data);
          report.push('ধাপ ১ (অফিস ও ঠিকানা টাইপ)');
          break;
        case 'person': {
          const personStep = await fillPersonStep2(data);
          report.push('ধাপ ২ (ব্যক্তির তথ্য ও জন্মস্থান)');
          if (personStep?.personNidMissing) report.push('⚠ নিবন্ধনাধীন ব্যক্তির NID ঘর পাওয়া যায়নি');
          break;
        }
        case 'parents':
          await fillParentsStep3(data);
          report.push('ধাপ ৩ (পিতা ও মাতার বিবরণ)');
          break;
        case 'address':
          await fillAddressStep4(data);
          report.push('ধাপ ৪ (স্থায়ী ও বর্তমান ঠিকানা)');
          break;
        case 'contact':
          await fillContactStep5(data);
          report.push('ধাপ ৫ (আবেদনকারী)');
          break;
      }
    }

    return `সফলভাবে পূরণ করা হয়েছে: ${report.join(', ')}`;
  }

  // 1. Step 1: Office Address Type Selection (#signup-step-1)
  async function fillOfficeStep1(data) {
    const radioBirth = document.querySelector('#officeBirthplace') || document.querySelector('input[value="1"].officeAddressType');
    if (radioBirth && !radioBirth.checked) {
      radioBirth.click();
      radioBirth.dispatchEvent(new Event('change', { bubbles: true }));
      highlightElement(radioBirth);
    }
    return true;
  }

  // 2. Step 2: Person Info & Birthplace Address (#signup-step-2)
  async function fillPersonStep2(data) {
    const p = data.person || {};
    const addr = data.address || {};

    // Auto-split names if user provided a single full string
    let fnBn = p.firstNameBn || '';
    let lnBn = p.lastNameBn || '';
    if (!lnBn && fnBn.includes(' ')) {
      const parts = fnBn.split(/\s+/);
      fnBn = parts[0];
      lnBn = parts.slice(1).join(' ');
    }

    let fnEn = (p.firstNameEn || '').toUpperCase();
    let lnEn = (p.lastNameEn || '').toUpperCase();
    if (!lnEn && fnEn.includes(' ')) {
      const parts = fnEn.split(/\s+/);
      fnEn = parts[0];
      lnEn = parts.slice(1).join(' ');
    }

    // Only populate name parts actually present in the source/review data.
    if (fnBn) setInputValue('#personFirstNameBn', toCleanBanglaName(fnBn));
    if (lnBn) setInputValue('#personLastNameBn', toCleanBanglaName(lnBn));
    if (fnEn) setInputValue('#personFirstNameEn', fnEn);
    if (lnEn) setInputValue('#personLastNameEn', lnEn);

    // Date of Birth (format: DD/MM/YYYY)
    if (p.dob) {
      let formattedDob = p.dob;
      if (p.dob.includes('-')) {
        const parts = p.dob.split('-');
        if (parts.length === 3) formattedDob = `${parts[2]}/${parts[1]}/${parts[0]}`;
      }

      setDobInput('#personBirthDate', formattedDob);

      // Handle BDRIS attachment-types-by-dob modal if it pops up (check repeatedly at 350ms, 750ms, 1200ms)
      const dismissModal = () => {
        const hasAttachBtn = document.querySelector('#hasAttachmentsBtn, .btn-has-attachment, button[data-dismiss="modal"]');
        if (hasAttachBtn && hasAttachBtn.offsetParent !== null) {
          hasAttachBtn.click();
        }
      };
      setTimeout(dismissModal, 350);
      setTimeout(dismissModal, 750);
      setTimeout(dismissModal, 1200);
    }

    // NID belongs in BDRIS step 2: the Person to be Registered section.
    let nidInputFound = !p.nid;
    if (p.nid) {
      const nidInput = findPersonNidInput();
      if (nidInput) {
        setInputValue(nidInput, p.nid);
        nidInputFound = String(nidInput.value || '') === String(p.nid);
      } else {
        console.warn('[BDRIS AI Co-Pilot] Person NID field not found by its official label in step 2.');
      }
    }

    // Gender (case-insensitive)
    if (p.gender) {
      selectOption('#gender', p.gender);
    }

    // Operator-confirmed default: select the second-child option from the BDRIS dropdown.
    // Do not trust Gemini to guess birth order; this fixed workflow preference overrides it.
    const birthOrderSelected = selectSecondChildOption('#thChild');
    if (!birthOrderSelected) {
      clearSelectToPlaceholder('#thChild');
      console.warn('[BDRIS AI Co-Pilot] Could not uniquely identify the second-child option in #thChild.');
    }

    // Cascading Location Dropdowns (Birthplace)
    if (addr.division || addr.district || addr.upazila) {
      await fillCascadingGeoLocation('birthPlace', addr);
    }

    // Remove duplicate village/area phrases before populating the address controls.
    const villageBn = normalizeRepeatedAreaName(addr.villageBn || '');
    const villageEn = normalizeRepeatedAreaName(addr.villageEn || '');

    // Birthplace Address Text Inputs (with postal code)
    let postalEn = toEnglishDigits(addr.postalCode || '').replace(/[^0-9]/g, '');
    let postalBn = toBanglaDigits(addr.postalCode || '').replace(/[^০-৯]/g, '');

    let poBn = (addr.postOfcBn || '').trim();
    let poEn = toCleanEnglishText(addr.postOfcEn || '');
    if (postalBn && !poBn.includes(postalBn)) {
      poBn = `${poBn} - ${postalBn}`.trim().replace(/^-\s*/, '');
    }
    if (postalEn && !poEn.includes(postalEn)) {
      poEn = `${poEn} - ${postalEn}`.trim().replace(/^-\s*/, '');
    }
    poEn = toCleanEnglishText(poEn).toUpperCase();

    setInputValue('#birthPlacePostOfc', poBn);
    setInputValue('#birthPlacePostOfcEn', poEn);
    setInputValue('#birthPlaceVilAreaTownBn', villageBn);
    setInputValue('#birthPlaceVilAreaTownEn', toCleanEnglishText(villageEn).toUpperCase());

    // User Instruction: Never fill "বাসা ও সড়ক (নাম, নম্বর)" - keep blank
    setInputValue('#birthPlaceHouseRoadBn', '', true);
    setInputValue('#birthPlaceHouseRoadEn', '', true);

    return { personNidMissing: Boolean(p.nid && !nidInputFound) };
  }

  // 3. Step 3: Parents' Info (#signup-step-3)
  async function fillParentsStep3(data) {
    const f = data.father || {};
    const m = data.mother || {};

    // Father
    if (f.nameBn) setInputValue('#fatherNameBn, [name*="father.personNameBn"], #fatherFirstNameBn', toCleanBanglaName(f.nameBn));
    if (f.nameEn) setInputValue('#fatherNameEn, [name*="father.personNameEn"], #fatherFirstNameEn', f.nameEn);
    if (f.brn) setInputValue('#fatherBrn, [name*="father.ubrn"]', f.brn);
    setBangladeshNationality('#fatherNationality, [name*="father.personNationality"]');

    // Mother
    if (m.nameBn) setInputValue('#motherNameBn, [name*="mother.personNameBn"], #motherFirstNameBn', toCleanBanglaName(m.nameBn));
    if (m.nameEn) setInputValue('#motherNameEn, [name*="mother.personNameEn"], #motherFirstNameEn', m.nameEn);
    if (m.brn) setInputValue('#motherBrn, [name*="mother.ubrn"]', m.brn);
    setBangladeshNationality('#motherNationality, [name*="mother.personNationality"]');

    return true;
  }

  function setBangladeshNationality(selector) {
    const select = document.querySelector(selector);
    if (!select || !select.options) return false;
    const normalized = (value) => String(value || '').replace(/[^\u0980-\u09FFa-zA-Z]/g, '').toLowerCase();
    const matches = Array.from(select.options).filter((option) => {
      if (!option.value || option.value === '-1') return false;
      const text = normalized(option.text);
      return ['bangladesh', 'bangladeshi', 'বাংলাদেশ', 'বাংলাদেশি', 'বাংলাদেশী', 'বাংলাদেশbangladesh', 'bangladeshবাংলাদেশ', 'bangladeshবাংলাদেশি', 'bangladeshবাংলাদেশী'].includes(text);
    });
    if (matches.length !== 1) return false;
    const selected = selectOption(select, matches[0].value);
    if (selected) highlightElement(select);
    return selected;
  }

  // 4. Step 4: Permanent & Present Address (#signup-step-4)
  async function fillAddressStep4(data) {
    const addr = data.address || {};
    const villageBn = normalizeRepeatedAreaName(addr.villageBn || '');
    const villageEn = normalizeRepeatedAreaName(addr.villageEn || '');

    // Check "Copy Birth Place to Permanent Address" checkbox if present
    const copyBirthPlaceToPerm = document.querySelector('#copyBirthPlaceToPermAddr, input[name="copyBirthPlaceToPermAddr"]');
    if (copyBirthPlaceToPerm) {
      copyBirthPlaceToPerm.click();
      copyBirthPlaceToPerm.dispatchEvent(new Event('change', { bubbles: true }));
      highlightElement(copyBirthPlaceToPerm);
    } else {
      if (addr.division || addr.district || addr.upazila) {
        await fillCascadingGeoLocation('permAddr', addr);
      }
      let postalEn = toEnglishDigits(addr.postalCode || '').replace(/[^0-9]/g, '');
      let postalBn = toBanglaDigits(addr.postalCode || '').replace(/[^০-৯]/g, '');

      let poBn = (addr.postOfcBn || '').trim();
      let poEn = toCleanEnglishText(addr.postOfcEn || '');
      if (postalBn && !poBn.includes(postalBn)) poBn = `${poBn} - ${postalBn}`.trim().replace(/^-\s*/, '');
      if (postalEn && !poEn.includes(postalEn)) poEn = `${poEn} - ${postalEn}`.trim().replace(/^-\s*/, '');
      poEn = toCleanEnglishText(poEn).toUpperCase();

      setInputValue('#permAddrPostOfc', poBn);
      setInputValue('#permAddrPostOfcEn', poEn);
      setInputValue('#permAddrVilAreaTownBn', villageBn);
      setInputValue('#permAddrVilAreaTownEn', toCleanEnglishText(villageEn).toUpperCase());
      setInputValue('#permAddrHouseRoadBn', '', true);
      setInputValue('#permAddrHouseRoadEn', '', true);
    }

    // Check "Copy Permanent Address to Present Address" checkbox
    const copyPermToPresent = document.querySelector('#copyPermAddrToPrsntAddr, input[name="copyPermAddrToPrsntAddr"]');
    if (copyPermToPresent) {
      copyPermToPresent.click();
      copyPermToPresent.dispatchEvent(new Event('change', { bubbles: true }));
      highlightElement(copyPermToPresent);
    } else {
      if (addr.division || addr.district || addr.upazila) {
        await fillCascadingGeoLocation('prsntAddr', addr);
      }
      setInputValue('#prsntAddrPostOfc', addr.postOfcBn || '');
      setInputValue('#prsntAddrPostOfcEn', toCleanEnglishText(addr.postOfcEn || '').toUpperCase());
      setInputValue('#prsntAddrVilAreaTownBn', villageBn);
      setInputValue('#prsntAddrVilAreaTownEn', toCleanEnglishText(villageEn).toUpperCase());
      setInputValue('#prsntAddrHouseRoadBn', '', true);
      setInputValue('#prsntAddrHouseRoadEn', '', true);
    }

    return true;
  }

  function findDeclarationCheckbox() {
    const scope = document.querySelector('#signup-step-5') || document;
    const labels = Array.from(scope.querySelectorAll('label'));

    for (const label of labels) {
      if (!globalThis.BDRISFormDefaults?.isDeclarationText(label.textContent)) continue;

      const associated = label.control ||
        (label.htmlFor ? document.getElementById(label.htmlFor) : null) ||
        label.querySelector('input[type="checkbox"]');
      if (associated?.type === 'checkbox') return associated;

      const container = label.closest('.form-check, .checkbox, .form-group, div');
      const nested = container?.querySelector('input[type="checkbox"]');
      if (nested) return nested;
    }

    // Some BDRIS layouts render the declaration text beside the checkbox rather
    // than inside its label. Require the actual declaration text in an ancestor.
    for (const checkbox of Array.from(scope.querySelectorAll('input[type="checkbox"]'))) {
      let parent = checkbox.parentElement;
      for (let depth = 0; depth < 4 && parent && parent !== scope; depth++, parent = parent.parentElement) {
        if (globalThis.BDRISFormDefaults?.isDeclarationText(parent.textContent)) return checkbox;
      }
    }
    return null;
  }

  function checkApplicantDeclaration() {
    const checkbox = findDeclarationCheckbox();
    if (!checkbox) {
      console.warn('[BDRIS AI Co-Pilot] BDRIS declaration checkbox not found; no unrelated checkbox was changed.');
      return false;
    }

    // Set the state directly so rerunning autofill never toggles it back off.
    if (!checkbox.checked) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('input', { bubbles: true }));
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    }
    highlightElement(checkbox);
    return true;
  }

  // 5. Step 5: Applicant & Contact (#signup-step-5)
  async function fillContactStep5(data) {
    const app = data.applicant || {};
    const relation = globalThis.BDRISFormDefaults?.resolveApplicantRelation(data) || app.relation || '';

    if (relation) {
      const rel = relation.toUpperCase();
      let targetRadio = null;
      if (rel.includes('SELF') || rel.includes('নিজ')) targetRadio = document.querySelector('#self');
      else if (rel.includes('FATHER') || rel.includes('পিতা')) targetRadio = document.querySelector('#father');
      else if (rel.includes('MOTHER') || rel.includes('মাতা')) targetRadio = document.querySelector('#mother');
      else targetRadio = document.querySelector('#others');

      if (targetRadio) {
        if (!targetRadio.checked) targetRadio.click();
        targetRadio.checked = true;
        targetRadio.dispatchEvent(new Event('input', { bubbles: true }));
        targetRadio.dispatchEvent(new Event('change', { bubbles: true }));
        highlightElement(targetRadio);
      } else {
        console.warn('[BDRIS AI Co-Pilot] Applicant relation option was not found:', relation);
      }
    }

    if (app.phone) {
      setInputValue('#applicantPhone, #mobile, input[name*="mobile"], input[name*="Phone"]', app.phone);
    }

    // Match only the actual legal declaration text; never tick an unrelated checkbox.
    checkApplicantDeclaration();

    // Automatically attach uploaded document photos if present on Step 5
    if (Array.isArray(data.files) && data.files.length > 0) {
      try {
        await attachFilesToBdris(data.files);
      } catch (e) {
        console.log('[BDRIS AI Co-Pilot] Auto-attach skipped:', e.message);
      }
    }

    return true;
  }

  // 6. Correction Page Autofill (/br/correction)
  async function autofillCorrectionPage(data) {
    const activeFieldset = document.querySelector('fieldset.active') || document.querySelector('form fieldset');
    const stepId = activeFieldset ? activeFieldset.id : '';

    const brnInput = document.querySelector('#brSearchBrn, input[name="brSearchAliveBrnCorr"], #ubrn, input[name*="ubrn"]');
    const isStep1Search = (stepId === 'signup-step-1' || brnInput) && (!document.querySelector('#birthInfoKey, select.birthInfoKey') || (brnInput && brnInput.offsetParent !== null));

    // Phase 1: Search Form (#signup-step-1)
    if (isStep1Search) {
      const search = data.search || {};
      const brn = search.brn17 || data.person?.brn || '';
      const dob = search.dob || data.person?.dob || '';

      if (brn) {
        setInputValue('#brSearchBrn, input[name="brSearchAliveBrnCorr"], #ubrn, input[name*="ubrn"]', brn);
      }
      if (dob) {
        let fDob = dob.replace(/-/g, '/');
        const parts = dob.split(/[-/]/);
        if (parts.length === 3) {
          if (parts[0].length === 4) {
            // YYYY-MM-DD -> DD/MM/YYYY
            fDob = `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
          } else if (parts[2].length === 4) {
            // DD-MM-YYYY -> DD/MM/YYYY
            fDob = `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
          }
        }
        setDobInput('#brSearchDob, input[name="brSearchDob"]', fDob);
      }

      // Auto-focus CAPTCHA input with pulse highlight
      const captchaInput = document.querySelector('#captchaAns, input[name="captchaAns"]');
      if (captchaInput) {
        captchaInput.focus();
        highlightElement(captchaInput);
        if (!captchaInput.dataset.enterBound) {
          captchaInput.dataset.enterBound = 'true';
          captchaInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const searchBtn = document.querySelector('#search_by_ubrn_and_dob, button[name="search_by_ubrn_and_dob"]');
              if (searchBtn) searchBtn.click();
            }
          });
        }
      }

      return 'সংশোধন অনুসন্ধানের ১৭ ডিজিট BRN ও জন্ম তারিখ পূরণ হয়েছে। ক্যাপচা লিখে "অনুসন্ধান" চাপুন!';
    }

    // Phase 2: Correction Form Step 2 (#signup-step-2)
    return await fillCorrectionStep2(data);
  }

  // Correction Form Step 2 Table Autofill
  async function fillCorrectionStep2(data) {
    const corrections = data.corrections || [];
    let count = 0;

    if (corrections.length > 0) {
      for (let i = 0; i < corrections.length; i++) {
        const c = corrections[i];
        const allKeySelects = document.querySelectorAll('select.birthInfoKey, #birthInfoKey');
        const currentKeySel = allKeySelects[i] || allKeySelects[allKeySelects.length - 1];

        if (currentKeySel && c.fieldKey) {
          selectOption(currentKeySel, c.fieldKey);
          triggerPageChange(currentKeySel.id || 'birthInfoKey', c.fieldKey);
          await sleep(350);

          const rowContainer = currentKeySel.closest('.form-group') || currentKeySel.closest('.row')?.parentElement;
          const valInput = rowContainer ? rowContainer.querySelector('.infoValue input, input[name*="val"]') : document.querySelector('.infoValue input');
          if (valInput && c.newValue) {
            setInputValue(valInput, c.newValue);
          }

          const causeSel = rowContainer ? rowContainer.querySelector('.infoCause select, select[name*="cause"]') : document.querySelector('.infoCause select');
          if (causeSel) {
            selectOptionByPartialText(causeSel, c.reason || 'ভুল লিপিবদ্ধ করা হইয়াছিল');
          }
          count++;

          if (i < corrections.length - 1) {
            const addMoreBtn = document.querySelector('#add-more-correction-info-btn, .btn-add-more');
            if (addMoreBtn) {
              addMoreBtn.click();
              await sleep(400);
            }
          }
        }
      }
    } else {
      // Default: populate Person names if provided
      const p = data.person || {};
      const keySel = document.querySelector('select.birthInfoKey, #birthInfoKey');
      if (keySel && p.firstNameBn) {
        selectOption(keySel, 'personFirstNameBn');
        triggerPageChange(keySel.id || 'birthInfoKey', 'personFirstNameBn');
        await sleep(350);
        const valInput = document.querySelector('.infoValue input');
        if (valInput) setInputValue(valInput, p.firstNameBn);
        const causeSel = document.querySelector('.infoCause select');
        if (causeSel) selectOptionByPartialText(causeSel, 'ভুল লিপিবদ্ধ করা হইয়াছিল');
        count++;
      }
    }

    // Applicant Information on Step 2
    if (data.applicant) {
      if (data.applicant.relation) {
        const appTypeSel = document.querySelector('#applicantType, select[name="applicantType"], select[name*="applicantType"]');
        if (appTypeSel) {
          let relText = 'নিজ';
          if (data.applicant.relation.includes('পিতা') || data.applicant.relation === 'FATHER') relText = 'পিতা';
          else if (data.applicant.relation.includes('মাতা') || data.applicant.relation === 'MOTHER') relText = 'মাতা';
          else if (data.applicant.relation.includes('উত্তরাধিকারী') || data.applicant.relation.includes('ওয়ারিশ')) relText = 'ওয়ারিশ';
          selectOptionByPartialText(appTypeSel, relText);
        }
      }
      if (data.applicant.phone) {
        setInputValue('#applicantPhone, input[name="applicantPhone"], input[name*="applicantPhone"], input[name*="mobile"]', data.applicant.phone);
      }
    }

    return `সংশোধন তথ্য পূরণ হয়েছে (${count}টি বিষয়)।`;
  }

  // Robust Cascading Location Dropdown Helper
  async function fillCascadingGeoLocation(prefix, addr) {
    // Determine Division from District if division is empty or partial
    let divName = addr.division ? addr.division.trim() : '';
    let distName = addr.district ? addr.district.trim() : '';
    const isRangpurDistrict = /রংপুর|rangpur/i.test(distName);

    if (distName) {
      const cleanDist = distName.replace(/জেলা/g, '').trim();
      const mappedDiv = DISTRICT_TO_DIVISION[distName] || DISTRICT_TO_DIVISION[cleanDist];
      if (mappedDiv) {
        divName = mappedDiv;
      }
    }

    const fullAddrContext = ((addr.villageBn || '') + ' ' + (addr.houseRoadBn || '') + ' ' + (addr.postOfcBn || '') + ' ' + (addr.union || '') + ' ' + (addr.upazila || '')).toLowerCase();

    // 1. Country (1 = Bangladesh)
    const countrySel = document.querySelector(`#${prefix}Country, [name="${prefix}Country"]`);
    if (countrySel && countrySel.value !== '1') {
      selectOption(countrySel, '1');
      triggerPageChange(countrySel.id || `${prefix}Country`, '1');
      await waitForOptionsPopulated(`#${prefix}Div, [name="${prefix}Div"]`, 3500);
      await sleep(400);
    }

    // 2. Division (e.g. রংপুর বিভাগ)
    if (divName) {
      const divSel = document.querySelector(`#${prefix}Div, [name="${prefix}Div"]`);
      if (divSel) {
        if (divSel.options.length <= 1) {
          await waitForOptionsPopulated(`#${prefix}Div, [name="${prefix}Div"]`, 5000);
        }
        selectOptionByPartialText(divSel, divName);
        triggerPageChange(divSel.id || `${prefix}Div`, divSel.value);
        await waitForOptionsPopulated(`#${prefix}Dist, [name="${prefix}Dist"]`, 5000);
        await sleep(500);
      }
    }

    // 3. District (e.g. রংপুর)
    if (distName) {
      const cleanDistName = distName.replace(/জেলা|district/gi, '').trim();
      const distSel = document.querySelector(`#${prefix}Dist, [name="${prefix}Dist"]`);
      if (distSel) {
        if (distSel.options.length <= 1) {
          await waitForOptionsPopulated(`#${prefix}Dist, [name="${prefix}Dist"]`, 5000);
        }
        let distOk = selectOptionByPartialText(distSel, distName) || (cleanDistName && selectOptionByPartialText(distSel, cleanDistName));
        if (!distOk) {
          await sleep(1000);
          distOk = selectOptionByPartialText(distSel, distName) || (cleanDistName && selectOptionByPartialText(distSel, cleanDistName));
        }
        if (distOk) {
          triggerPageChange(distSel.id || `${prefix}Dist`, distSel.value);
          await waitForOptionsPopulated(`#${prefix}CityCorpCantOrUpazila, [name="${prefix}CityCorpCantOrUpazila"]`, 5000);
          await sleep(500);
        }
      }
    }

    // 4. Upazila / City Corp / Cantonment
    // If address mentions "সিটি কর্পোরেশন", "নীলকণ্ঠ", or "ধাপ", prioritize City Corporation over rural Upazila!
    let upazilaQuery = addr.upazila || '';
    if (
      fullAddrContext.includes('সিটি কর্পোরেশন') ||
      fullAddrContext.includes('city corp') ||
      (isRangpurDistrict && (
        fullAddrContext.includes('নীলকণ্ঠ') ||
        fullAddrContext.includes('ধাপ') ||
        fullAddrContext.includes('dhap')
      ))
    ) {
      const baseDist = distName.replace(/জেলা|district/gi, '').trim();
      upazilaQuery = `${baseDist} সিটি কর্পোরেশন`.trim();
    }

    const upazilaSel = document.querySelector(`#${prefix}CityCorpCantOrUpazila, [name="${prefix}CityCorpCantOrUpazila"]`);
    if (upazilaSel && upazilaQuery) {
      let upOk = selectOptionByPartialText(upazilaSel, upazilaQuery);
      if (!upOk && addr.upazila) {
        upOk = selectOptionByPartialText(upazilaSel, addr.upazila);
      }
      if (upOk) {
        triggerPageChange(upazilaSel.id || `${prefix}CityCorpCantOrUpazila`, upazilaSel.value);
        await sleep(500);
      }
    }

    // 5. If City Corporation is active: Select Zone (#birthPlaceWardInCityCorp)
    const cityCorpZoneSel = document.querySelector(`#${prefix}WardInCityCorp, [name="${prefix}WardInCityCorp"]`);
    if (cityCorpZoneSel && cityCorpZoneSel.offsetParent !== null) {
      const zoneQuery = addr.union || `${distName} সিটি কর্পোরেশন`;
      selectOptionByPartialText(cityCorpZoneSel, zoneQuery);
      triggerPageChange(cityCorpZoneSel.id || `${prefix}WardInCityCorp`, cityCorpZoneSel.value);
      await waitForOptionsPopulated(`#${prefix}WardInPaurasavaOrUnion, [name="${prefix}WardInPaurasavaOrUnion"]`, 3500);
      await sleep(500);
    }

    // 6. If Rural Union is active: Select Union (#birthPlacePaurasavaOrUnion)
    const unionSel = document.querySelector(`#${prefix}PaurasavaOrUnion, [name="${prefix}PaurasavaOrUnion"]`);
    if (unionSel && unionSel.offsetParent !== null && addr.union) {
      selectOptionByPartialText(unionSel, addr.union);
      triggerPageChange(unionSel.id || `${prefix}PaurasavaOrUnion`, unionSel.value);
      await sleep(500);
    }

    // 7. Ward (Handles Ward 1-33 in City Corp, or Ward 1-9 in Union)
    let wardQuery = addr.ward || '';
    if (!wardQuery && isRangpurDistrict && fullAddrContext.includes('নীলকণ্ঠ')) {
      wardQuery = '19'; // Neelkantha in Rangpur City Corp is Ward 19
    }
    if (!wardQuery && isRangpurDistrict && (fullAddrContext.includes('ধাপ') || fullAddrContext.includes('dhap'))) {
      wardQuery = '16'; // Dhap area in Rangpur City Corp is Ward 16
    }
    if (wardQuery) {
      const wardSel = document.querySelector(`#${prefix}WardInPaurasavaOrUnion, [name="${prefix}WardInPaurasavaOrUnion"]`);
      if (wardSel && wardSel.offsetParent !== null) {
        // Use strict numeric match for ward numbers to avoid '1' matching '16', '11' etc.
        selectOptionByExactOrPartialText(wardSel, toEnglishDigits(String(wardQuery)));
        triggerPageChange(wardSel.id || `${prefix}WardInPaurasavaOrUnion`, wardSel.value);
      }
    }

    // 8. FINAL INTEGRITY CHECK PASS: Ensure Division and District did not get wiped out by AJAX
    await sleep(400);
    const divCheck = document.querySelector(`#${prefix}Div, [name="${prefix}Div"]`);
    if (divCheck && (divCheck.value === '-1' || divCheck.value === '' || divCheck.selectedIndex <= 0) && divName) {
      console.log('[BDRIS AI Co-Pilot] Division was reset by BDRIS AJAX, restoring:', divName);
      selectOptionByPartialText(divCheck, divName);
      triggerPageChange(divCheck.id || `${prefix}Div`, divCheck.value);
      await waitForOptionsPopulated(`#${prefix}Dist, [name="${prefix}Dist"]`, 5000);
      await sleep(400);
    }

    const distCheck = document.querySelector(`#${prefix}Dist, [name="${prefix}Dist"]`);
    if (distCheck && (distCheck.value === '-1' || distCheck.value === '' || distCheck.selectedIndex <= 0) && distName) {
      console.log('[BDRIS AI Co-Pilot] District was reset by BDRIS AJAX, restoring:', distName);
      const cleanDistName = distName.replace(/জেলা|district/gi, '').trim();
      const restored = selectOptionByPartialText(distCheck, distName) || (cleanDistName && selectOptionByPartialText(distCheck, cleanDistName));
      if (restored) {
        triggerPageChange(distCheck.id || `${prefix}Dist`, distCheck.value);
      }
    }
  }

  // Trigger the native input/change events used by the BDRIS form
  function triggerPageChange(elementId, value) {
    if (!elementId) return false;
    const el = document.getElementById(elementId)
      || document.querySelector(`[name="${String(elementId).replace(/["\\\\]/g, '')}"]`);
    if (!el) return false;

    if (value !== undefined && value !== null) el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  // DOM Helpers
  function setDobInput(selector, formattedDob) {
    if (!formattedDob) return;
    const el = document.querySelector(selector);
    if (!el) return;

    el.value = formattedDob;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));

    el.dispatchEvent(new Event('blur', { bubbles: true }));
    highlightElement(el);
  }

  function setInputValue(selectorOrEl, value, clearWhenEmpty = false) {
    if (value === undefined || value === null || (value === '' && !clearWhenEmpty)) return;
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el) return;

    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));

    highlightElement(el);
  }

  function selectSecondChildOption(selectorOrEl) {
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el || !el.options) return false;

    const normalize = (value) => String(value || '')
      .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      .toLowerCase()
      .replace(/[^0-9a-z\u0980-\u09FF]/g, '');

    const matches = [];
    for (let i = 0; i < el.options.length; i++) {
      const option = el.options[i];
      if (!option.value || option.value === '-1' || option.disabled) continue;
      const value = normalize(option.value);
      const label = normalize(option.text);
      const exactSecond = value === '2' || label === '2' || label === '2nd' || label === 'second';
      const ordinalSecond = ['2য়', '2য়', '2তম', '2নং', '2নম্বর', 'দ্বিতীয়', 'দ্বিতীয়'].some((token) => label.includes(token));
      if (exactSecond || ordinalSecond) matches.push(i);
    }

    if (matches.length !== 1) return false;
    el.selectedIndex = matches[0];
    el.value = el.options[matches[0]].value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    highlightElement(el);
    return true;
  }

  function selectOption(selectorOrEl, value) {
    if (!value) return false;
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el || !el.options) return false;

    const valLower = String(value).trim().toLowerCase();
    for (let i = 0; i < el.options.length; i++) {
      const optVal = String(el.options[i].value).trim().toLowerCase();
      const optTxt = el.options[i].text.trim().toLowerCase();
      if (optVal === valLower || optTxt === valLower) {
        el.selectedIndex = i;
        el.value = el.options[i].value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        highlightElement(el);
        return true;
      }
    }
    return false;
  }

  function selectOptionByPartialText(selectorOrEl, query) {
    if (!query) return false;
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el || !el.options) return false;

    const cleanQuery = query.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
    if (!cleanQuery) return false;

    // 1. Exact match ignoring punctuation
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === '' || el.options[i].value === '-1') continue;
      const optText = el.options[i].text.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
      if (optText === cleanQuery) {
        el.selectedIndex = i;
        el.value = el.options[i].value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        highlightElement(el);
        return true;
      }
    }

    // 2. Use a partial match only when exactly one option qualifies.
    // Ambiguous geographic names must remain unset for manual review.
    const partialMatches = [];
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === '' || el.options[i].value === '-1') continue;
      const optText = el.options[i].text.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
      if (optText && (optText.includes(cleanQuery) || cleanQuery.includes(optText))) {
        partialMatches.push(i);
      }
    }
    if (partialMatches.length !== 1) return false;

    const matchIndex = partialMatches[0];
    el.selectedIndex = matchIndex;
    el.value = el.options[matchIndex].value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    highlightElement(el);
    return true;
  }

  // Stricter version for ward numbers: pure-numeric queries only do exact match, no substring
  function selectOptionByExactOrPartialText(selectorOrEl, query) {
    if (!query) return false;
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el || !el.options) return false;

    const cleanQuery = query.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
    if (!cleanQuery) return false;
    const isNumeric = /^\d+$/.test(cleanQuery);

    // 1. Exact match ignoring punctuation (always try first)
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === '' || el.options[i].value === '-1') continue;
      const optText = el.options[i].text.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
      if (optText === cleanQuery) {
        el.selectedIndex = i;
        el.value = el.options[i].value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        highlightElement(el);
        return true;
      }
    }

    // 2. For numeric queries: also try option whose text ends with the number (e.g. "ওয়ার্ড-16" → "16")
    if (isNumeric) {
      for (let i = 0; i < el.options.length; i++) {
        if (el.options[i].value === '' || el.options[i].value === '-1') continue;
        const rawText = el.options[i].text.trim();
        // Extract trailing digits from option text
        const trailingNum = rawText.match(/(\d+)\s*$/);
        if (trailingNum && trailingNum[1] === cleanQuery) {
          el.selectedIndex = i;
          el.value = el.options[i].value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          highlightElement(el);
          return true;
        }
      }
      // For pure numeric, do NOT fall through to substring (avoids "1" matching "11","16" etc.)
      return false;
    }

    // 3. Non-numeric: use a partial match only when it is unique.
    const partialMatches = [];
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === '' || el.options[i].value === '-1') continue;
      const optText = el.options[i].text.replace(/[^\u0980-\u09FFa-zA-Z0-9]/g, '').toLowerCase();
      if (optText && (optText.includes(cleanQuery) || cleanQuery.includes(optText))) {
        partialMatches.push(i);
      }
    }
    if (partialMatches.length !== 1) return false;

    const matchIndex = partialMatches[0];
    el.selectedIndex = matchIndex;
    el.value = el.options[matchIndex].value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    highlightElement(el);
    return true;
  }

  function waitForOptionsPopulated(selector, timeoutMs = 4500) {
    return new Promise((resolve) => {
      const start = Date.now();
      const check = () => {
        const el = document.querySelector(selector);
        if (el && el.options && el.options.length > 1) {
          resolve(true);
        } else if (Date.now() - start > timeoutMs) {
          resolve(false);
        } else {
          setTimeout(check, 150);
        }
      };
      check();
    });
  }

  function highlightElement(el) {
    el.classList.add('bdris-ai-filled', 'bdris-ai-pulse');
    setTimeout(() => el.classList.remove('bdris-ai-pulse'), 400);
  }

  function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }
})();
