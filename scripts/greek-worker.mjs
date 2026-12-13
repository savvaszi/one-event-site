import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';

// Package the static Greek pages and their Astro bundles for the Cloudflare route.
// Images, fonts and API requests stay on the origin.
const files = {};
const base = 'https://one-event.gr';
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const descriptions = ['# One Event Ελλάδα και Κύπρος', '', 'Διοργάνωση εταιρικών εκδηλώσεων, συνεδρίων και ταξιδιών επιβράβευσης στην Ελλάδα και την Κύπρο.', ''];
function add(path, body) {
  files[path] = gzipSync(body, { level: 9 }).toString('base64');
}
for (const [, url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
  const path = new URL(url).pathname;
  const html = readFileSync('dist' + path + 'index.html', 'utf8');
  if (!html.includes('<html lang="el"') || !html.includes('rel="canonical" href="' + url + '"')) throw Error(path);
  const title = html.match(/<title>(.*?)<\/title>/)[1].replace(/ \| One Event$/, '');
  descriptions.push('- [' + title + '](' + url + ')');
  add(path, html);
}
for (const name of readdirSync('dist/_astro').filter(n => /\.(css|js)$/.test(n))) {
  add('/_astro/' + name, readFileSync('dist/_astro/' + name));
}
add('/sitemap.xml', sitemap);
add('/llms.txt', descriptions.join('\n') + '\n');

async function serve(request) {
  if (!['GET','HEAD'].includes(request.method)) return fetch(request);
  const url = new URL(request.url);
  const path = url.pathname;
  const normalized = path.replace(/^\/(el|es)(?=\/|$)/, '').replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (path !== normalized && Object.hasOwn(files, normalized)) {
    return Response.redirect(base + normalized + url.search, 301);
  }
  const key = path === '/.well-known/llms.txt' ? '/llms.txt' : path;
  if (!Object.hasOwn(files, key)) return fetch(request);
  const type = key.endsWith('.css') ? 'text/css' : key.endsWith('.js') ? 'text/javascript' :
    key.endsWith('.xml') ? 'application/xml' : key.endsWith('.txt') ? 'text/plain' : 'text/html';
  const headers = {
    'Content-Type': type + '; charset=utf-8',
    'Cache-Control': key.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Language': 'el',
    'X-Content-Type-Options': 'nosniff'
  };
  if (request.method === 'HEAD') return new Response(null, {headers});
  const bytes = Uint8Array.from(atob(files[key]), c => c.charCodeAt(0));
  const body = new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(body, {headers});
}
process.stdout.write('const base=' + JSON.stringify(base) + ';\nconst files=' + JSON.stringify(files) +
  ';\n' + serve.toString() + '\nexport default {fetch:serve};\n');
