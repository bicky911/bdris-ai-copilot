// BDRIS AI Co-Pilot - Sidepanel Controller

document.addEventListener('DOMContentLoaded', async () => {
  // State
  let currentMode = 'new'; // 'new' | 'correction'
  let uploadedFiles = []; // Array<{file, blob, dataUrl, name, sizeBytes, originalSizeBytes}>
  let extractedData = null;
  let settings = {
    apiKey: '',
    model: '',
    locationPreset: null,
    autoCompress: true,
    uppercaseEnglish: true
  };

  // UI Elements
  const modeNewBtn = document.getElementById('modeNewBtn');
  const modeCorrectionBtn = document.getElementById('modeCorrectionBtn');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const settingsDrawer = document.getElementById('settingsDrawer');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const inlineApiKey = document.getElementById('inlineApiKey');
  const toggleInlineApiKey = document.getElementById('toggleInlineApiKey');
  const inlineModelSelect = document.getElementById('inlineModelSelect');
  const inlinePresetDivision = document.getElementById('inlinePresetDivision');
  const inlinePresetDistrict = document.getElementById('inlinePresetDistrict');
  const inlinePresetUpazila = document.getElementById('inlinePresetUpazila');
  const inlinePresetUnion = document.getElementById('inlinePresetUnion');
  const inlinePresetWard = document.getElementById('inlinePresetWard');
  const inlinePresetPostalCode = document.getElementById('inlinePresetPostalCode');
  const saveInlineSettingsBtn = document.getElementById('saveInlineSettingsBtn');
  const openFullTabBtn = document.getElementById('openFullTabBtn');
  const inlineSaveStatus = document.getElementById('inlineSaveStatus');

  const portalStatusBanner = document.getElementById('portalStatusBanner');
  const portalStatusText = document.getElementById('portalStatusText');
  const presetPillContainer = document.getElementById('presetPillContainer');
  const presetSummaryText = document.getElementById('presetSummaryText');
  const editPresetLink = document.getElementById('editPresetLink');

  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const filePreviewList = document.getElementById('filePreviewList');
  const fileCountBadge = document.getElementById('fileCountBadge');
  const extractAiBtn = document.getElementById('extractAiBtn');
  const aiSpinner = document.getElementById('aiSpinner');

  const dataSection = document.getElementById('dataSection');
  const emptyGuide = document.getElementById('emptyGuide');
  const resetDataBtn = document.getElementById('resetDataBtn');
  const correctionSearchFields = document.getElementById('correctionSearchFields');
  const correctionItemsBlock = document.getElementById('correctionItemsBlock');
  const correctionList = document.getElementById('correctionList');

  // Input Fields
  const corrBrn17 = document.getElementById('corrBrn17');
  const corrDob = document.getElementById('corrDob');
  const autofillSearchBtn = document.getElementById('autofillSearchBtn');

  const personFirstNameBn = document.getElementById('personFirstNameBn');
  const personLastNameBn = document.getElementById('personLastNameBn');
  const personFirstNameEn = document.getElementById('personFirstNameEn');
  const personLastNameEn = document.getElementById('personLastNameEn');
  const personDob = document.getElementById('personDob');
  const personGender = document.getElementById('personGender');
  const personBirthOrder = document.getElementById('personBirthOrder');

  const fatherNameBn = document.getElementById('fatherNameBn');
  const fatherNameEn = document.getElementById('fatherNameEn');
  const fatherNid = document.getElementById('fatherNid');
  const fatherBrn = document.getElementById('fatherBrn');

  const motherNameBn = document.getElementById('motherNameBn');
  const motherNameEn = document.getElementById('motherNameEn');
  const motherNid = document.getElementById('motherNid');
  const motherBrn = document.getElementById('motherBrn');

  const addrDivision = document.getElementById('addrDivision');
  const addrDistrict = document.getElementById('addrDistrict');
  const addrUpazila = document.getElementById('addrUpazila');
  const addrUnion = document.getElementById('addrUnion');
  const addrWard = document.getElementById('addrWard');
  const addrPostalCode = document.getElementById('addrPostalCode');
  const addrPostOfcBn = document.getElementById('addrPostOfcBn');
  const addrPostOfcEn = document.getElementById('addrPostOfcEn');
  const addrVillageBn = document.getElementById('addrVillageBn');
  const addrVillageEn = document.getElementById('addrVillageEn');

  const applicantRelation = document.getElementById('applicantRelation');
  const applicantPhone = document.getElementById('applicantPhone');

  // Action Buttons & Real-World UI Elements
  const autofillAllBtn = document.getElementById('autofillAllBtn');
  const fillPersonBtn = document.getElementById('fillPersonBtn');
  const fillParentsBtn = document.getElementById('fillParentsBtn');
  const fillAddressBtn = document.getElementById('fillAddressBtn');
  const fillContactBtn = document.getElementById('fillContactBtn');
  const attachFilesBtn = document.getElementById('attachFilesBtn');
  const recentProfilesBar = document.getElementById('recentProfilesBar');
  const recentProfilesList = document.getElementById('recentProfilesList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const validationBanner = document.getElementById('validationBanner');
  const addCorrectionBtn = document.getElementById('addCorrectionBtn');
  const nidRoleSwitcher = document.getElementById('nidRoleSwitcher');
  const birthOrderCol = document.getElementById('birthOrderCol');
  const addressAccordion = document.getElementById('addressAccordion');

  // 1. Load Settings
  async function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([
        'geminiApiKey',
        'geminiModel',
        'locationPreset',
        'autoCompressImages',
        'uppercaseEnglishNames'
      ], (res) => {
        settings.apiKey = res.geminiApiKey || '';
        settings.model = 'gemini-3.5-flash-lite';
        chrome.storage.local.set({ geminiModel: 'gemini-3.5-flash-lite' });
        settings.locationPreset = res.locationPreset || null;
        settings.autoCompress = res.autoCompressImages !== false;
        settings.uppercaseEnglish = res.uppercaseEnglishNames !== false;

        // Populate inline settings inputs
        if (inlineApiKey) inlineApiKey.value = settings.apiKey;
        if (inlineModelSelect) inlineModelSelect.value = settings.model || '';
        if (settings.locationPreset) {
          const lp = settings.locationPreset;
          if (inlinePresetDivision) inlinePresetDivision.value = lp.division || '';
          if (inlinePresetDistrict) inlinePresetDistrict.value = lp.district || '';
          if (inlinePresetUpazila) inlinePresetUpazila.value = lp.upazila || '';
          if (inlinePresetUnion) inlinePresetUnion.value = lp.union || '';
          if (inlinePresetWard) inlinePresetWard.value = lp.ward || '';
          if (inlinePresetPostalCode) inlinePresetPostalCode.value = lp.postalCode || '';
        }

        // Render Preset Pill
        if (settings.locationPreset && (settings.locationPreset.division || settings.locationPreset.upazila)) {
          const parts = [
            settings.locationPreset.division,
            settings.locationPreset.district,
            settings.locationPreset.upazila,
            settings.locationPreset.union,
            settings.locationPreset.ward ? `ওয়ার্ড ${settings.locationPreset.ward}` : ''
          ].filter(Boolean);
          presetSummaryText.textContent = parts.join(' > ');
          presetPillContainer.style.display = 'flex';
        } else {
          presetPillContainer.style.display = 'none';
        }

        resolve();
      });
    });
  }

  await loadSettings();

  // Settings click - Toggle Inline Settings Drawer
  function toggleSettingsDrawer() {
    if (settingsDrawer.style.display === 'none' || settingsDrawer.style.display === '') {
      settingsDrawer.style.display = 'block';
      settingsDrawer.scrollIntoView({ behavior: 'smooth' });
    } else {
      settingsDrawer.style.display = 'none';
    }
  }

  openSettingsBtn.addEventListener('click', toggleSettingsDrawer);
  if (closeSettingsBtn) {
    closeSettingsBtn.addEventListener('click', () => {
      settingsDrawer.style.display = 'none';
    });
  }
  editPresetLink.addEventListener('click', toggleSettingsDrawer);

  // Toggle API key visibility inside drawer
  if (toggleInlineApiKey) {
    toggleInlineApiKey.addEventListener('click', () => {
      if (inlineApiKey.type === 'password') {
        inlineApiKey.type = 'text';
        toggleInlineApiKey.textContent = 'লুকান';
      } else {
        inlineApiKey.type = 'password';
        toggleInlineApiKey.textContent = 'দেখুন';
      }
    });
  }

  // Save settings from inline drawer
  if (saveInlineSettingsBtn) {
    saveInlineSettingsBtn.addEventListener('click', () => {
      const apiKey = inlineApiKey.value.trim();
      const model = inlineModelSelect.value;
      const preset = {
        division: inlinePresetDivision.value.trim(),
        district: inlinePresetDistrict.value.trim(),
        upazila: inlinePresetUpazila.value.trim(),
        union: inlinePresetUnion.value.trim(),
        ward: inlinePresetWard.value.trim(),
        postalCode: inlinePresetPostalCode.value.trim()
      };

      chrome.storage.local.set({
        geminiApiKey: apiKey,
        geminiModel: model,
        locationPreset: preset
      }, () => {
        settings.apiKey = apiKey;
        settings.model = model;
        settings.locationPreset = preset;

        inlineSaveStatus.textContent = '✓ সেটিংস সফলভাবে সংরক্ষিত হয়েছে!';
        inlineSaveStatus.style.color = '#006A4E';

        loadSettings();

        setTimeout(() => {
          inlineSaveStatus.textContent = '';
          settingsDrawer.style.display = 'none';
        }, 1200);
      });
    });
  }

  // Open full tab options page button
  if (openFullTabBtn) {
    openFullTabBtn.addEventListener('click', () => {
      const optionsUrl = chrome.runtime.getURL('options/options.html');
      if (chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url: optionsUrl });
      } else if (chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      } else {
        window.open(optionsUrl, '_blank');
      }
    });
  }

  // 2. Tab Detection & Ping
  function checkBDRISTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        setBannerStatus('waiting', 'কোনো সক্রিয় ব্রাউজার ট্যাব পাওয়া যায়নি');
        return;
      }
      const tab = tabs[0];
      const url = tab.url || '';

      if (url.includes('bdris.gov.bd')) {
        if (url.includes('/br/application')) {
          setBannerStatus('active', '🟢 BDRIS নতুন আবেদন পেজ সংযুক্ত (/br/application)');
          if (currentMode !== 'new') switchMode('new');
        } else if (url.includes('/br/correction')) {
          setBannerStatus('active', '🟢 BDRIS সংশোধন আবেদন পেজ সংযুক্ত (/br/correction)');
          if (currentMode !== 'correction') switchMode('correction');
        } else {
          setBannerStatus('active', '🟢 BDRIS পোর্টাল সংযুক্ত');
        }
      } else {
        setBannerStatus('waiting', '⚠️ ব্রাউজারে bdris.gov.bd পেজ খুলুন');
      }
    });
  }

  function setBannerStatus(type, msg) {
    portalStatusBanner.className = `status-banner status-${type}`;
    portalStatusText.textContent = msg;
  }

  checkBDRISTab();
  // Poll tab status periodically when sidepanel is open
  setInterval(checkBDRISTab, 3000);

  // 3. Mode Switching
  function switchMode(mode) {
    currentMode = mode;
    if (mode === 'new') {
      modeNewBtn.classList.add('active');
      modeCorrectionBtn.classList.remove('active');
      correctionSearchFields.style.display = 'none';
      correctionItemsBlock.style.display = 'none';
      if (nidRoleSwitcher) nidRoleSwitcher.style.display = 'block';
      if (birthOrderCol) birthOrderCol.style.display = 'block';
      if (addressAccordion) addressAccordion.style.display = 'block';
    } else {
      modeCorrectionBtn.classList.add('active');
      modeNewBtn.classList.remove('active');
      correctionSearchFields.style.display = 'block';
      correctionItemsBlock.style.display = 'block';
      if (nidRoleSwitcher) nidRoleSwitcher.style.display = 'none';
      if (birthOrderCol) birthOrderCol.style.display = 'none';
      if (addressAccordion) addressAccordion.style.display = 'none';
    }
    if (typeof updateValidationBanner === 'function') updateValidationBanner();
  }

  modeNewBtn.addEventListener('click', () => switchMode('new'));
  modeCorrectionBtn.addEventListener('click', () => switchMode('correction'));

  // 4. File Drop & Compression Handling
  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(Array.from(e.dataTransfer.files));
    }
  });

  fileInput.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFiles(Array.from(e.target.files));
      fileInput.value = ''; // Reset for re-selection
    }
  });

  async function processFiles(files) {
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;

      let compressed;
      if (settings.autoCompress) {
        compressed = await ImageCompressor.compress(f);
      } else {
        const reader = new FileReader();
        const dataUrl = await new Promise((res) => {
          reader.onload = (ev) => res(ev.target.result);
          reader.readAsDataURL(f);
        });
        compressed = {
          blob: f,
          dataUrl: dataUrl,
          sizeBytes: f.size,
          originalSizeBytes: f.size
        };
      }

      uploadedFiles.push({
        file: f,
        name: f.name,
        blob: compressed.blob,
        dataUrl: compressed.dataUrl,
        sizeBytes: compressed.sizeBytes,
        originalSizeBytes: compressed.originalSizeBytes
      });
    }

    renderFilePreviews();
  }

  function renderFilePreviews() {
    filePreviewList.innerHTML = '';
    fileCountBadge.textContent = `${uploadedFiles.length}টি ফাইল`;

    if (uploadedFiles.length === 0) {
      extractAiBtn.disabled = true;
      if (attachFilesBtn) attachFilesBtn.style.display = 'none';
      return;
    }

    extractAiBtn.disabled = false;
    if (attachFilesBtn) attachFilesBtn.style.display = 'flex';

    uploadedFiles.forEach((item, idx) => {
      const origKb = Math.round(item.originalSizeBytes / 1024);
      const compKb = Math.round(item.sizeBytes / 1024);

      const div = document.createElement('div');
      div.className = 'file-item';
      div.innerHTML = `
        <img class="file-thumb" src="${item.dataUrl}" alt="thumb">
        <div class="file-info">
          <div class="file-name" title="${item.name}">${item.name}</div>
          <span class="file-compress-badge">
            ${origKb} KB ➔ ${compKb} KB (BDRIS রেডি ✓)
          </span>
        </div>
        <div class="file-actions">
          <button class="btn-file-download" title="কম্প্রেসড ফাইল ডাউনলোড করুন (<2MB)" data-idx="${idx}">⬇️</button>
          <button class="btn-file-remove" title="মুছে ফেলুন" data-idx="${idx}">✖</button>
        </div>
      `;

      // Download handler
      div.querySelector('.btn-file-download').addEventListener('click', (ev) => {
        ev.stopPropagation();
        downloadBlob(item.blob, `bdris_${idx + 1}_${item.name.replace(/\.[^/.]+$/, '')}.jpg`);
      });

      // Remove handler
      div.querySelector('.btn-file-remove').addEventListener('click', (ev) => {
        ev.stopPropagation();
        uploadedFiles.splice(idx, 1);
        renderFilePreviews();
      });

      filePreviewList.appendChild(div);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // 5. Extract with AI
  extractAiBtn.addEventListener('click', async () => {
    if (!settings.apiKey) {
      alert('অনুগ্রহ করে প্রথমে সেটিংস (⚙️) আইকনে ক্লিক করে আপনার Google Gemini API Key দিন।');
      openSettingsBtn.click();
      return;
    }

    const aiStatusText = document.getElementById('aiStatusText');
    extractAiBtn.disabled = true;
    aiSpinner.style.display = 'block';
    if (aiStatusText) {
      aiStatusText.style.display = 'block';
      aiStatusText.textContent = '⚡ এআই প্রস্তুত হচ্ছে...';
    }

    let seconds = 0;
    const timerInterval = setInterval(() => {
      seconds++;
      if (aiStatusText) {
        aiStatusText.textContent = `⚡ তথ্য বিশ্লেষণ চলছে (${seconds} সেকেন্ড)...`;
      }
    }, 1000);

    try {
      const client = new GeminiClient(settings.apiKey, settings.model);
      const imagesPayload = uploadedFiles.map((f) => ({
        base64: f.dataUrl,
        dataUrl: f.dataUrl,
        mimeType: 'image/jpeg',
        label: f.name
      }));

      const result = await client.extractDocuments(
        imagesPayload,
        currentMode,
        settings.locationPreset,
        (statusMsg) => {
          if (aiStatusText) aiStatusText.textContent = statusMsg;
        }
      );
      extractedData = result;

      populateFormWithData(result);

      // Show data section & hide guide
      dataSection.style.display = 'block';
      emptyGuide.style.display = 'none';

      // Scroll to data section
      dataSection.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('AI Extraction Error:', err);
      alert(`তথ্য এক্সট্র্যাক্ট করতে সমস্যা হয়েছে:\n${err.message}`);
    } finally {
      clearInterval(timerInterval);
      extractAiBtn.disabled = false;
      aiSpinner.style.display = 'none';
      if (aiStatusText) {
        aiStatusText.style.display = 'none';
        aiStatusText.textContent = '';
      }
    }
  });

  // 6. Populate Form Review Fields
  function populateFormWithData(d) {
    if (!d) return;

    // Person
    if (d.person) {
      personFirstNameBn.value = d.person.nameBn?.split(' ')?.[0] || d.person.nameBn || '';
      personLastNameBn.value = d.person.nameBn?.split(' ')?.slice(1)?.join(' ') || '';
      
      const enNames = (d.person.nameEn || '').replace(/\./g, ' ').trim().split(/\s+/);
      personFirstNameEn.value = enNames[0] || '';
      personLastNameEn.value = enNames.slice(1).join(' ') || '';
      
      if (d.person.dob) personDob.value = d.person.dob;
      if (d.person.gender) {
        const g = d.person.gender.toUpperCase();
        if (g.includes('FEMALE') || g.includes('নারী') || g.includes('মহিলা')) {
          personGender.value = 'FEMALE';
        } else if (g.includes('THIRD') || g.includes('হিজড়া')) {
          personGender.value = 'THIRD_GENDER';
        } else {
          personGender.value = 'MALE';
        }
      }
      if (d.person.birthOrder) personBirthOrder.value = String(d.person.birthOrder);
    }

    // Father
    if (d.father) {
      fatherNameBn.value = d.father.nameBn || '';
      fatherNameEn.value = (d.father.nameEn || '').replace(/\./g, ' ').trim();
      fatherNid.value = d.father.nid || '';
      fatherBrn.value = d.father.brn || '';
    }

    // Mother
    if (d.mother) {
      motherNameBn.value = d.mother.nameBn || '';
      motherNameEn.value = (d.mother.nameEn || '').replace(/\./g, ' ').trim();
      motherNid.value = d.mother.nid || '';
      motherBrn.value = d.mother.brn || '';
    }

    // Address
    const addr = d.birthPlaceAddress || d.permanentAddress || {};
    if (addr) {
      addrDivision.value = addr.division || '';
      addrDistrict.value = addr.district || '';
      addrUpazila.value = addr.upazila || '';
      addrUnion.value = addr.union || '';
      addrWard.value = addr.ward || '';
      addrPostalCode.value = addr.postalCode || '';
      addrPostOfcBn.value = addr.postOfficeBn || '';
      addrPostOfcEn.value = addr.postOfficeEn || '';
      addrVillageBn.value = addr.villageBn || '';
      addrVillageEn.value = addr.villageEn || '';
    }

    // Contact
    if (d.applicant) {
      if (d.applicant.relation) {
        const r = d.applicant.relation;
        if (r.includes('পিতা') || r.includes('FATHER')) applicantRelation.value = 'FATHER';
        else if (r.includes('মাতা') || r.includes('MOTHER')) applicantRelation.value = 'MOTHER';
        else if (r.includes('নিজ') || r.includes('SELF')) applicantRelation.value = 'SELF';
        else applicantRelation.value = 'GUARDIAN';
      }
      if (d.applicant.mobile) applicantPhone.value = d.applicant.mobile;
    }

    // Safety Fallback: If Person name is empty, but Father name has cardholder name from a single NID
    if (!personFirstNameBn.value && !personLastNameBn.value && fatherNameBn.value && (applicantRelation.value === 'SELF' || uploadedFiles.length <= 1)) {
      const partsBn = fatherNameBn.value.split(/\s+/);
      personFirstNameBn.value = partsBn[0] || '';
      personLastNameBn.value = partsBn.slice(1).join(' ') || '';

      if (fatherNameEn.value) {
        const partsEn = fatherNameEn.value.split(/\s+/);
        personFirstNameEn.value = partsEn[0] || '';
        personLastNameEn.value = partsEn.slice(1).join(' ') || '';
      }
      applicantRelation.value = 'SELF';
      if (roleApplicantBtn && roleChildBtn) {
        roleApplicantBtn.classList.add('active');
        roleChildBtn.classList.remove('active');
      }
    } else if (personFirstNameBn.value) {
      if (roleApplicantBtn && roleChildBtn) {
        roleApplicantBtn.classList.add('active');
        roleChildBtn.classList.remove('active');
      }
    }

    // Correction specific
    if (d.mode === 'correction' || currentMode === 'correction' || (d.search && d.search.brn17)) {
      if (currentMode !== 'correction') switchMode('correction');
      if (d.search) {
        corrBrn17.value = d.search.brn17 || '';
        if (d.search.dob) corrDob.value = d.search.dob;
      } else {
        if (d.person?.brn) corrBrn17.value = d.person.brn;
        if (d.person?.dob) corrDob.value = d.person.dob;
      }

      if (d.corrections && d.corrections.length > 0) {
        renderCorrectionItems(d.corrections);
      } else {
        const defaultCorrections = [
          { fieldKey: 'personFirstNameBn', fieldLabel: 'নামের প্রথম অংশ বাংলায়', newValue: personFirstNameBn.value, reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' },
          { fieldKey: 'personLastNameBn', fieldLabel: 'নামের শেষ অংশ বাংলায়', newValue: personLastNameBn.value, reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' },
          { fieldKey: 'personFirstNameEn', fieldLabel: 'First Name in English', newValue: personFirstNameEn.value, reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' },
          { fieldKey: 'personLastNameEn', fieldLabel: 'Last Name in English', newValue: personLastNameEn.value, reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' }
        ].filter(item => item.newValue);
        if (defaultCorrections.length > 0) {
          renderCorrectionItems(defaultCorrections);
        }
      }
    }

    saveRecentProfile(d);
    updateValidationBanner();
  }

  function renderCorrectionItems(corrections) {
    correctionList.innerHTML = '';
    corrections.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'correction-item';
      item.innerHTML = `
        <span class="corr-field">${c.fieldLabel || c.fieldKey}:</span>
        <span class="corr-val">${c.newValue}</span>
        <span class="badge-tag">${c.reason || 'ভুল লিপিবদ্ধ করা হইয়াছিল'}</span>
        <button type="button" class="btn-file-remove" title="মুছুন" data-corr-idx="${idx}" style="margin-left:auto;">✖</button>
      `;
      item.querySelector('[data-corr-idx]').addEventListener('click', () => {
        if (extractedData && Array.isArray(extractedData.corrections)) {
          extractedData.corrections.splice(idx, 1);
          renderCorrectionItems(extractedData.corrections);
        }
      });
      correctionList.appendChild(item);
    });
  }

  if (addCorrectionBtn) {
    addCorrectionBtn.addEventListener('click', () => {
      const fieldOptions = [
        ['personFirstNameBn', 'নামের প্রথম অংশ বাংলায়'],
        ['personLastNameBn', 'নামের শেষ অংশ বাংলায়'],
        ['personFirstNameEn', 'First Name in English'],
        ['personLastNameEn', 'Last Name in English'],
        ['dob', 'জন্ম তারিখ (YYYY-MM-DD)'],
        ['fatherNameBn', 'পিতার নাম বাংলায়'],
        ['fatherNameEn', 'Father Name in English'],
        ['motherNameBn', 'মাতার নাম বাংলায়'],
        ['motherNameEn', 'Mother Name in English']
      ];
      const choice = prompt(
        'কোন তথ্য সংশোধন করতে চান? নম্বর লিখুন:\n' +
        fieldOptions.map((o, i) => `${i + 1}. ${o[1]}`).join('\n')
      );
      const idx = parseInt(choice, 10) - 1;
      if (isNaN(idx) || idx < 0 || idx >= fieldOptions.length) return;
      const [fieldKey, fieldLabel] = fieldOptions[idx];
      const newValue = prompt(`"${fieldLabel}" এর নতুন সঠিক মান লিখুন:`);
      if (!newValue || !newValue.trim()) return;

      if (!extractedData) extractedData = { mode: 'correction', corrections: [] };
      if (!Array.isArray(extractedData.corrections)) extractedData.corrections = [];
      extractedData.corrections.push({
        fieldKey,
        fieldLabel,
        newValue: newValue.trim(),
        reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল'
      });
      renderCorrectionItems(extractedData.corrections);
    });
  }

  // 7. Reset Form
  resetDataBtn.addEventListener('click', () => {
    if (confirm('বর্তমান আবেদন মুছে নতুন করে শুরু করতে চান?')) {
      uploadedFiles = [];
      extractedData = null;
      renderFilePreviews();
      dataSection.style.display = 'none';
      emptyGuide.style.display = 'flex';
    }
  });

  // 8. Accordion Toggles
  document.querySelectorAll('.accordion-header').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const parent = hdr.parentElement;
      const body = parent.querySelector('.accordion-body');
      const toggle = hdr.querySelector('.acc-toggle');

      if (body.style.display === 'none') {
        body.style.display = 'block';
        toggle.textContent = '▼';
        parent.classList.add('open');
      } else {
        body.style.display = 'none';
        toggle.textContent = '▶';
        parent.classList.remove('open');
      }
    });
  });

  // 9. Collect Current Review Data for Dispatching
  function collectCurrentFormData() {
    return {
      mode: currentMode,
      person: {
        firstNameBn: personFirstNameBn.value.trim(),
        lastNameBn: personLastNameBn.value.trim(),
        firstNameEn: personFirstNameEn.value.trim().toUpperCase(),
        lastNameEn: personLastNameEn.value.trim().toUpperCase(),
        dob: personDob.value,
        gender: personGender.value,
        birthOrder: personBirthOrder.value
      },
      father: {
        nameBn: fatherNameBn.value.trim(),
        nameEn: fatherNameEn.value.trim().toUpperCase(),
        nid: fatherNid.value.trim(),
        brn: fatherBrn.value.trim()
      },
      mother: {
        nameBn: motherNameBn.value.trim(),
        nameEn: motherNameEn.value.trim().toUpperCase(),
        nid: motherNid.value.trim(),
        brn: motherBrn.value.trim()
      },
      address: {
        division: addrDivision.value.trim(),
        district: addrDistrict.value.trim(),
        upazila: addrUpazila.value.trim(),
        union: addrUnion.value.trim(),
        ward: addrWard.value.trim(),
        postalCode: addrPostalCode.value.trim(),
        postOfcBn: addrPostOfcBn.value.trim(),
        postOfcEn: addrPostOfcEn.value.trim(),
        villageBn: addrVillageBn.value.trim(),
        villageEn: addrVillageEn.value.trim(),
        houseRoadBn: '',
        houseRoadEn: ''
      },
      applicant: {
        relation: applicantRelation.value,
        phone: applicantPhone.value.trim()
      },
      search: {
        brn17: corrBrn17.value.trim(),
        dob: corrDob.value
      },
      corrections: extractedData?.corrections || []
    };
  }

  // Role switcher buttons
  const roleApplicantBtn = document.getElementById('roleApplicantBtn');
  const roleChildBtn = document.getElementById('roleChildBtn');

  function setApplicantFromNid() {
    if (fatherNameBn.value) {
      const partsBn = fatherNameBn.value.split(/\s+/);
      personFirstNameBn.value = partsBn[0] || '';
      personLastNameBn.value = partsBn.slice(1).join(' ') || '';
    }
    if (fatherNameEn.value) {
      const partsEn = fatherNameEn.value.split(/\s+/);
      personFirstNameEn.value = partsEn[0] || '';
      personLastNameEn.value = partsEn.slice(1).join(' ') || '';
    }
    // Only set gender if not already determined
    if (!personGender.value) {
      const full = ((fatherNameBn.value || '') + ' ' + (fatherNameEn.value || '')).toLowerCase();
      if (full.includes('মোছা') || full.includes('বেগম') || full.includes('khatun') || full.includes('begum')) {
        personGender.value = 'FEMALE';
      } else {
        personGender.value = 'MALE';
      }
    }
    applicantRelation.value = 'SELF';
    if (roleApplicantBtn && roleChildBtn) {
      roleApplicantBtn.classList.add('active');
      roleChildBtn.classList.remove('active');
    }
    showToast('✓ আবেদনকারীর নিজের নাম হিসেবে সেট করা হয়েছে');
  }

  if (roleApplicantBtn) {
    roleApplicantBtn.addEventListener('click', setApplicantFromNid);
  }

  if (roleChildBtn) {
    roleChildBtn.addEventListener('click', () => {
      roleChildBtn.classList.add('active');
      roleApplicantBtn.classList.remove('active');
      applicantRelation.value = 'FATHER';
      showToast('👶 পিতার NID মোড সক্রিয় (সন্তানের নাম দিন)');
      personFirstNameBn.focus();
    });
  }

  // Auto split full name if typed into first name
  if (personFirstNameBn) {
    personFirstNameBn.addEventListener('input', () => {
      const val = personFirstNameBn.value;
      if (val.includes(' ') && !personLastNameBn.value) {
        const parts = val.split(/\s+/);
        personFirstNameBn.value = parts[0];
        personLastNameBn.value = parts.slice(1).join(' ');
      }
    });
  }

  if (personFirstNameEn) {
    personFirstNameEn.addEventListener('input', () => {
      const val = personFirstNameEn.value;
      if (val.includes(' ') && !personLastNameEn.value) {
        const parts = val.split(/\s+/);
        personFirstNameEn.value = parts[0].toUpperCase();
        personLastNameEn.value = parts.slice(1).join(' ').toUpperCase();
      }
    });
  }

  // 10. Autofill Messaging
  function sendAutofillCommand(section) {
    if ((section === 'all' || section === 'person') && currentMode === 'new') {
      const pFnBn = personFirstNameBn.value.trim();
      const pLnBn = personLastNameBn.value.trim();
      const pFnEn = personFirstNameEn.value.trim();

      if (!pFnBn && !pLnBn && !pFnEn) {
        if (fatherNameBn.value) {
          const isAdult = confirm(
            `⚠️ নিবন্ধনাধীন ব্যক্তির নাম খালি রয়েছে!\n\nএটি কি আবেদনকারীর নিজের জন্ম নিবন্ধন আবেদন?\n\n• 'OK' চাপলে NID-র নাম (${fatherNameBn.value}) ব্যক্তির নাম হিসেবে সেট হয়ে অটোফিল হবে।\n• 'Cancel' চাপলে নিচে সন্তানের নাম টাইপ করতে পারবেন।`
          );
          if (isAdult) {
            setApplicantFromNid();
          } else {
            personFirstNameBn.focus();
            return;
          }
        }
      }
    }

  function getValidationWarnings(payload) {
    const warnings = [];
    const hasBengali = (s) => /[\u0980-\u09FF]/.test(String(s || ''));
    const digitsOnly = (s) => String(s || '').replace(/\D/g, '');

    if (payload.mode === 'correction' && payload.search?.brn17) {
      const brn = digitsOnly(payload.search.brn17);
      if (brn && brn.length !== 17) warnings.push(`সংশোধনের BRN ১৭ ডিজিটের নয় (${brn.length} ডিজিট)`);
    }

    const checkNid = (val, label) => {
      const d = digitsOnly(val);
      if (d && ![10, 13, 17].includes(d.length)) warnings.push(`${label} NID (${d.length} ডিজিট) — ১০/১৩/১৭ ডিজিট হওয়া উচিত`);
    };
    const checkBrn = (val, label) => {
      const d = digitsOnly(val);
      if (d && d.length !== 17) warnings.push(`${label} BRN (${d.length} ডিজিট) — ১৭ ডিজিট হওয়া উচিত`);
    };

    if (payload.father) {
      checkNid(payload.father.nid, 'পিতার');
      checkBrn(payload.father.brn, 'পিতার');
    }
    if (payload.mother) {
      checkNid(payload.mother.nid, 'মাতার');
      checkBrn(payload.mother.brn, 'মাতার');
    }
    if (payload.applicant?.mobile) {
      const mob = digitsOnly(payload.applicant.mobile);
      if (mob && !/^01\d{9}$/.test(mob)) warnings.push(`মোবাইল নম্বর (${mob}) ১১ ডিজিটের 01... ফরম্যাটে নয়`);
    }
    if (hasBengali(payload.person?.firstNameEn) || hasBengali(payload.person?.lastNameEn)) {
      warnings.push('ব্যক্তির ইংরেজি নামে বাংলা অক্ষর রয়েছে');
    }
    if (hasBengali(payload.address?.postOfficeEn) || hasBengali(payload.address?.villageEn)) {
      warnings.push('ঠিকানার ইংরেজি ঘরে বাংলা অক্ষর রয়েছে');
    }
    return warnings;
  }

  const payload = collectCurrentFormData();
  const warnings = getValidationWarnings(payload);
  if (warnings.length > 0) {
    showToast(`⚠️ ${warnings[0]}`, '#b45309', 4200);
  }
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        alert('কোনো সক্রিয় ট্যাব পাওয়া যায়নি!');
        return;
      }

      const filesToAttach = (section === 'all' || section === 'contact')
        ? uploadedFiles.map((f) => ({ name: f.name, dataUrl: f.dataUrl }))
        : [];
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'AUTOFILL_BDRIS',
        section: section,
        payload: { ...payload, files: filesToAttach }
      }, (res) => {
        if (chrome.runtime.lastError) {
          alert(`অটোফিল ত্রুটি: ${chrome.runtime.lastError.message}\nঅনুগ্রহ করে নিশ্চিত করুন যে আপনি bdris.gov.bd পেজে আছেন এবং পেজটি রিফ্রেশ করুন।`);
        } else if (res && res.success) {
          showToast(`✓ ${res.message || 'অটোফিল সফল হয়েছে!'}`);
        } else {
          alert(`অটোফিল ব্যর্থ হয়েছে: ${res?.error || 'অজানা ত্রুটি'}`);
        }
      });
    });
  }

  autofillAllBtn.addEventListener('click', () => sendAutofillCommand('all'));
  fillPersonBtn.addEventListener('click', () => sendAutofillCommand('person'));
  fillParentsBtn.addEventListener('click', () => sendAutofillCommand('parents'));
  if (fillAddressBtn) {
    fillAddressBtn.addEventListener('click', () => sendAutofillCommand('address'));
  }
  fillContactBtn.addEventListener('click', () => sendAutofillCommand('contact'));
  if (autofillSearchBtn) {
    autofillSearchBtn.addEventListener('click', () => sendAutofillCommand('search'));
  }

  if (attachFilesBtn) {
    attachFilesBtn.addEventListener('click', () => {
      if (!uploadedFiles.length) {
        showToast('⚠️ আগে ডকুমেন্ট ছবি আপলোড করুন।', '#b45309');
        return;
      }
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs || !tabs.length) return;
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'ATTACH_FILES_BDRIS',
          files: uploadedFiles.map((f) => ({ name: f.name, dataUrl: f.dataUrl }))
        }, (res) => {
          if (chrome.runtime.lastError) {
            alert(`সংযুক্তি ত্রুটি: ${chrome.runtime.lastError.message}`);
          } else if (res && res.success) {
            showToast(`✓ ${res.message}`);
          } else {
            alert(res?.error || 'ফাইল সংযুক্ত করা যায়নি।');
          }
        });
      });
    });
  }

  function updateValidationBanner() {
    if (!validationBanner) return;
    if (dataSection.style.display === 'none') {
      validationBanner.style.display = 'none';
      return;
    }
    const payload = collectCurrentFormData();
    const warnings = [];
    const hasBengali = (s) => /[\u0980-\u09FF]/.test(String(s || ''));
    const digitsOnly = (s) => String(s || '').replace(/\D/g, '');

    if (payload.mode === 'correction' && payload.search?.brn17) {
      const brn = digitsOnly(payload.search.brn17);
      if (brn && brn.length !== 17) warnings.push(`সংশোধনের BRN ১৭ ডিজিটের নয় (${brn.length} ডিজিট)`);
    }
    const fNid = digitsOnly(payload.father?.nid);
    if (fNid && ![10, 13, 17].includes(fNid.length)) warnings.push(`পিতার NID ${fNid.length} ডিজিটের (১০/১৩/১৭ হওয়া উচিত)`);
    const mNid = digitsOnly(payload.mother?.nid);
    if (mNid && ![10, 13, 17].includes(mNid.length)) warnings.push(`মাতার NID ${mNid.length} ডিজিটের (১০/১৩/১৭ হওয়া উচিত)`);
    const mob = digitsOnly(payload.applicant?.phone);
    if (mob && !/^01\d{9}$/.test(mob)) warnings.push(`মোবাইল নম্বর (${mob}) ১১ ডিজিটের 01... ফরম্যাটে নয়`);
    if (hasBengali(payload.person?.firstNameEn) || hasBengali(payload.person?.lastNameEn)) {
      warnings.push('ব্যক্তির ইংরেজি নামে বাংলা অক্ষর রয়েছে');
    }
    if (hasBengali(payload.address?.postOfcEn) || hasBengali(payload.address?.villageEn)) {
      warnings.push('ঠিকানার ইংরেজি ঘরে বাংলা অক্ষর রয়েছে');
    }

    if (warnings.length === 0) {
      validationBanner.style.display = 'none';
      validationBanner.innerHTML = '';
    } else {
      validationBanner.style.display = 'block';
      validationBanner.innerHTML = `<strong>⚠️ যাচাই করুন:</strong><ul>${warnings.map((w) => `<li>${w}</li>`).join('')}</ul>`;
    }
  }

  dataSection.addEventListener('input', updateValidationBanner);
  dataSection.addEventListener('change', updateValidationBanner);

  function saveRecentProfile(d) {
    if (!d || (!d.person?.nameBn && !d.person?.nameEn && !d.search?.brn17)) return;
    chrome.storage.local.get(['recentBdrisProfiles'], (res) => {
      const list = Array.isArray(res.recentBdrisProfiles) ? res.recentBdrisProfiles : [];
      const label = d.person?.nameBn || d.person?.nameEn || d.search?.brn17 || 'অজানা';
      const entry = {
        id: Date.now(),
        label: `${d.mode === 'correction' ? '✏️' : '📝'} ${label}`,
        data: d
      };
      const filtered = list.filter((x) => x.label !== entry.label).slice(0, 4);
      const updated = [entry, ...filtered];
      chrome.storage.local.set({ recentBdrisProfiles: updated }, renderRecentProfiles);
    });
  }

  function renderRecentProfiles() {
    if (!recentProfilesBar || !recentProfilesList) return;
    chrome.storage.local.get(['recentBdrisProfiles'], (res) => {
      const list = Array.isArray(res.recentBdrisProfiles) ? res.recentBdrisProfiles : [];
      if (list.length === 0) {
        recentProfilesBar.style.display = 'none';
        return;
      }
      recentProfilesBar.style.display = 'block';
      recentProfilesList.innerHTML = '';
      list.forEach((entry) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'recent-chip';
        btn.textContent = entry.label;
        btn.addEventListener('click', () => {
          extractedData = JSON.parse(JSON.stringify(entry.data));
          switchMode(extractedData.mode === 'correction' ? 'correction' : 'new');
          populateFormWithData(extractedData);
          dataSection.style.display = 'block';
          emptyGuide.style.display = 'none';
          showToast('✓ সাম্প্রতিক তথ্য লোড হয়েছে');
        });
        recentProfilesList.appendChild(btn);
      });
    });
  }

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
      chrome.storage.local.remove('recentBdrisProfiles', renderRecentProfiles);
    });
  }

  renderRecentProfiles();

  function showToast(msg, bgColor = '#006A4E', durationMs = 2800) {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.backgroundColor = bgColor;
    toast.style.color = 'white';
    toast.style.padding = '8px 16px';
    toast.style.borderRadius = '6px';
    toast.style.fontSize = '12px';
    toast.style.fontWeight = '600';
    toast.style.zIndex = '9999';
    toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, durationMs);
  }
});
