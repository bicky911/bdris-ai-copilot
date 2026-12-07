const test = require('node:test');
const assert = require('node:assert/strict');
const BDRISMemoryEngine = require('../sidepanel/memory-engine.js');

function createStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    get(key, callback) {
      callback({ [key]: data[key] });
    },
    set(values, callback) {
      Object.assign(data, values);
      if (callback) callback();
    }
  };
}

test('seeds confirmed workflow intentions as verified local memories', async () => {
  const storage = createStorage();
  const memory = new BDRISMemoryEngine(storage);
  const state = await memory.load();

  assert.ok(state.rules.some((rule) => rule.id === 'person-nid-target' && rule.status === 'verified'));
  assert.ok(state.rules.some((rule) => rule.id === 'dedupe-village-name' && rule.status === 'verified'));
  assert.ok(state.rules.some((rule) => rule.id === 'parent-nationality-bangladesh' && rule.status === 'verified'));
  assert.ok(state.rules.some((rule) => rule.id === 'birth-order-second-child' && rule.status === 'verified'));
  assert.equal(storage.data.bdrisMemoryV1.rules.length, state.rules.length);
});

test('prompt context includes relevant verified rules but never issue text as an instruction', async () => {
  const memory = new BDRISMemoryEngine(createStorage());
  await memory.load();
  await memory.recordIssue('Village or para name duplicated');

  const context = memory.buildPromptContext('new');
  assert.match(context, /Person to be Registered/);
  assert.match(context, /one occurrence/);
  assert.match(context, /Observed issue patterns are warnings only/);
  assert.match(context, /Village or para name duplicated/);
  assert.doesNotMatch(context, /applicant NID number is/);
});

test('records only short issue categories and keeps a bounded history', async () => {
  const memory = new BDRISMemoryEngine(createStorage());
  await memory.load();

  for (let index = 0; index < 14; index += 1) {
    await memory.recordIssue('Issue ' + index);
  }

  const state = await memory.load();
  assert.equal(state.issues.length, 10);
  assert.equal(state.issues.at(-1).category, 'Issue 13');
  assert.ok(state.issues.every((issue) => !('applicantData' in issue)));
});

test('removes a memory by id without changing unrelated rules', async () => {
  const memory = new BDRISMemoryEngine(createStorage());
  await memory.load();

  await memory.remove('dedupe-village-name');
  const state = await memory.load();

  assert.ok(!state.rules.some((rule) => rule.id === 'dedupe-village-name'));
  assert.ok(state.rules.some((rule) => rule.id === 'person-nid-target'));
});

test('does not persist applicant-like personal values as reusable memory', async () => {
  const memory = new BDRISMemoryEngine(createStorage());
  await memory.load();

  const result = await memory.recordIssue('NID 1234567890 for applicant');
  const state = await memory.load();

  assert.equal(result.category, 'NID [REDACTED] for applicant');
  assert.doesNotMatch(JSON.stringify(state), /1234567890/);
});


test('redacts long ASCII and Bengali numeric identifiers completely', async () => {
  const memory = new BDRISMemoryEngine(createStorage());
  await memory.load();

  await memory.recordIssue('BRN 123456789012345678 and ১২৩৪৫৬৭৮৯০১২৩৪৫৬৭৮');
  const state = await memory.load();
  const saved = state.issues.at(-1).category;

  assert.doesNotMatch(saved, /[0-9]{7,}|[০-৯]{7,}/);
  assert.equal(saved, 'BRN [REDACTED] and [REDACTED]');
});


test('upgrades existing version 1 memory with the second-child preference', async () => {
  const storage = createStorage({
    bdrisMemoryV1: {
      version: 1,
      rules: [{ id: 'person-nid-target', title: 'Existing rule', instruction: 'Keep existing', scope: 'new', status: 'verified' }],
      issues: []
    }
  });
  const memory = new BDRISMemoryEngine(storage);
  const state = await memory.load();

  assert.ok(state.rules.some((rule) => rule.id === 'person-nid-target'));
  assert.ok(state.rules.some((rule) => rule.id === 'birth-order-second-child'));
  assert.equal(storage.data.bdrisMemoryV1.version, 2);
});

test('does not restore a removed second-child rule after version 2 is saved', async () => {
  const storage = createStorage({
    bdrisMemoryV1: {
      version: 2,
      rules: [{ id: 'person-nid-target', title: 'Existing rule', instruction: 'Keep existing', scope: 'new', status: 'verified' }],
      issues: []
    }
  });
  const memory = new BDRISMemoryEngine(storage);
  const state = await memory.load();

  assert.ok(!state.rules.some((rule) => rule.id === 'birth-order-second-child'));
});
