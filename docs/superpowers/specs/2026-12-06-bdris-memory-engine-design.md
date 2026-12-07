# BDRIS Memory Engine — Design

## Intent
Give the operator a persistent memory of workflow intentions and approved corrections so future Gemini extraction requests can use relevant context without repeated explanations.

## Goals
- Store verified workflow rules locally in Chrome storage.
- Store short, privacy-safe issue categories separately from verified rules.
- Include relevant verified rules in Gemini prompts for the active workflow.
- Let the operator remove saved rules and explicitly choose when feedback becomes memory.
- Preserve human review and official BDRIS security checkpoints.

## Non-goals
- No Gemini fine-tuning or model retraining.
- No autonomous code repair or portal submission.
- No applicant profiles, names, NID/BRN/phone numbers, document images, filenames or extracted form values in reusable memory.
- No cloud sync or automatic feedback upload.

## Approaches
- Cloud database: rejected because it adds a service, privacy exposure and maintenance.
- Unstructured conversation transcript: rejected because it risks leaking applicant data and pollutes prompts.
- Local structured memory: selected because the extension already uses chrome.storage.local and can pass a small relevant context to Gemini.

## Design
- `sidepanel/memory-engine.js` owns versioned local memory, sanitization, verified rules, issue patterns and prompt-context generation.
- Verified rules and observed issue patterns remain separate. Only predefined, operator-approved corrections can become verified rules; other feedback is stored as a warning.
- The side panel displays and allows removal of verified rules. The operator explicitly clicks Remember selected feedback to store selected categories.
- `GeminiClient.extractDocuments` accepts an optional memory-context string and appends it to the extraction prompt, bounded to 5,000 characters.
- Seeded rules preserve the operator's established intentions: applicant NID maps to Person to be Registered; exact duplicate village/para names are collapsed; parent nationality defaults to Bangladesh only for an unambiguous portal option; CAPTCHA/OTP/final submission remain human-controlled; extracted values require review.

## Privacy and safety
Memory is local to the Chrome profile. No document or applicant data is accepted by the memory API. Issue categories are redacted and length-limited. Memory can influence extraction instructions but cannot override source documents or operator review.
