# The Artisans Projects and Designs — concept demo site

A rebrand of the original kitchen & joinery template site, prepared as a sales sample for
**The Artisans Projects and Designs** (Mahikeng, North West). Static site, no build step.

## What is in here

| File | Purpose |
| --- | --- |
| `index.html` | All page copy, SEO meta, schema.org JSON-LD, quote form, modals |
| `assets/app.js` | Client config (`DEFAULT_CONFIG`), gallery data (`PROJECTS`), estimator (`EST_MODELS`), WhatsApp flow |
| `assets/styles.css` | Theme and layout |
| `assets/images/` | Photos (WebP + JPG fallback). Files named `sample-*` are placeholders |
| `sitemap.xml`, `robots.txt`, `vercel.json`, `_headers`, `.htaccess` | Hosting / SEO housekeeping |

## Before sending this to the client

1. Confirm the facts marked as placeholders: contact name, street address, trading hours,
   final service list, guide prices, and service area.
2. Replace the sample photos with the client's own project photos (swap files in
   `assets/images/` and update the `PROJECTS` entries in `assets/app.js`).
3. Remove the demo notice:
   - the `<div id="demoBanner">` block in `index.html`
   - the `<p class="footer-demo-note">` line in `index.html`
   - the two CSS blocks marked `DEMO CONCEPT NOTICE` in `assets/styles.css`
   - `initDemoBanner` in `assets/app.js`
4. Point the domain: `canonical`, `og:url`, JSON-LD `@id`/`url`, `sitemap.xml`, `robots.txt`.

## Re-using this sample for another business

1. `assets/app.js` → `DEFAULT_CONFIG`: brand name, short name, WhatsApp, phone, email, address.
2. Search and replace the business name in `index.html`, `sitemap.xml`, `robots.txt`, `.htaccess`.
3. Edit the service cards, About copy, FAQ and `PROJECTS` gallery in `index.html` / `assets/app.js`.
4. Adjust `EST_MODELS` guide ranges in `assets/app.js`.
5. Swap the monogram path (`d="M11 21L15.2 3...`) and the favicon data URI if you want another letter.

The footer has a **Customize Contact Details** button that overrides brand, WhatsApp, phone,
email and address in the browser (localStorage) — handy for live demos.

## Deploy

Upload the folder to any static host. `vercel.json`, `_headers` and `.htaccess` are included
for Vercel / Netlify / cPanel. The page loads Google Fonts when online and falls back to
system fonts offline.
