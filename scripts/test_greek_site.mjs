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
