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
    uppercaseEnglish: true,
    rememberRecentProfiles: false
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
  const fatherBrn = document.getElementById('fatherBrn');

  const motherNameBn = document.getElementById('motherNameBn');
  const motherNameEn = document.getElementById('motherNameEn');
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
  const personNid = document.getElementById('personNid');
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
        'uppercaseEnglishNames',
        'rememberRecentProfiles'
      ], (res) => {
        settings.apiKey = res.geminiApiKey || '';
        settings.model = res.geminiModel === 'gemini-3.5-flash-lite'
          ? 'gemini-3.5-flash-lite'
          : 'gemini-3.8-flash';
        settings.rememberRecentProfiles = res.rememberRecentProfiles === true;
        chrome.storage.local.set({ geminiModel: settings.model });
        settings.locationPreset = res.locationPreset || null;
        settings.autoCompress = res.autoCompressImages !== false;
        settings.uppercaseEnglish = res.uppercaseEnglishNames !== false;

        // Populate inline settings inputs
        if (inlineApiKey) inlineApiKey.value = settings.apiKey;
        if (inlineModelSelect) inlineModelSelect.value = settings.model || 'gemini-3.8-flash';
        const rememberRecentProfilesInput = document.getElementById('rememberRecentProfiles');
        if (rememberRecentProfilesInput) rememberRecentProfilesInput.checked = settings.rememberRecentProfiles;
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

        renderRecentProfiles();
        resolve();
      });
    });
  }

  await loadSettings();

  // Persistent operator memory: local rules and privacy-safe issue patterns only.
  const memoryEngine = new BDRISMemoryEngine(chrome.storage.local);
  let memoryState = await memoryEngine.load();
  const memoryList = document.getElementById('memoryList');
  const memoryStatus = document.getElementById('memoryStatus');
  const rememberFeedbackBtn = document.getElementById('rememberFeedbackBtn');

  function renderMemory() {
    if (!memoryList) return;
    memoryList.replaceChildren();
    for (const rule of memoryState.rules) {
      const item = document.createElement('div');
      item.className = 'memory-item';
      const copy = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = rule.title;
      const description = document.createElement('small');
      description.textContent = rule.instruction;
      copy.append(title, description);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn-text-link';
      remove.textContent = 'মুছুন';
      remove.dataset.memoryRemove = rule.id;
      item.append(copy, remove);
      memoryList.append(item);
    }
    if (memoryState.issues.length) {
      const heading = document.createElement('small');
      heading.className = 'memory-issues-heading';
      heading.textContent = 'সাম্প্রতিক সমস্যা (শুধু সতর্কতা, নিয়ম নয়)';
      memoryList.append(heading);
      for (const issue of memoryState.issues.slice(-5)) {
        const item = document.createElement('div');
        item.className = 'memory-issue';
        item.textContent = issue.category;
        memoryList.append(item);
      }
    }
  }

  if (memoryList) {
    memoryList.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-memory-remove]');
      if (!button) return;
      memoryState = await memoryEngine.remove(button.dataset.memoryRemove);
      renderMemory();
      if (memoryStatus) memoryStatus.textContent = 'মেমোরি মুছে ফেলা হয়েছে।';
    });
  }
  renderMemory();

  if (rememberFeedbackBtn) {
    rememberFeedbackBtn.addEventListener('click', async () => {
      const selected = feedbackOptions
        ? Array.from(feedbackOptions.querySelectorAll('[data-feedback][aria-pressed="true"]'))
          .map((button) => button.dataset.feedback)
        : [];
      if (!selected.length) {
        if (memoryStatus) memoryStatus.textContent = 'আগে নিচের একটি বা একাধিক সমস্যায় ট্যাপ করুন।';
        return;
      }
      const result = await memoryEngine.rememberFeedback(selected);
      memoryState = result.state;
      renderMemory();
      if (memoryStatus) {
        memoryStatus.textContent = result.remembered.length
          ? 'নির্বাচিত সংশোধন মেমোরিতে রাখা হয়েছে।'
          : 'সমস্যার ধরন মনে রাখা হয়েছে; এটি এখনো কোনো স্থায়ী নিয়ম নয়।';
      }
    });
  }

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
        locationPreset: preset,
        rememberRecentProfiles: document.getElementById('rememberRecentProfiles')?.checked === true
      }, () => {
        settings.apiKey = apiKey;
        settings.model = model === 'gemini-3.5-flash-lite' ? model : 'gemini-3.8-flash';
        settings.locationPreset = preset;
        settings.rememberRecentProfiles = document.getElementById('rememberRecentProfiles')?.checked === true;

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
  let portalLaunchPromise = null;
  let portalCheckBusy = false;
  let portalLaunchAttempted = false;
  let portalTabId = null;
  const BDRIS_URL_PATTERNS = ['*://bdris.gov.bd/*', '*://*.bdris.gov.bd/*'];

  function portalUrlForMode(mode = currentMode) {
    return mode === 'correction'
      ? 'https://bdris.gov.bd/br/correction'
      : 'https://bdris.gov.bd/br/application';
  }

  function isPortalUrl(url) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      return host === 'bdris.gov.bd' || host.endsWith('.bdris.gov.bd');
    } catch {
      return false;
    }
  }

  function queryTabs(query) {
    return new Promise((resolve, reject) => {
      chrome.tabs.query(query, (tabs) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(tabs || []);
      });
    });
  }

  function updateTab(tabId, changes) {
    return new Promise((resolve, reject) => {
      chrome.tabs.update(tabId, changes, (tab) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(tab);
      });
    });
  }

  function createTab(properties) {
    return new Promise((resolve, reject) => {
      chrome.tabs.create(properties, (tab) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(tab);
      });
    });
  }

  function waitForTabLoad(tabId, timeoutMs = 18000) {
    return new Promise((resolve) => {
      let finished = false;
      const finish = (tab) => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        resolve(tab || { id: tabId });
      };
      const onUpdated = (updatedId, changeInfo, tab) => {
        if (updatedId === tabId && changeInfo.status === 'complete') finish(tab);
      };
      const timeout = setTimeout(() => finish(null), timeoutMs);
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.get(tabId, (tab) => {
        if (!chrome.runtime.lastError && tab?.status === 'complete') finish(tab);
      });
    });
  }

  async function ensurePortalTab(mode = currentMode, navigateCurrentPortal = false) {
    if (portalLaunchPromise) return portalLaunchPromise;

    const task = (async () => {
      const targetUrl = portalUrlForMode(mode);
      const targetPath = mode === 'correction' ? '/br/correction' : '/br/application';
      const activeTabs = await queryTabs({ active: true, currentWindow: true });
      const activeTab = activeTabs[0];

      if (activeTab && isPortalUrl(activeTab.url || '')) {
        let path = '/';
        try { path = new URL(activeTab.url).pathname; } catch {}
        const needsRoute = navigateCurrentPortal || path === '/' || path === '';
        if (needsRoute && !String(activeTab.url || '').includes(targetPath)) {
          const updated = await updateTab(activeTab.id, { url: targetUrl, active: true });
          portalTabId = activeTab.id;
          await waitForTabLoad(activeTab.id);
          return updated || { id: activeTab.id, url: targetUrl };
        }
        portalTabId = activeTab.id;
        return activeTab;
      }

      const portalTabs = await queryTabs({
        currentWindow: true,
        url: BDRIS_URL_PATTERNS
      });
      const matchingTab = portalTabs.find((tab) => String(tab.url || '').includes(targetPath));
      if (matchingTab) {
        const focused = await updateTab(matchingTab.id, { active: true });
        portalTabId = matchingTab.id;
        return focused || matchingTab;
      }

      const created = await createTab({ url: targetUrl, active: true });
      portalTabId = created.id;
      await waitForTabLoad(created.id);
      return created;
    })();

    portalLaunchPromise = task;
    try {
      return await task;
    } finally {
      if (portalLaunchPromise === task) portalLaunchPromise = null;
    }
  }

  async function sendToPortalTab(message, mode = currentMode, navigateCurrentPortal = false) {
    const tab = await ensurePortalTab(mode, navigateCurrentPortal);
    let lastError = '';
    for (let attempt = 0; attempt < 12; attempt++) {
      const result = await new Promise((resolve) => {
        chrome.tabs.sendMessage(tab.id, message, (response) => {
          const error = chrome.runtime.lastError;
          resolve(error ? { __sendError: error.message } : (response || { success: true }));
        });
      });
      if (!result.__sendError) return result;
      lastError = result.__sendError;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    throw new Error(lastError || 'BDRIS পেজের সঙ্গে সংযোগ করা যায়নি।');
  }

  async function checkBDRISTab() {
    if (portalCheckBusy) return;
    portalCheckBusy = true;
    try {
      const tabs = await queryTabs({ active: true, currentWindow: true });
      const tab = tabs[0];
      const url = tab?.url || '';

      if (isPortalUrl(url)) {
        portalTabId = tab.id;
        if (url.includes('/br/application')) {
          setBannerStatus('active', '🟢 BDRIS নতুন আবেদন পেজ সংযুক্ত');
          if (currentMode !== 'new') switchMode('new');
        } else if (url.includes('/br/correction')) {
          setBannerStatus('active', '🟢 BDRIS সংশোধন পেজ সংযুক্ত');
          if (currentMode !== 'correction') switchMode('correction');
        } else if (!portalLaunchAttempted) {
          portalLaunchAttempted = true;
          setBannerStatus('waiting', 'BDRIS আবেদন পেজ প্রস্তুত করা হচ্ছে...');
          await ensurePortalTab(currentMode);
        } else {
          setBannerStatus('active', '🟢 BDRIS পোর্টাল ট্যাব প্রস্তুত');
        }
        return;
      }

      if (!portalLaunchAttempted) {
        portalLaunchAttempted = true;
        setBannerStatus('waiting', 'BDRIS আবেদন পেজ নিজে থেকেই খোলা হচ্ছে...');
        await ensurePortalTab(currentMode);
        setBannerStatus('active', currentMode === 'correction'
          ? '🟢 BDRIS সংশোধন পেজ প্রস্তুত'
          : '🟢 BDRIS নতুন আবেদন পেজ প্রস্তুত');
      } else {
        const portalTabs = await queryTabs({ currentWindow: true, url: BDRIS_URL_PATTERNS });
        setBannerStatus(portalTabs.length ? 'active' : 'waiting', portalTabs.length
          ? '🟢 BDRIS আবেদন ট্যাব প্রস্তুত — অটোফিল চালাতে বোতাম চাপুন'
          : 'BDRIS আবেদন ট্যাব খোলা হচ্ছে...');
      }
    } catch (error) {
      setBannerStatus('waiting', `BDRIS পেজ খোলা যায়নি: ${error.message}`);
    } finally {
      portalCheckBusy = false;
    }
  }

  function setBannerStatus(type, msg) {
    portalStatusBanner.className = `status-banner status-${type}`;
    portalStatusText.textContent = msg;
  }

  checkBDRISTab();
  // Keep the connection status current while the side panel remains open.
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

  modeNewBtn.addEventListener('click', () => {
    switchMode('new');
    ensurePortalTab('new', true).catch((error) => setBannerStatus('waiting', error.message));
  });
  modeCorrectionBtn.addEventListener('click', () => {
    switchMode('correction');
    ensurePortalTab('correction', true).catch((error) => setBannerStatus('waiting', error.message));
  });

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
      try {
        await processFiles(Array.from(e.dataTransfer.files));
      } catch (error) {
        console.error('[BDRIS AI Co-Pilot] Document processing failed:', error);
        alert(`ছবি প্রস্তুত করা যায়নি: ${error.message}`);
      }
    }
  });

  fileInput.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      try {
        await processFiles(Array.from(e.target.files));
      } catch (error) {
        console.error('[BDRIS AI Co-Pilot] Document processing failed:', error);
        alert(`ছবি প্রস্তুত করা যায়নি: ${error.message}`);
      } finally {
        fileInput.value = ''; // Reset for re-selection
      }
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
    filePreviewList.replaceChildren();
    fileCountBadge.textContent = `${uploadedFiles.length}টি ফাইল`;

    if (uploadedFiles.length === 0) {
      extractAiBtn.disabled = true;
      if (attachFilesBtn) attachFilesBtn.style.display = 'none';
      return;
    }

    extractAiBtn.disabled = false;
    if (attachFilesBtn) attachFilesBtn.style.display = 'flex';

    uploadedFiles.forEach((item, idx) => {
      const div = document.createElement('div');
      div.className = 'file-item';

      const thumb = document.createElement('img');
      thumb.className = 'file-thumb';
      thumb.alt = 'Document preview';
      thumb.src = item.dataUrl;

      const info = document.createElement('div');
      info.className = 'file-info';
      const name = document.createElement('div');
      name.className = 'file-name';
      name.title = item.name;
      name.textContent = item.name;
      const badge = document.createElement('span');
      badge.className = 'file-compress-badge';
      badge.textContent = `${Math.round(item.originalSizeBytes / 1024)} KB ➔ ${Math.round(item.sizeBytes / 1024)} KB`;
      info.append(name, badge);

      const actions = document.createElement('div');
      actions.className = 'file-actions';
      const downloadBtn = document.createElement('button');
      downloadBtn.type = 'button';
      downloadBtn.className = 'btn-file-download';
      downloadBtn.title = 'কমপ্রেসড ফাইল ডাউনলোড';
      downloadBtn.textContent = '⬇️';
      downloadBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        downloadBlob(item.blob, `bdris_${idx + 1}_${item.name.replace(/\.[^/.]+$/, '')}.jpg`);
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-file-remove';
      removeBtn.title = 'মুছে ফেলুন';
      removeBtn.textContent = '✖';
      removeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        uploadedFiles.splice(idx, 1);
        renderFilePreviews();
      });

      actions.append(downloadBtn, removeBtn);
      div.append(thumb, info, actions);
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
    recordDiagnosticEvent('extraction_started', { mode: currentMode, fileCount: uploadedFiles.length });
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
        mimeType: f.blob?.type || f.file?.type || f.dataUrl?.match(/^data:([^;]+);base64,/i)?.[1] || 'image/jpeg',
        label: f.name
      }));

      const result = await client.extractDocuments(
        imagesPayload,
        currentMode,
        settings.locationPreset,
        (statusMsg) => {
          if (aiStatusText) aiStatusText.textContent = statusMsg;
        },
        memoryEngine.buildPromptContext(currentMode)
      );
      extractedData = result;
      populateFormWithData(result);
      recordDiagnosticEvent('extraction_completed', {
        requestedModel: settings.model || 'default',
        actualModel: client.modelName,
        usedFallback: (result.extractionDiagnostics?.modelRequests || []).some((item) => item.usedFallback) || Boolean(settings.model && settings.model !== client.modelName),
        personNidFound: Boolean(result.person?.nid || result.applicant?.nid),
        personNidLength: String(result.person?.nid || result.applicant?.nid || '').length,
        personNidReviewFieldPopulated: Boolean(personNid.value),
        personNidConflict: Boolean(result.extractionDiagnostics?.personNidConflict || result.extractionDiagnostics?.applicantNidConflict),
        personNidStatus: result.extractionDiagnostics?.personNidStatus || result.extractionDiagnostics?.applicantNidStatus || 'unknown',
        birthOrderAcceptedWithEvidence: Boolean(result.person?.birthOrder && result.person?.birthOrderEvidence),
        villageNameRepeatedBeforeNormalization: Boolean(
          normalizeRepeatedAreaName(result.birthPlaceAddress?.villageBn || '') !== String(result.birthPlaceAddress?.villageBn || '') ||
          normalizeRepeatedAreaName(result.birthPlaceAddress?.villageEn || '') !== String(result.birthPlaceAddress?.villageEn || '')
        ),
        personEnglishFound: Boolean(result.person?.nameEn),
        fatherEnglishFound: Boolean(result.father?.nameEn),
        motherEnglishFound: Boolean(result.mother?.nameEn),
        correctionNameRecoveryAttempted: Boolean(result.extractionDiagnostics?.correctionNameRecoveryAttempted),
        correctionNameRecoveryFailed: Boolean(result.extractionDiagnostics?.correctionNameRecoveryFailed),
        fallbackReason: (result.extractionDiagnostics?.modelRequests || []).find((item) => item.usedFallback)?.fallbackReason || '',
        modelRequests: result.extractionDiagnostics?.modelRequests || [],
        criticalPassFailed: Boolean(result.extractionDiagnostics?.criticalPassFailed)
      });

      // Show data section & hide guide
      dataSection.style.display = 'block';
      emptyGuide.style.display = 'none';

      // Scroll to data section
      dataSection.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('AI Extraction Error:', err);
      recordDiagnosticEvent('extraction_failed', { error: sanitizeDiagnosticText(err.message) });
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

  // Normalize Bengali numerals and remove visual separators from an extracted applicant NID.
  function normalizeApplicantNid(value) {
    return String(value || '')
      .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      .replace(/[^0-9]/g, '');
  }

  function normalizeRepeatedAreaName(value) {
    let text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const canonical = (part) => part.toLocaleLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
    const seenParts = [];
    for (const part of text.split(/[,;|]+/).map((item) => item.trim()).filter(Boolean)) {
      if (!seenParts.length || canonical(seenParts[seenParts.length - 1]) !== canonical(part)) seenParts.push(part);
    }
    text = seenParts.join(', ');
    let tokens = text.split(/\s+/);
    while (tokens.length > 1 && tokens.length % 2 === 0) {
      const half = tokens.length / 2;
      const first = tokens.slice(0, half).map(canonical).join('|');
      const second = tokens.slice(half).map(canonical).join('|');
      if (first !== second) break;
      tokens = tokens.slice(0, half);
    }
    return tokens.join(' ');
  }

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
      personNid.value = normalizeApplicantNid(
        d.person.nid || d.person.nidNumber || d.person.nidNo ||
        d.applicant?.nid || d.applicant?.nidNumber || d.applicant?.nidNo || ''
      );
      const personNidHint = document.getElementById('personNidHint');
      if (personNidHint) {
        personNidHint.textContent = personNid.value
          ? 'NID পাওয়া গেছে—অটোফিল করলে নিবন্ধনাধীন ব্যক্তির NID ঘরে বসবে।'
          : 'NID পড়া যায়নি। Feedback-এ এক ট্যাপে জানাতে পারবেন।';
      }
      if (d.person.gender) {
        const g = d.person.gender.toUpperCase();
        if (g.includes('FEMALE') || g.includes('নারী') || g.includes('মহিলা')) {
          personGender.value = 'FEMALE';
        } else if (g.includes('THIRD') || g.includes('হিজড়া')) {
          personGender.value = 'THIRD_GENDER';
        } else if (g === 'MALE' || g.includes('পুরুষ')) {
          personGender.value = 'MALE';
        }
      }
      // Always reset this select; never retain a previously chosen/default "2".
      personBirthOrder.value = d.person.birthOrder && d.person.birthOrderEvidence
        ? String(d.person.birthOrder)
        : '';
    }

    // Father
    if (d.father) {
      fatherNameBn.value = d.father.nameBn || '';
      fatherNameEn.value = String(d.father.nameEn || d.father.nameEnglish || d.father.englishName || '').replace(/\./g, ' ').trim().toUpperCase();
      fatherBrn.value = d.father.brn || '';
    }

    // Mother
    if (d.mother) {
      motherNameBn.value = d.mother.nameBn || '';
      motherNameEn.value = String(d.mother.nameEn || d.mother.nameEnglish || d.mother.englishName || '').replace(/\./g, ' ').trim().toUpperCase();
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
      addrVillageBn.value = normalizeRepeatedAreaName(addr.villageBn || '');
      addrVillageEn.value = normalizeRepeatedAreaName(addr.villageEn || '');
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

    // Never substitute a parent's name for the registrant's name.
    // The person fields must come from the registrant's own source document.
    if (personFirstNameBn.value || personLastNameBn.value || personFirstNameEn.value || personLastNameEn.value) {
      if (roleApplicantBtn && roleChildBtn && applicantRelation.value === 'SELF') {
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

      const splitName = (value) => String(value || '').trim().split(/\s+/).filter(Boolean);
      const candidates = [];
      const addNameCandidates = (prefix, nameBn, nameEn, labels) => {
        const bn = splitName(nameBn);
        const en = splitName(nameEn);
        if (bn.length) candidates.push({ fieldKey: `${prefix}FirstNameBn`, fieldLabel: labels.bnFirst, newValue: bn[0], reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' });
        if (bn.length > 1) candidates.push({ fieldKey: `${prefix}LastNameBn`, fieldLabel: labels.bnLast, newValue: bn.slice(1).join(' '), reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' });
        if (en.length) candidates.push({ fieldKey: `${prefix}FirstNameEn`, fieldLabel: labels.enFirst, newValue: en[0], reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' });
        if (en.length > 1) candidates.push({ fieldKey: `${prefix}LastNameEn`, fieldLabel: labels.enLast, newValue: en.slice(1).join(' '), reason: 'ভুল লিপিবদ্ধ করা হইয়াছিল' });
      };

      addNameCandidates('person',
        d.person?.nameBn || '',
        d.person?.nameEn || '',
        { bnFirst: 'নামের প্রথম অংশ বাংলায়', bnLast: 'নামের শেষ অংশ বাংলায়', enFirst: 'First Name in English', enLast: 'Last Name in English' });
      addNameCandidates('father',
        d.father?.nameBn || '',
        d.father?.nameEn || '',
        { bnFirst: 'পিতার প্রথম অংশ বাংলায়', bnLast: 'পিতার শেষ অংশ বাংলায়', enFirst: 'Father First Name in English', enLast: 'Father Last Name in English' });
      addNameCandidates('mother',
        d.mother?.nameBn || '',
        d.mother?.nameEn || '',
        { bnFirst: 'মাতার প্রথম অংশ বাংলায়', bnLast: 'মাতার শেষ অংশ বাংলায়', enFirst: 'Mother First Name in English', enLast: 'Mother Last Name in English' });

      const mergedCorrections = new Map();
      if (Array.isArray(d.corrections)) {
        d.corrections.forEach((item) => {
          if (item?.fieldKey) mergedCorrections.set(item.fieldKey, item);
        });
      }
      candidates.forEach((item) => {
        if (item.newValue && !mergedCorrections.has(item.fieldKey)) {
          mergedCorrections.set(item.fieldKey, item);
        }
      });
      renderCorrectionItems(Array.from(mergedCorrections.values()));
    }

    saveRecentProfile(d);
    updateValidationBanner();
  }

  function renderCorrectionItems(corrections) {
    correctionList.replaceChildren();
    corrections.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'correction-item';

      const field = document.createElement('span');
      field.className = 'corr-field';
      field.textContent = `${c.fieldLabel || c.fieldKey || 'তথ্য'}:`;

      const value = document.createElement('span');
      value.className = 'corr-val';
      value.textContent = String(c.newValue || '');

      const reason = document.createElement('span');
      reason.className = 'badge-tag';
      reason.textContent = String(c.reason || 'ভুল লিপিবদ্ধ করা হইয়াছিল');

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn-file-remove';
      remove.title = 'মুছুন';
      remove.style.marginLeft = 'auto';
      remove.textContent = '✖';
      remove.addEventListener('click', () => {
        if (extractedData && Array.isArray(extractedData.corrections)) {
          extractedData.corrections.splice(idx, 1);
          renderCorrectionItems(extractedData.corrections);
        }
      });

      item.append(field, value, reason, remove);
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
        nid: personNid.value.trim(),
        gender: personGender.value,
        birthOrder: personBirthOrder.value
      },
      father: {
        nameBn: fatherNameBn.value.trim(),
        nameEn: fatherNameEn.value.trim().toUpperCase(),
        brn: fatherBrn.value.trim()
      },
      mother: {
        nameBn: motherNameBn.value.trim(),
        nameEn: motherNameEn.value.trim().toUpperCase(),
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
        villageBn: normalizeRepeatedAreaName(addrVillageBn.value),
        villageEn: normalizeRepeatedAreaName(addrVillageEn.value),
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
    const person = extractedData?.person || {};
    const nameBn = String(person.nameBn || '').trim();
    const nameEn = String(person.nameEn || '').trim();

    if (!nameBn && !nameEn) {
      showToast('⚠️ NID থেকে ব্যক্তির নিজের নাম পাওয়া যায়নি। পিতার নাম ব্যবহার করা হবে না।', '#b45309', 4500);
      return;
    }

    if (nameBn) {
      const partsBn = nameBn.split(/\s+/);
      personFirstNameBn.value = partsBn[0] || '';
      personLastNameBn.value = partsBn.slice(1).join(' ');
    }
    if (nameEn) {
      const partsEn = nameEn.split(/\s+/);
      personFirstNameEn.value = partsEn[0] || '';
      personLastNameEn.value = partsEn.slice(1).join(' ').toUpperCase();
    }
    if (person.dob) personDob.value = person.dob;
    if (person.gender) {
      const gender = String(person.gender).toUpperCase();
      if (gender.includes('FEMALE') || gender.includes('নারী')) personGender.value = 'FEMALE';
      else if (gender === 'MALE' || gender.includes('পুরুষ')) personGender.value = 'MALE';
      else if (gender.includes('THIRD') || gender.includes('হিজড়া')) personGender.value = 'THIRD_GENDER';
    }

    applicantRelation.value = 'SELF';
    if (roleApplicantBtn && roleChildBtn) {
      roleApplicantBtn.classList.add('active');
      roleChildBtn.classList.remove('active');
    }
    showToast('✓ NID-তে থাকা নিবন্ধনাধীন ব্যক্তির নিজের নাম বসানো হয়েছে');
    updateValidationBanner();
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

  // 10. Autofill Messaging and Pre-flight Validation
  function normalizeDigits(value) {
    return String(value || '')
      .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
      .replace(/[^0-9]/g, '');
  }

  function getValidationWarnings(payload) {
    const warnings = [];
    const hasBengali = (value) => /[\u0980-\u09FF]/.test(String(value || ''));

    if (payload.mode === 'correction' && payload.search?.brn17) {
      const brn = normalizeDigits(payload.search.brn17);
      if (brn && brn.length !== 17) warnings.push(`সংশোধনের BRN ১৭ ডিজিটের নয় (${brn.length} ডিজিট)`);
    }

    const checkNid = (value, label) => {
      const digits = normalizeDigits(value);
      if (digits && ![10, 13, 17].includes(digits.length)) {
        warnings.push(`${label} NID (${digits.length} ডিজিট) — ১০/১৩/১৭ ডিজিট হওয়া উচিত`);
      }
    };
    const checkBrn = (value, label) => {
      const digits = normalizeDigits(value);
      if (digits && digits.length !== 17) warnings.push(`${label} BRN (${digits.length} ডিজিট) — ১৭ ডিজিট হওয়া উচিত`);
    };

    checkNid(payload.person?.nid, 'নিবন্ধনাধীন ব্যক্তির');
    checkBrn(payload.father?.brn, 'পিতার');
    checkBrn(payload.mother?.brn, 'মাতার');

    const phone = normalizeDigits(payload.applicant?.phone);
    if (phone && !/^01\d{9}$/.test(phone)) {
      warnings.push(`মোবাইল নম্বর (${phone}) ১১ ডিজিটের 01... ফরম্যাটে নয়`);
    }

    if (hasBengali(payload.person?.firstNameEn) || hasBengali(payload.person?.lastNameEn)) {
      warnings.push('ব্যক্তির ইংরেজি নামে বাংলা অক্ষর রয়েছে');
    }
    if (hasBengali(payload.address?.postOfcEn) || hasBengali(payload.address?.villageEn)) {
      warnings.push('ঠিকানার ইংরেজি ঘরে বাংলা অক্ষর রয়েছে');
    }
    return warnings;
  }

  async function sendAutofillCommand(section) {
    const payload = collectCurrentFormData();
    const warnings = getValidationWarnings(payload);
    if (warnings.length > 0) showToast(`⚠️ ${warnings[0]}`, '#b45309', 4200);

    const filesToAttach = (section === 'all' || section === 'contact')
      ? uploadedFiles.map((file) => ({ name: file.name, dataUrl: file.dataUrl }))
      : [];

    try {
      const response = await sendToPortalTab({
        action: 'AUTOFILL_BDRIS',
        section,
        payload: { ...payload, files: filesToAttach }
      }, currentMode);
      if (response?.success) {
        recordDiagnosticEvent('autofill_completed', { section });
        showToast(`✓ ${response.message || 'অটোফিল সফল হয়েছে!'}`);
      } else {
        recordDiagnosticEvent('autofill_failed', { section, error: sanitizeDiagnosticText(response?.error) });
        alert(`অটোফিল ব্যর্থ হয়েছে: ${response?.error || 'অজানা ত্রুটি'}`);
      }
    } catch (error) {
      recordDiagnosticEvent('autofill_connection_failed', { section, error: sanitizeDiagnosticText(error.message) });
      alert(`অটোফিল সংযোগ ত্রুটি: ${error.message}`);
    }
  }

  async function startGuidedAutofill() {
    if (currentMode !== 'new') {
      showToast('Guided Autofill বর্তমানে নতুন নিবন্ধনের জন্য।', '#b45309', 4000);
      return;
    }

    const payload = collectCurrentFormData();
    const warnings = getValidationWarnings(payload);
    if (warnings.length > 0) showToast(`⚠️ ${warnings[0]}`, '#b45309', 4200);

    try {
      const response = await sendToPortalTab({
        action: 'START_GUIDED_AUTOFILL_BDRIS',
        payload
      }, 'new');
      if (response?.success) {
        if (guidedAutofillStatus) {
          guidedAutofillStatus.textContent = response.message;
          guidedAutofillStatus.style.display = 'block';
        }
        showToast('✓ Guided Autofill চালু হয়েছে');
      } else {
        alert(response?.error || 'Guided Autofill চালু করা যায়নি।');
      }
    } catch (error) {
      alert(`Guided Autofill চালু করা যায়নি: ${error.message}`);
    }
  }

  async function stopGuidedAutofill() {
    try {
      const response = await sendToPortalTab({ action: 'STOP_GUIDED_AUTOFILL_BDRIS' }, currentMode);
      if (guidedAutofillStatus) {
        guidedAutofillStatus.textContent = response?.message || 'Guided Autofill বন্ধ করা হয়েছে।';
        guidedAutofillStatus.style.display = 'block';
      }
    } catch (error) {
      if (guidedAutofillStatus) {
        guidedAutofillStatus.textContent = `Guided Autofill বন্ধ করা যায়নি: ${error.message}`;
        guidedAutofillStatus.style.display = 'block';
      }
    }
  }

  const guidedAutofillBtn = document.getElementById('guidedAutofillBtn');
  const stopGuidedAutofillBtn = document.getElementById('stopGuidedAutofillBtn');
  const guidedAutofillStatus = document.getElementById('guidedAutofillStatus');

  // Store only non-sensitive event summaries; never store applicant fields or document data.
  function sanitizeDiagnosticText(value) {
    return String(value || '')
      .replace(/AIza[A-Za-z0-9_-]{20,}/g, '[REDACTED API KEY]')
      .replace(/(?:[0-9০-৯][\s-]*){7,17}/g, '[REDACTED NUMBER]')
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED EMAIL]')
      .replace(/\s+/g, ' ')
      .slice(0, 180);
  }

  function recordDiagnosticEvent(type, details = {}) {
    const event = {
      at: new Date().toISOString(),
      type,
      ...details
    };
    chrome.storage.local.get(['bdrisDiagnosticEvents'], (result) => {
      const events = Array.isArray(result.bdrisDiagnosticEvents) ? result.bdrisDiagnosticEvents : [];
      events.push(event);
      chrome.storage.local.set({ bdrisDiagnosticEvents: events.slice(-15) });
    });
  }

  const feedbackOptions = document.getElementById('feedbackOptions');
  const feedbackNote = document.getElementById('feedbackNote');
  const downloadFeedbackBtn = document.getElementById('downloadFeedbackBtn');
  const feedbackStatus = document.getElementById('feedbackStatus');

  if (feedbackOptions) {
    feedbackOptions.querySelectorAll('[data-feedback]').forEach((button) => {
      button.addEventListener('click', () => {
        const selected = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', selected ? 'false' : 'true');
      });
    });
  }

  if (downloadFeedbackBtn) {
    downloadFeedbackBtn.addEventListener('click', () => {
      const selectedIssues = feedbackOptions
        ? Array.from(feedbackOptions.querySelectorAll('[data-feedback][aria-pressed="true"]'))
          .map((button) => button.dataset.feedback)
        : [];
      // Feedback is stored only after the operator explicitly chooses Remember.
      const note = sanitizeDiagnosticText(feedbackNote?.value || '');
      if (!selectedIssues.length && !note) {
        if (feedbackStatus) feedbackStatus.textContent = 'উপরের একটি বা একাধিক অপশনে ট্যাপ করুন। কিছু লিখতে হবে না।';
        return;
      }

      downloadFeedbackBtn.disabled = true;
      chrome.storage.local.get(['bdrisDiagnosticEvents'], (result) => {
        const manifest = chrome.runtime.getManifest();
        const report = {
          reportType: 'BDRIS AI Co-Pilot feedback',
          schemaVersion: 1,
          createdAt: new Date().toISOString(),
          extensionVersion: manifest.version,
          feedback: {
            selectedIssues,
            optionalNote: note
          },
          context: {
            mode: currentMode,
            model: settings.model || 'default',
            uploadedDocumentCount: uploadedFiles.length,
            portalTabDetected: Boolean(portalStatusBanner?.classList.contains('status-active')),
            browser: navigator.userAgent
          },
          recentEvents: (Array.isArray(result.bdrisDiagnosticEvents) ? result.bdrisDiagnosticEvents : []).slice(-15),
          privacy: {
            includesDocumentImages: false,
            includesDocumentFilenames: false,
            includesApplicantFormValues: false,
            includesNidOrPhoneNumbers: false,
            includesApiKey: false,
            transmission: 'local download only; not sent automatically'
          }
        };
        const date = new Date().toISOString().slice(0, 10);
        downloadBlob(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
          `BDRIS-feedback-${date}.json`);
        downloadFeedbackBtn.disabled = false;
        if (feedbackStatus) feedbackStatus.textContent = 'Report তৈরি হয়েছে। এই JSON ফাইলটি ChatGPT চ্যাটে attach করুন—আবার লিখে ব্যাখ্যা করার দরকার নেই।';
      });
    });
  }

  if (guidedAutofillBtn) guidedAutofillBtn.addEventListener('click', startGuidedAutofill);
  if (stopGuidedAutofillBtn) stopGuidedAutofillBtn.addEventListener('click', stopGuidedAutofill);

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.action === 'GUIDED_AUTOFILL_STATUS' && guidedAutofillStatus) {
      guidedAutofillStatus.textContent = message.message || '';
      guidedAutofillStatus.style.display = 'block';
      recordDiagnosticEvent('guided_autofill_status', { status: sanitizeDiagnosticText(message.message) });
    }
  });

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
    attachFilesBtn.addEventListener('click', async () => {
      if (!uploadedFiles.length) {
        showToast('⚠️ আগে ডকুমেন্ট ছবি আপলোড করুন।', '#b45309');
        return;
      }
      try {
        const response = await sendToPortalTab({
          action: 'ATTACH_FILES_BDRIS',
          files: uploadedFiles.map((file) => ({ name: file.name, dataUrl: file.dataUrl }))
        }, currentMode);
        if (response?.success) showToast(`✓ ${response.message}`);
        else alert(response?.error || 'ফাইল সংযুক্ত করা যায়নি।');
      } catch (error) {
        alert(`সংযুক্তি ত্রুটি: ${error.message}`);
      }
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
    const personNidDigits = digitsOnly(payload.person?.nid);
    if (personNidDigits && ![10, 13, 17].includes(personNidDigits.length)) warnings.push(`নিবন্ধনাধীন ব্যক্তির NID ${personNidDigits.length} ডিজিটের (১০/১৩/১৭ হওয়া উচিত)`);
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
    if (!settings.rememberRecentProfiles) return;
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
      const title = recentProfilesBar.querySelector('.recent-title');
      if (title) title.textContent = settings.rememberRecentProfiles
        ? '🕒 সাম্প্রতিক তথ্য (১ ক্লিকে লোড করুন):'
        : '🔒 আগের স্থানীয় ইতিহাস সংরক্ষিত আছে';
      recentProfilesList.replaceChildren();
      if (!settings.rememberRecentProfiles) {
        recentProfilesList.textContent = 'নতুন আবেদন আর সংরক্ষণ করা হবে না। পুরোনো তথ্য মুছতে “মুছুন” চাপুন।';
        return;
      }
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
