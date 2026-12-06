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
    assert.equal(result.applicant.nid, '1234567890');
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


test('new-registration prompt treats parent and applicant data as optional', () => {
  const client = new GeminiClient('test-key');
  const prompt = client.buildPrompt('new', null);
  assert.match(prompt, /Father\/mother NID numbers are not required/i);
  assert.match(prompt, /APPLICANT NID — HIGH PRIORITY EXTRACTION/i);
  assert.match(prompt, /Copy every digit carefully, preserving leading zeroes/i);
  assert.match(prompt, /applicant\.nid/i);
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
