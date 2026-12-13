import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('Greek Worker serves the build and redirects previous locales', async () => {
  const code = execFileSync(process.execPath, ['scripts/greek-worker.mjs'], {maxBuffer: 4 * 1024 * 1024});
  const {default: worker} = await import('data:text/javascript;base64,' + code.toString('base64'));
  const base = 'https://one-event.gr';
  const sitemap = await (await worker.fetch(new Request(base + '/sitemap.xml'))).text();
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  assert.ok(urls.includes(base + '/'));
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    const path = new URL(url).pathname;
    assert.doesNotMatch(path, /^\/(el|es)\//);
    const html = await (await worker.fetch(new Request(url))).text();
    assert.equal(html, readFileSync('dist' + path + 'index.html', 'utf8'));
    assert.match(html, /<html lang="el"/);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.doesNotMatch(html, /hreflang=/);
    for (const locale of ['el', 'es']) {
      const res = await worker.fetch(new Request(base + '/' + locale + path + '?ref=test'));
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), url + '?ref=test');
    }
  }
});
