# HelloPDF release ledger

## Current local implementation

See README.md for publication, supporter checkout recovery, OCR, Hindi navigation, redaction, import and support alert workflows. Hosted testing, provider approvals, merchant configuration, a tax invoice policy and full localization remain pending. No remote changes were made.

## Historical baseline

Local work only. No deployment is authorized.

- Phase A baseline — COMPLETED AND TESTED. Inspected main at ea73dcb. npm audit found two high and four moderate entries in the SVG optimization dependency chain.
- Phase B–F expansion — NOT IMPLEMENTED at baseline. Preserve browser processing, existing URLs and layouts throughout.
- Phase A dependency and build baseline — COMPLETED AND TESTED. Zero npm audit entries, strict TS clean, 54 browser cases passed after the overrides. Cloudflare bindings — IMPLEMENTED — OWNER CONFIGURATION REQUIRED.
- Phase B dashboard, D1 and Cloudflare Access — IMPLEMENTED — OWNER CONFIGURATION REQUIRED. Hosted role checks and MFA need staging verification.
- Direct sponsor adapter — IMPLEMENTED — OWNER CONFIGURATION REQUIRED. External ad script adapters — NOT IMPLEMENTED. Protected tools contain no placements.
- Account and signed subscription event handling — IMPLEMENTED — CREDENTIALS REQUIRED. Real checkout, receipts and cancellations require a merchant sandbox run. Automatic refunds and tax invoices — NOT IMPLEMENTED.
- Phase E static guides, retention disclosures, reviewed guide locale routes, optional Docsy store QR links, Turnstile and manifest changes implemented. Only English public UI. Full translations — NOT IMPLEMENTED.
- Phase F first pass — COMPLETED AND TESTED for server fixtures and production build. Extended cross-browser regression and launch gate review in progress.
