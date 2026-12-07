# BDRIS AI Co-Pilot (জন্ম নিবন্ধন সহকারী)

BDRIS AI Co-Pilot is a Chrome Manifest V3 extension that helps an operator prepare new birth-registration and correction forms using applicant-provided documents. It extracts candidate information with Google Gemini, gives the operator a review/edit step, and fills the visible BDRIS form fields.

This is an **operator-assistance tool**, not an official BDRIS integration. Document extraction can be wrong. Always compare the extracted values against the source documents and the live BDRIS form before continuing.

## Features

- Applicant NID extraction: reads the applicant's NID number from the supplied card images, including both sides when provided. Parent NID numbers are not requested or mapped.
- Parent English names: copies printed English spellings where available; otherwise creates a best-effort Latin transliteration from the visible Bengali parent names. Verify transliterations against an official source.
- Critical-field recovery: when the first Gemini response misses the applicant NID or parent names/English spellings, a second focused image-reading pass tries those fields separately. This conditional retry uses an additional Gemini API request.

- Extract candidate names, dates, parent details, registration numbers and address details from NID, birth certificates, EPI cards and supporting documents.
- Compress document photos before upload and reject files that remain above the configured size limit.
- Reuse a saved geographic preset for frequently used office locations.
- Fill the current step of a new registration or correction form.
- **Guided Autofill** for new registrations: after the operator starts it, the extension detects the known registration steps and fills each step as it becomes active. The operator still advances the official form manually.
- Correction search assistance: fills BRN and date of birth, focuses and highlights the CAPTCHA answer field, and lets the operator press Enter to trigger search.
- Parent nationality autofill: selects Bangladesh for both parents when the BDRIS nationality dropdown exposes an unambiguous Bangladesh option.
- Adult self-registration: defaults the applicant relationship to **নিজ** when the registrant is 18 or older and no different relationship was explicitly supplied. For minors, it does not guess the applicant relationship.
- Declaration checkbox: checks only the checkbox whose nearby label matches BDRIS's actual declaration text, and sets its state idempotently so repeated autofill does not untick it.
- **Quick feedback**: tap one or more issue chips and download a JSON diagnostic report. No long explanation is required.

## v1.5.3 correction-mode recovery

- Correction extraction now performs a focused second image-reading pass when the person's or either parent's English name is missing.
- Correction review candidates include the person's, father's and mother's available Bengali and English name parts, even when Gemini returns only a partial corrections array.
- The quick-feedback panel includes a separate person-English-name issue.
- Diagnostic reports record safe fallback reason codes (such as `HTTP_429`, `TIMEOUT`, or `NETWORK_ERROR`) without storing API response bodies, document data or form values.

## Human-controlled checkpoints

The extension deliberately does not solve, read, or bypass CAPTCHA. The CAPTCHA input remains under the operator's control. SMS OTP, any parent/applicant fields demanded by BDRIS itself, the final declaration text must still be read and verified by the applicant before continuing; navigation to the next official step, OTP and final submission remain under the operator's control.

Guided Autofill stops when it detects a CAPTCHA, OTP field, or an unknown form step. After the operator completes a security checkpoint and reaches the next supported step, the operator can start Guided Autofill again.

## Privacy and API use

- Document images are sent to the Google Gemini API using the API key configured by the operator. Do not upload documents unless you are authorized to process them.
- The API key is stored in Chrome's local extension storage. Do not use this extension on a shared or untrusted browser profile.
- Recent applicant profiles are **not saved by default**. Enabling the history option stores personal data locally in Chrome storage on that browser profile. Clear the history after use, especially on shared devices.
- Location presets and settings are also stored locally.

## Setup

1. Open `chrome://extensions/` in Chrome, Brave or Edge.
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.
4. Open the extension's Settings and add a Google Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
5. Select a model. The default is `gemini-3.8-flash`; `gemini-3.5-flash-lite` is available as a lower-cost alternative/fallback.

## Workflow

1. Click the extension icon from any browser tab. The extension automatically opens or focuses the matching BDRIS application page in a tab, even when you click it from another website tab; you do not need to navigate to BDRIS first.
2. Add the document photos you already have. Only the applicant's own NID is used as an NID input; father/mother NID fields are intentionally omitted. Parent names and BRNs remain optional. A child application can use the child's EPI/birth document plus available parent details.
3. Extract available data with Gemini. Parent details, applicant relation/mobile, and birth order are optional; absent values are left blank and do not block extraction or autofill. When the registrant is an adult and no relationship was supplied, the form defaults to **নিজ**.
4. Review and correct every field against the original documents. Do not treat model output as verified fact.
5. Use the ordinary **Autofill Active Step** button, or start **Guided Autofill** for a new application.
6. Manually operate CAPTCHA and SMS OTP checkpoints, advance the official form, and verify all visible values.
7. Complete the official submission yourself.

## Persistent operator memory

- Birth-order preference: for new registration, the extension selects the **second child (২য়)** option from the visible BDRIS dropdown; this operator-confirmed default does not depend on Gemini extraction.
- Adult self-registration: the relationship defaults to **নিজ** when age is at least 18 and no explicit alternative relationship is supplied.

The BDRIS Memory Engine stores operator-approved workflow rules and privacy-safe issue categories in `chrome.storage.local` on this browser profile. Gemini receives only the relevant verified rules for the current workflow, plus recent issue categories explicitly saved by the operator as warnings. Issue patterns are never treated as verified instructions.

The initial verified rules cover the applicant NID destination (Person to be Registered, step 2), removing exact duplicate village/para names, Bangladesh nationality for both parents when the dropdown match is unambiguous, human control of CAPTCHA/OTP/final submission, and review before form filling. The operator can remove saved rules from the Memory panel. No applicant names, NID numbers, phone numbers, document images or extracted application values are stored in memory.

Select feedback categories and choose **Remember selected feedback** to preserve supported corrections or record an issue pattern. Only known, pre-defined corrections become verified rules; other categories remain warnings. This is contextual memory, not model retraining, and Gemini may still make mistakes.

## Feedback reports

The feedback panel uses one-tap issue categories (NID extraction, parent English names, nationality, wrong values, autofill, portal launch, speed and suggestions). A short note is optional. Download the JSON report and attach it to the ChatGPT conversation to continue debugging without writing a long explanation.

Reports stay on the operator's device until downloaded and shared manually. They contain extension/browser context and recent sanitized event summaries, but do not include applicant field values, NID/phone numbers, document images, filenames, page contents or the Gemini API key. No feedback is transmitted automatically.

## Development checks

Run:

```bash
npm test
```

The tests exercise Gemini model selection, supported fallback behavior, API-key header handling, JSON parsing, focused applicant-NID recovery, parent English-name transliteration instructions, and Bangladesh nationality defaults. CI also runs JavaScript syntax checks. They do not replace end-to-end testing against the live BDRIS website.

BDRIS may change its forms, IDs, dropdown options or validation behavior. Re-test the extension whenever the portal changes.
