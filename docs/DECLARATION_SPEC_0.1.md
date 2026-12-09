# CRUX production declaration 0.1

Status: public beta format, 9 December 2026. This document describes the subject-level record, distinct from the existing organisational crux-disclosure/0.1 format.

## Data contract

A declaration is a JSON object of format crux-declaration/0.1 and disclosure_level public. The [JSON Schema](../apps/pilot/public/spec/declaration-0.1.schema.json) specifies fields, closed objects, lengths and enumeration. Fields subject.url, subject.version and subject.sha256 use an empty string for not supplied. Subject.id is stable within a publication across revisions. URLs must be valid HTTP(S) URLs with no embedded credentials. Text fields with required meaning cannot be whitespace only. created_at is a timestamp; new writers should produce RFC 3339 UTC timestamps. The schema is a shape contract; the reference server performs additional semantic validation. All text is creator-declared; no certification or identity verification is implied.

Production categories: human_made (no AI contribution within scope), ai_assisted (human-led substantive work), collaboration (substantive contributions from both), ai_generated (AI produced substantive output), unknown (production process not established). Scope must be explicit. No category is a quality judgement. Evidence descriptions are assertions, not proof by themselves.

## Hosted reference protocol

GET /r/{id} latest HTML; /r/{id}/v/{n} immutable record payload rendered in HTML. Append /json for exact UTF-8 JSON bytes, /embed for HTML embed, /mark.svg for live mark. /r/{id}/history.json returns version numbers, creation dates and fingerprints; no private data. X-CRUX-Fingerprint is lowercase hexadecimal SHA-256 of exact stored JSON bytes. Verify the response bytes, not a parsed and reserialised object. Subject.sha256 instead describes exact file bytes, optionally supplied by the creator. Neither digest proves authorship.

GET /api/dialogue?id={id} returns moderated public contributions and approved replies across versions. Each targets a publication version and fingerprint. Dialogue is separate from the immutable payload. A challenge is not a finding of fact. A corrected declaration does not independently resolve a challenge. The current implementation supports moderation, withdrawal and hiding inappropriate public text. Pending text and keys are private.

Live marks have declared category, challenged, superseded or unavailable status. Superseded takes precedence over challenge status on an old version. Embedding sites may cache or copy SVGs. A mark must link to its declared subject's record; it is not itself proof. Withdrawn records return 404 on record views; their mark indicates unavailable. Offline copies cannot be recalled. This beta does not sign declarations cryptographically. Fingerprint verification is against a supplied digest, not an independent trust root.

## Integration

HTML: an anchor to the versioned record wraps the mark image. Markdown: linked image. Plain URL: ordinary text link for platforms that disallow embedded HTML. No scripts required. Never include management keys in URLs or snippets. Publishers can use the public JSON directly to build interoperable readers.

[Examples](../apps/pilot/public/spec/examples/) are fictional and not live publications. Version 0.1 may evolve; implementations should reject unrecognised format versions rather than silently reinterpret them.
