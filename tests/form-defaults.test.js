const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isAdultDateOfBirth,
  resolveApplicantRelation,
  isDeclarationText
} = require('../content/form-defaults.js');

const referenceDate = new Date(2026, 11, 6);

test('adult self-applications default relationship to নিজ when no relationship was supplied', () => {
  assert.equal(resolveApplicantRelation({ person: { dob: '1990-04-15' }, applicant: {} }, referenceDate), 'নিজ');
});

test('an explicit relationship is preserved instead of being replaced by নিজ', () => {
  assert.equal(
    resolveApplicantRelation({ person: { dob: '1990-04-15' }, applicant: { relation: 'পিতা' } }, referenceDate),
    'পিতা'
  );
});

test('a minor registrant is not incorrectly assigned the self relationship', () => {
  assert.equal(resolveApplicantRelation({ person: { dob: '2015-04-15' }, applicant: {} }, referenceDate), '');
});

test('18th birthday is adult on the birthday, but not one day earlier', () => {
  assert.equal(isAdultDateOfBirth('2008-12-06', referenceDate), true);
  assert.equal(isAdultDateOfBirth('2008-12-07', referenceDate), false);
});

test('invalid or unsupported birth dates never trigger the self default', () => {
  assert.equal(isAdultDateOfBirth('2008-02-30', referenceDate), false);
  assert.equal(isAdultDateOfBirth('06/12/2000', referenceDate), false);
});

test('declaration matcher recognizes the actual BDRIS self-attestation and not generic text', () => {
  assert.equal(isDeclarationText('আমি সজ্ঞানে ঘোষণা করিতেছি যে, উপরে বর্ণিত যাবতীয় তথ্য সঠিক এবং আমার/আবেদনাধীন ব্যক্তির অন্য কোথাও জন্ম নিবন্ধিত হয় নাই।'), true);
  assert.equal(isDeclarationText('আমি সজ্ঞানে ঘোষণা করিতেছি যে সকল তথ্য সঠিক।'), true);
  assert.equal(isDeclarationText('আমি এই ফর্ম পূরণ করছি'), false);
});
