# HelloPDF

Astro, React and TypeScript application with a white and red theme. Public pages are static. The optional administrative reporting function uses D1. Files are processed on the device. No document storage service is needed.

## Local development

Use Node 24 and npm in a POSIX shell. Run `npm ci` (postinstall copies the local English OCR worker, WASM and model), then `npm run dev`. Use `npm run build` and `npm run preview` to check the production output. The default origin is a placeholder. Set SITE_URL in the build environment before publishing.

Run `npx playwright install --with-deps chromium firefox webkit` once. Run `npm run build && npm test` with port 4321 available. Playwright reuses a running local server. Tests use synthetic PDFs and the app logo. Catalog smoke tests and representative workflows run in all three engines. Test the installed PWA, Cloudflare headers, MFA and D1 independently in staging.

## Implementation checklist

- [x] Responsive navigation, original SVG artwork, theme toggle, keyboard search, category filters, favorites and local history
- [x] 60 public tool pages with local operations, including combined controls for target sizes, text and drawings, image placement, highlighting, character count and page count
- [x] Static informational pages, ten guides, related links, sitemap, robots, metadata, custom 404
- [x] Manifest, icons and a network-first cache for selected previously visited public paths and app assets
- [x] D1 schema, disabled provider registry, role checks, read-only admin tables, reporting CSV import and export, UTC revenue rollups
- [ ] End-to-end Cloudflare deployment, MFA policy verification, admin editing workflows, operational monitoring and rate limits
- [ ] Confirm seller eligibility and availability with each provider, build reviewed adapters, consent platform, placements, ads.txt validation, payment reconciliation, experiments
- [ ] Owner identity, support and Docsy links, reviewed legal policies, translations and accessibility review
- [ ] User accounts, paid plans, Razorpay, analytics, advanced Office and encrypted file workflows
- [ ] Full license review, dependency remediation, production performance and security testing

## Limitations

Files are limited to 50 MB combined and 60 selections. Some render paths limit PDFs to 300 pages and canvases to 20 megapixels. Memory use can still exceed phone limits. Cancellation reloads the page and synchronous operations may temporarily delay it. Thumbnails show the first file. PDF edits use coordinates on unrotated pages. HTML and Markdown import extracts basic text without layout. Text generation uses a Latin font. OCR outputs English text, not a searchable PDF. Compression rasterizes pages and may lose annotations, forms, links and selectable text. Page copying does not guarantee preservation of interactive features or signatures. Never use cropping or metadata clearing as redaction.

## Cloudflare staging and recovery

1. Create a Pages project. Set SITE_URL to the final HTTPS origin, install dependencies with scripts enabled, build with npm run build and serve dist. Keep functions/ beside dist. Start with a staging domain.
2. For reporting, create D1 with `npx wrangler d1 create hellopdf`. Fill in the commented binding in wrangler.toml and apply `npx wrangler d1 migrations apply hellopdf --remote` to the staging database. Insert the approved lowercase email and role (admin or analyst) into admin_users with a bound statement. There is no default administrator.
3. Configure a dedicated Cloudflare Access application protecting /admin and descendants on every hostname. Require MFA at the identity provider and Access policy. Configure ACCESS_ISSUER (team HTTPS origin, no trailing slash) and ACCESS_AUD (application audience). Set MFA_ENFORCED=true only after verifying the policy. This flag acknowledges external enforcement and cannot verify an MFA challenge itself. The function validates the signed [Access JWT](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) and checks the D1 role. Store any future credentials as secrets. Test anonymous denial, expired tokens, analyst restrictions, origin checks and audit entries before production.
4. Deploy staging with `npx wrangler pages deploy dist --project-name hellopdf --branch staging` after confirming the target account. Verify CSP, OCR worker and MIME types, caches, canonical URLs and service worker updates. Confirm no document contents appear in network requests. Set rate limits for administrative requests. Verify the generated inline script hashes before launch.
5. Before changes, export D1 with `npx wrangler d1 export hellopdf --remote --output=/secure/path/backup.sql`. Protect backups outside source control. Restore into a new empty database with wrangler d1 execute and --file, compare row totals and foreign keys, then change the binding. Keep the previous deployment and database until checks pass.
6. Monitor build minutes, bandwidth, OCR asset requests, function calls, D1 row reads and writes, database size and error rates. Set budget alerts in the hosting account. Public tools do not query D1.

## Advertising and accounting

All 55 entries are unverified inventory, including legacy names. Six candidates are marked for research. Database constraints prohibit activation. There are no provider scripts, live payments or authorized seller records. No ad slot is rendered. Before implementing any adapter check current official availability, publisher acceptance, required notices, jurisdictional consent and withdrawal, exclusivity, script origins, permitted formats and seller records. Keep creatives isolated from files and processing. Review mobile spacing, performance and fallback behavior. Use a sandboxed test origin and obtain approval before a separate deployment. Never use income estimates as finalized amounts.

In /admin/revenue import a UTF-8 CSV with this header and up to 50 rows.

```csv
day,provider,currency,status,country,device,tool,revenue,impressions,pageviews,requests,filled
```

Use ISO dates, exact registry names, USD or INR and estimated or finalized. Supply aggregate figures only. Leave unavailable counters empty. The first seven columns identify a record. Reimport replaces matching records. Do not mix overlapping breakdowns. Report currencies are separate and no exchange rate is assumed.

## Release review

Check every indexed URL, canonical, sitemap and 404 against the deployed origin. Validate structured data and check mobile keyboard navigation. Inspect network logs for third-party requests. Review dependency licenses and notices, including OCR data and native build dependencies. Run npm audit and resolve or formally assess the Astro → SVGO → css-select dependency issues before commercial deployment. Avoid processing untrusted SVG through the build pipeline.

## Interface previews

[Desktop](docs/desktop.png) · [Mobile](docs/mobile.png)

The build generates third-party-notices.txt from installed package metadata and notices. It checks titles and canonical tags and generates the public script policy from the actual inline script hashes. Avoid HTML rewrites that change inline script content after the build.
