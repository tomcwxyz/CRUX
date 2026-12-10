# Observable commitments (pilot)
Connect an exact declaration version and declared safeguard to a public repeatable check. The record owner chooses the check type (human approval, allowed model, required step), description and reporting interval. This explicitly authorises public metadata-only aggregate reporting, not automatic publication of reviewed evidence. The producer calculates counts from its own application. CRUX deterministically identifies exceptions as total - matched - unknown. Zero activity and unknown cases are inconclusive; all matched means all *reported* cases matched, not that the claim is proven. Missing reporting is measured against the last observation window end (or check creation), not the date a late report arrived. Historical exception reports and disabled status remain visible. No independent completeness or authenticity verification of producer counts.

## Integrating a producer
On the living evidence page, create a commitment and save the one-time private token. Use a server-side scheduled job or existing workflow. Do not send prompts, individual decisions, identifiable events or raw logs. Use non-identifying stable IDs for windows. Compute counts for non-overlapping UTC windows; retry the same report ID and identical payload safely. Overlapping windows and altered replays are rejected. No raw records are stored. Tokens are hashed at rest and may only report to the bound check. Disable the old commitment and create another to replace lost or exposed tokens. Versions do not inherit checks. Public status persists when a check is disabled. Withdrawal hides its history.

POST https://crux.good-ship.co.uk/api/commitments/ingest
Authorization: Bearer <producer_token>
Content-Type: application/json

Example body (replace dates and counts with actual observations):
```json
{"commitment_id":"<id>","report":{"report_id":"2026-12-10","window_start":"2026-12-10T00:00:00Z","window_end":"2026-12-11T00:00:00Z","total":10,"matched":9,"unknown":1}}
```

GET /api/commitments?id=<publication_id>&version=<n> lists public check summaries. GET with &check=<check_id>&offset=<offset> returns up to 100 public aggregate reports, newest observation windows first. No management credentials are returned. POST /api/commitments creates/disables a check using the private management key and explicit confirmation. Max 30 checks per version, 10,000 reports per check. Automatic scheduling or repository reading is not provided by this release; the producer must actually send reports. Observations may be unreliable or selective, including intentionally omitted cases. This is an accountability mechanism, not a certification.
