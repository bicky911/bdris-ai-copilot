/**
 * Pure BDRIS form defaults and label matchers.
 * Kept separate so date/relationship/declaration rules can be unit-tested.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BDRISFormDefaults = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function isAdultDateOfBirth(value, referenceDate = new Date()) {
    const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const birthDate = new Date(year, month - 1, day);
    if (birthDate.getFullYear() !== year || birthDate.getMonth() !== month - 1 || birthDate.getDate() !== day) {
      return false;
    }

    const today = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
    if (Number.isNaN(today.getTime())) return false;

    let age = today.getFullYear() - year;
    const birthdayNotReached =
      today.getMonth() < month - 1 ||
      (today.getMonth() === month - 1 && today.getDate() < day);
    if (birthdayNotReached) age -= 1;
    return age >= 18;
  }

  function resolveApplicantRelation(data, referenceDate = new Date()) {
    const supplied = String(data?.applicant?.relation || '').trim();
    if (supplied) return supplied;
    return isAdultDateOfBirth(data?.person?.dob, referenceDate) ? 'নিজ' : '';
  }

  function isDeclarationText(value) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    return text.includes('আমি সজ্ঞানে ঘোষণা করিতেছি') ||
      (text.includes('যাবতীয় তথ্য সঠিক') && text.includes('অন্য কোথাও জন্ম নিবন্ধিত'));
  }

  return { isAdultDateOfBirth, resolveApplicantRelation, isDeclarationText };
});
