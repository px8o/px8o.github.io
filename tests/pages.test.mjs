import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {domain, origin, pages, repository, securityContact} from '../scripts/site.mjs';
import {disclaimer} from '../scripts/catalog.mjs';

const read = file => readFileSync(file, 'utf8');
const projects = JSON.parse(read('data/catalog.json'));
const content = new Map(pages.map(p => [p.path, read(p.path.slice(1) + 'index.html')]));

test('the index and information pages share working navigation and one visible heading', () => {
  assert.deepEqual([...content.keys()], ['/', '/about/', '/contact/', '/privacy/']);
  for (const [path, html] of content) {
    assert.equal(html.match(/<h1>/g)?.length, 1);
    assert(html.includes(`<link rel="canonical" href="${origin}${path}">`));
    assert.doesNotMatch(html, /{{|<(?:script|iframe|embed|object|form)\b|@import|src="(?!\/assets\/)/i);
    for (const target of content.keys()) assert(html.includes(`href="${target}"`));
    for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const url = new URL(href, origin + path);
      assert.equal(url.protocol, 'https:');
      if (url.origin !== origin) continue;
      const dest = content.get(url.pathname);
      if (dest) {
        if (url.hash) assert(dest.includes(`id="${url.hash.slice(1)}"`));
      } else {
        assert(url.pathname === '/.well-known/security.txt' || projects.some(p => p.url === url.href), href);
      }
    }
  }
  assert(content.get('/about/').includes(disclaimer));
  assert(content.get('/').includes('Federal policy and cloud security research'));
});

test('security.txt points to the private reporting channel and a current policy', () => {
  const contact = content.get('/contact/');
  assert(contact.includes(`href="${repository}/issues/new"`));
  assert(contact.includes(`href="${securityContact}"`));
  assert(contact.includes('id="security"'));
  const text = read('.well-known/security.txt');
  assert(text.endsWith('\n'));
  const fields = text.trim().split('\n').map(line => line.split(': '));
  const metadata = Object.fromEntries(fields);
  assert.equal(Object.keys(metadata).length, fields.length);
  assert.equal(metadata.Contact, securityContact);
  assert.equal(metadata.Canonical, origin + '/.well-known/security.txt');
  assert.equal(metadata.Policy, origin + '/contact/#security');
  assert.match(metadata.Expires, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  const remaining = Date.parse(metadata.Expires) - Date.now();
  assert(remaining > 0 && remaining < 366 * 86400000, 'Review the reporting channel and renew security.txt');
});

test('robots advertises one sitemap with only reviewed, canonical public URLs', () => {
  assert.equal(read('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  const xml = read('sitemap.xml');
  assert(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(urls.length, new Set(urls).size);
  for (const page of pages) assert(urls.includes(origin + page.path));
  for (const project of projects) assert(urls.includes(project.url));
  for (const href of urls) {
    const u = new URL(href);
    assert.equal(href, 'https://' + domain + u.pathname);
    assert(content.has(u.pathname) || projects.some(p => href.startsWith(p.url)));
    assert.doesNotMatch(u.pathname, /\/(?:search|sources|maintenance|output|evidence|tests|fixtures)\//);
  }
  assert(urls.includes(origin + '/pdftoweb/reports/nist-ir-8547/'));
});
