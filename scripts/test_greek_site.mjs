import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Enhance build publishes Greek pages with matching discovery files', () => {
  const read = path => readFileSync('dist/' + path, 'utf8');
  const urls = Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  const listing = read('llms.txt');
  assert.equal(listing, read('.well-known/llms.txt'));
  assert.ok(urls.includes('https://one-event.gr/'));
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    const { pathname, origin } = new URL(url);
    assert.equal(origin, 'https://one-event.gr');
    assert.doesNotMatch(pathname, /^\/(el|es)\//);
    const html = read(pathname.slice(1) + 'index.html');
    assert.match(html, /<html lang="el"/);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.doesNotMatch(html, /hreflang=/);
    assert.ok(listing.includes('](' + url + ')'));
  }
});

test('Services, Greek search snippets and gallery previews are published together', () => {
  const root = 'https://one-event.gr';
  const pages = Array.from(readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  const titles = new Set(), descriptions = new Set();
  for (const slug of ['conferences','corporate-events','team-building','incentive-travel']) {
    assert.ok(pages.includes(root+'/services/'+slug+'/'));
  }
  for (const url of pages) {
    const path = new URL(url).pathname;
    const html = readFileSync('dist'+path+'index.html','utf8');
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && description && !titles.has(title) && !descriptions.has(description),path);
    titles.add(title);
    descriptions.add(description);
    const schemas = Array.from(html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),m=>JSON.parse(m[1]));
    if (path.split('/').filter(Boolean).length>1) assert.ok(schemas.some(s=>s['@type']==='BreadcrumbList'),path);
    if (/^\/services\/.+/.test(path)) assert.ok(schemas.some(s=>s['@type']==='Service'),path);
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
      if (!img.includes(' src=')) continue;
      assert.match(img,/ width="\d+"/);
      assert.match(img,/ height="\d+"/);
      assert.match(img,/ alt(?:="|\s|>)/);
      if (img.includes('data-thumbnail')) assert.match(img,/srcset="\/thumbs\//);
    }
  }
});
