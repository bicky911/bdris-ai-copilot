// BDRIS AI Co-Pilot - Options Logic

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const toggleApiKeyBtn = document.getElementById('toggleApiKey');
  const modelSelect = document.getElementById('modelSelect');

  const presetDivision = document.getElementById('presetDivision');
  const presetDistrict = document.getElementById('presetDistrict');
  const presetUpazila = document.getElementById('presetUpazila');
  const presetUnion = document.getElementById('presetUnion');
  const presetWard = document.getElementById('presetWard');
  const presetPostalCode = document.getElementById('presetPostalCode');
  const presetPostOfficeBn = document.getElementById('presetPostOfficeBn');
  const presetPostOfficeEn = document.getElementById('presetPostOfficeEn');
  const presetVillageBn = document.getElementById('presetVillageBn');
  const presetVillageEn = document.getElementById('presetVillageEn');

  const autoCompressImages = document.getElementById('autoCompressImages');
  const uppercaseEnglishNames = document.getElementById('uppercaseEnglishNames');

  const saveBtn = document.getElementById('saveBtn');
  const saveStatus = document.getElementById('saveStatus');

  // Toggle API Key visibility
  toggleApiKeyBtn.addEventListener('click', () => {
    if (apiKeyInput.type === 'password') {
      apiKeyInput.type = 'text';
      toggleApiKeyBtn.textContent = 'লুকান (Hide)';
    } else {
      apiKeyInput.type = 'password';
      toggleApiKeyBtn.textContent = 'দেখুন (Show)';
    }
  });

  // Load saved options
  chrome.storage.local.get([
    'geminiApiKey',
    'geminiModel',
    'locationPreset',
    'autoCompressImages',
    'uppercaseEnglishNames',
    'rememberRecentProfiles'
  ], (res) => {
    if (res.geminiApiKey) apiKeyInput.value = res.geminiApiKey;

    modelSelect.value = res.geminiModel === 'gemini-3.5-flash-lite'
      ? 'gemini-3.5-flash-lite'
      : 'gemini-3.8-flash';
    const rememberRecentProfiles = document.getElementById('rememberRecentProfiles');
    if (rememberRecentProfiles) rememberRecentProfiles.checked = res.rememberRecentProfiles === true;

    if (res.locationPreset) {
      const p = res.locationPreset;
      if (p.division) presetDivision.value = p.division;
      if (p.district) presetDistrict.value = p.district;
      if (p.upazila) presetUpazila.value = p.upazila;
      if (p.union) presetUnion.value = p.union;
      if (p.ward) presetWard.value = p.ward;
      if (p.postalCode) presetPostalCode.value = p.postalCode;
      if (p.postOfficeBn) presetPostOfficeBn.value = p.postOfficeBn;
      if (p.postOfficeEn) presetPostOfficeEn.value = p.postOfficeEn;
      if (p.villageBn) presetVillageBn.value = p.villageBn;
      if (p.villageEn) presetVillageEn.value = p.villageEn;
    }

    if (res.autoCompressImages !== undefined) {
      autoCompressImages.checked = res.autoCompressImages;
    }
    if (res.uppercaseEnglishNames !== undefined) {
      uppercaseEnglishNames.checked = res.uppercaseEnglishNames;
    }
  });

  // Save options
  saveBtn.addEventListener('click', () => {
    const geminiApiKey = apiKeyInput.value.trim();
    const geminiModel = modelSelect.value;

    const locationPreset = {
      division: presetDivision.value.trim(),
      district: presetDistrict.value.trim(),
      upazila: presetUpazila.value.trim(),
      union: presetUnion.value.trim(),
      ward: presetWard.value.trim(),
      postalCode: presetPostalCode.value.trim(),
      postOfficeBn: presetPostOfficeBn.value.trim(),
      postOfficeEn: presetPostOfficeEn.value.trim(),
      villageBn: presetVillageBn.value.trim(),
      villageEn: presetVillageEn.value.trim()
    };

    chrome.storage.local.set({
      geminiApiKey,
      geminiModel,
      locationPreset,
      autoCompressImages: autoCompressImages.checked,
      uppercaseEnglishNames: uppercaseEnglishNames.checked,
      rememberRecentProfiles: document.getElementById('rememberRecentProfiles')?.checked === true
    }, () => {
      saveStatus.textContent = '✓ সেটিংস সফলভাবে সংরক্ষিত হয়েছে!';
      saveStatus.style.color = '#006A4E';
      setTimeout(() => {
        saveStatus.textContent = '';
      }, 3500);
    });
  });
});
