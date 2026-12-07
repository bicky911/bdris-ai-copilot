# BDRIS Memory Engine Implementation Plan

> **For agentic workers:** Use the native inline workflow; implement each task with tests and verify the whole suite.

**Goal:** Add persistent local operator memory to BDRIS Helper and provide relevant memory context to Gemini.
**Architecture:** A small storage-backed memory module owns verified rules and issue warnings. The side panel manages it; Gemini receives a bounded prompt context.
**Tech Stack:** Chrome Manifest V3, chrome.storage.local, vanilla JavaScript, Node test runner.
**Spec:** `docs/superpowers/specs/2026-12-06-bdris-memory-engine-design.md`

## Global Constraints
- Do not store applicant data, document images, filenames, NID/BRN/phone numbers or extracted values in reusable memory.
- Keep verified rules separate from unverified issue patterns.
- Do not bypass CAPTCHA/OTP or submit official applications.
- Preserve the existing BDRIS extraction and autofill workflow.

## Review Focus
- Corrupt or missing local storage should safely initialize defaults.
- Repeated feedback must not grow memory without a bound.
- Removing a rule must persist across side-panel reloads.
- Bengali and English digit sequences must be redacted from issue labels.
- A correction-mode extraction must receive only rules applicable to its mode.

---

### Task 1: Storage-backed memory engine

**Files:**
- Create: `sidepanel/memory-engine.js`
- Test: `tests/memory-engine.test.js`

**Interfaces:**
- `load() -> {version, rules, issues}`
- `recordIssue(category)`
- `rememberFeedback(categories) -> {remembered, state}`
- `remove(id) -> state`
- `buildPromptContext(mode) -> string`

- [x] Define tests for default rules, prompt scope, issue redaction/bounds and removal.
- [x] Implement local storage and memory separation.

### Task 2: Side-panel and Gemini integration

**Files:**
- Modify: `sidepanel/sidepanel.html`
- Modify: `sidepanel/sidepanel.css`
- Modify: `sidepanel/sidepanel.js`
- Modify: `sidepanel/gemini-client.js`

- [x] Add memory panel, explicit remember action and rule removal.
- [x] Append bounded memory context to Gemini extraction prompts.
- [x] Keep feedback report download independent from memory approval.

### Task 3: Version, documentation and verification

**Files:**
- Modify: `manifest.json`
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`
- Modify: `README.md`

- [x] Bump extension/package/artifact to 1.5.0.
- [x] Document memory behavior and privacy limits.
- [x] Run JavaScript syntax checks, manifest validation and `npm test` (19/19 passed).
- [x] Verify CI package artifact and installable ZIP integrity.


Final review: self-review (no subagent tool). No critical or important findings remain. Live BDRIS end-to-end testing is still outstanding.
