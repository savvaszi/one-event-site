# One Event — Oxredesign

Award-grade redesign of [one-event.gr](https://one-event.gr/) — "Noir Aegean" direction.
Built with **Astro** (static output), **GSAP ScrollTrigger**, **Lenis** smooth scroll, self-hosted Fraunces + Archivo.

## Greek site

The root and all 30 other pages are in Greek. Edit `src/data/localized*.js`, `src/pages/[...path].astro` and the Greek blog fields. Older translation data is retained for reference. International visitors can follow the header link to one-event.net.

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

### Greek inquiry assistant

The assistant drafts event fields for the existing contact form. The visitor reviews the form and sends the email from their own email app.

For local development, use Node.js 22 or later. Configure `OPENAI_API_KEY` in the server environment or the ignored `.env.local` file. Run `npm run inquiry:serve` in one terminal and `npm run dev` in another. Astro proxies the assistant request on port 4321 to the Node service on port 4322. `npm run test:inquiry` uses mocked Responses API calls and needs no key.

The Dockerfile builds the static Astro site and starts the Node endpoint alongside nginx. nginx serves the pages and forwards the exact `/api/inquiry-assistant` path to Node on loopback. On Enhance, keep the existing private environment file outside the web root. The image allows requests from `https://one-event.gr` and the alternate site hostname. Override `INQUIRY_ALLOWED_ORIGINS` with a comma-separated list when running under another hostname.

The service limits requests to 30 model calls per minute per instance. Apply per-client rate limits at the production proxy. The model receives the assistant text and selected reply language. Name and email fields on the manual form stay outside the model request. Avoid logging request bodies in the proxy or service.

## Production

Enhance hosts one-event.gr on LiteSpeed. Cloudflare proxies the domain and handles caching. The temporary page Worker was removed on 13 December 2026. Existing robots and discovery routes remain separate. GitHub pushes alone do not publish this site.

1. Run `npm run build` then `node --test scripts/test_greek_site.mjs scripts/test_inquiry_assistant.mjs scripts/test_site_chat.mjs`.
2. Connect with the site account over SSH. Back up `public_html` and `one-event-app/.astro/site-chat.json` outside the web root.
3. Stage the build and copy changed site files into `public_html`, including `_astro`, `thumbs`, `services`, `sitemap.xml`, `llms.txt` and `.well-known/llms.txt`. Preserve existing mail, autodiscovery, reports and `.htaccess` files. LiteSpeed redirects former /el/ and /es/ URLs to their unprefixed equivalents.
4. Update the private chat index from `.astro/site-chat.json` and restart the Enhance persistent Node app. Preserve the host-specific API prefix handling in the deployed server entry point and the private environment file.
5. Verify the origin first, then clear affected Cloudflare URLs and check the public site, including legacy redirects and the contact page.

The web root uses the website-only rules in `scripts/enhance-redirects.conf` after Enhance's mail rules. Preserve those existing mail rules. Test HTTP, www, explicit index.html, legacy locale URLs, query strings and both API endpoints after a change.

Service copy and destination planning notes live in `src/data/services.js`. Gallery captions depend on the order in `src/data/projects.js`. Update `src/data/photoCaptions.js` when reordering photos. The post-build image step generates responsive thumbnails while retaining the full-size gallery links.

The contact form opens a mail draft. Analytics records `email_draft_open` on a valid draft request. This event does not establish that a message was sent or a lead was qualified.
