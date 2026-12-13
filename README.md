# One Event — Oxredesign

Award-grade redesign of [one-event.gr](https://one-event.gr/) — "Noir Aegean" direction.
Built with **Astro** (static output), **GSAP ScrollTrigger**, **Lenis** smooth scroll, self-hosted Fraunces + Archivo.

## Greek site

The root and all 25 other pages are in Greek. Edit `src/data/localized*.js`, `src/pages/[...path].astro` and the Greek blog fields. Older translation data is retained for reference. International visitors can follow the header link to one-event.net.

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

### Greek inquiry assistant

The assistant drafts event fields for the existing contact form. The visitor reviews the form and sends the email from their own email app.

For local development, use Node.js 22 or later. Configure `OPENAI_API_KEY` in the server environment or the ignored `.env.local` file. Run `npm run inquiry:serve` in one terminal and `npm run dev` in another. Astro proxies the assistant request on port 4321 to the Node service on port 4322. `npm run test:inquiry` uses mocked Responses API calls and needs no key.

The Dockerfile builds the static Astro site and starts the Node endpoint alongside nginx. nginx serves the pages and forwards the exact `/api/inquiry-assistant` path to Node on loopback. Set `OPENAI_API_KEY` in OpenShip's project environment. The image allows requests from `https://one-event.gr` and the alternate site hostname. Override `INQUIRY_ALLOWED_ORIGINS` with a comma-separated list when running under another hostname.

The service limits requests to 30 model calls per minute per instance. Apply per-client rate limits at the production proxy. The model receives the assistant text and selected reply language. Name and email fields on the manual form stay outside the model request. Avoid logging request bodies in the proxy or service.

## Production

Cloudflare Worker `one-event-gr-pages` serves the Greek pages, Astro CSS and JS, sitemap and llms.txt. Its routes are `one-event.gr/*`, `/sitemap.xml`, `/llms.txt` and `/.well-known/llms.txt` on that host. Keep the more specific robots and discovery routes on `one-event-seo`. Existing images, fonts and API requests pass through to the origin.

1. Run `npm run build` then `node --test scripts/test_greek_site.mjs scripts/test_inquiry_assistant.mjs scripts/test_site_chat.mjs`.
2. Run `node scripts/greek-worker.mjs > .astro/greek.mjs` with UTF-8 output. Upload the generated ES module as the entry point of `one-event-gr-pages`. The current deployment uses compatibility date 2026-01-01. Verify any new images or fonts are available on the origin before switching versions.
3. Check live pages against `dist/sitemap.xml`, including 301 redirects from both former language prefixes. Keep the query string intact.
4. The GitHub deployment hook returned HTTP 500 on 2026-12-13. A push alone does not publish Worker updates. The origin still needs a Docker rebuild to refresh the site chat index. Never remove the Worker before verifying the Greek origin.

To undo the first cutover, remove the catch-all route and return the three sitemap and llms routes to `one-event-seo`. This exposes the previous multilingual site if the origin is unchanged.
