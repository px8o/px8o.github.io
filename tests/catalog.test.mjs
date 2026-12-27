import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {validate,sorted,escape,disclaimer} from '../scripts/catalog.mjs';
import {successfulPublication} from '../scripts/deployments.mjs';
const projects=JSON.parse(readFileSync('data/catalog.json'));
test('publication ordering uses exact timestamps, then title, without mutating input',()=>{const values=[{title:'Z',publishedAt:'2026-01-01T00:00:00Z'},{title:'B',publishedAt:'2026-02-01T00:00:00Z'},{title:'A',publishedAt:'2026-02-01T00:00:00Z'}];assert.deepEqual(sorted(values).map(p=>p.title),['A','B','Z']);assert.equal(values[0].title,'Z');});
test('reject duplicate repository identities and stale screenshot revisions',()=>{const copy=structuredClone(projects);copy[1].repositoryId=copy[0].repositoryId;assert.throws(()=>validate(copy),/Duplicate/);const stale=structuredClone(projects);stale[0].screenshot.deployedRevision='0'.repeat(40);assert.throws(()=>validate(stale),/stale/);});
test('reject invalid dates and off-domain project URLs',()=>{for(const value of ['invalid','2999-01-01T00:00:00Z']){const copy=structuredClone(projects);copy[0].publishedAt=value;assert.throws(()=>validate(copy));}const copy=structuredClone(projects);copy[0].url='https://example.com/';assert.throws(()=>validate(copy));});
test('escape authored text rather than treating it as HTML',()=>assert.equal(escape('<a "x">&\''),'&lt;a &quot;x&quot;&gt;&amp;&#39;'));
test('failed and pending deployments cannot advance publication; later inactive statuses preserve real publication time',()=>{
 const d={id:1,sha:'a'.repeat(40)};
 assert.equal(successfulPublication(d,[{state:'failure',created_at:'2026-11-08T17:00:00Z'},{state:'pending',created_at:'2026-11-08T16:00:00Z'}]),null);
 assert.equal(successfulPublication(d,[{state:'inactive',created_at:'2026-11-08T18:00:00Z'},{state:'success',created_at:'2026-11-08T16:00:00Z'}]).publishedAt,'2026-11-08T16:00:00Z');
});

test('source captures are preserved and never used as homepage artwork', () => {
  const html = readFileSync('index.html', 'utf8');
  const assets = JSON.parse(readFileSync('data/images.json'));
  for (const project of projects) {
    assert(!html.includes(project.screenshot.path));
    assert.match(assets[project.slug].path, /-[0-9a-f]{12}\.svg$/);
    assert(html.includes(`src="/${assets[project.slug].path}"`));
  }
  assert.equal(html.match(/<article class="project">/g).length, projects.length);
  assert.equal(html.match(/<h2><a /g).length, projects.length);
});

test('reject a screenshot or another project’s drawing in the illustration slot', () => {
  for (const path of [projects[0].screenshot.path, projects[1].illustration]) {
    const copy = structuredClone(projects);
    copy[0].illustration = path;
    assert.throws(() => validate(copy));
  }
});

test('the full disclaimer precedes the project index and its current count', () => {
  const html = readFileSync('index.html', 'utf8');
  const intro = html.indexOf(disclaimer);
  const label = html.indexOf('Project index <span class="count">[' + String(projects.length).padStart(2, '0') + ']');
  assert(intro > 0 && intro < label && label < html.indexOf('<ol id="projects"'));
  assert.doesNotMatch(html, /fedramp-snapshots|Marketplace snapshots|\.archive\b/i);
});

test('published catalog, profile, source and Class A redirect use the current site', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.equal(readFileSync('CNAME', 'utf8').trim(), 'px8.org');
  assert(html.includes('<link rel="canonical" href="https://px8.org/">'));
  assert(html.includes('aria-label="px8.org home"'));
  assert(html.includes('href="https://github.com/px8o"'));
  assert(html.includes('href="https://github.com/px8o/px8o.github.io"'));
  const redirect = readFileSync('class-a/index.html', 'utf8');
  assert(redirect.includes('href="https://px8.org/fr-rules/?type=20x&amp;class=A"'));
  for (const p of projects) {
    assert.equal(p.url, `https://px8.org/${p.slug}/`);
    assert.equal(p.repository, `px8o/${p.slug}`);
  }
});

test('reject misdirected project links even with matching capture or evidence URLs', () => {
  const p = projects[0];
  const url = 'https://px8.org/another-project/';
  assert.throws(() => validate([{...p, url, screenshot: {...p.screenshot, url}}]));
  const repository = `another-owner/${p.slug}`;
  const evidenceUrl = `https://api.github.com/repos/${repository}/deployments/${p.deploymentId}/statuses`;
  assert.throws(() => validate([{...p, repository, evidenceUrl}]));
});

test('the masthead uses the domain and local artwork without an external embed', () => {
  const html = readFileSync('index.html', 'utf8');
  assert(html.includes('<title>px8.org · Project index</title>'));
  assert(html.includes('<span class="visually-hidden">px8.org</span>'));
  assert.match(html, /<header>\s*<img [^>]*src="\/assets\/px8\.avif"/);
  assert.doesNotMatch(html, /<(script|iframe|object|embed)\b|@import\b|\bsrc="(?!\/assets\/)/i);
});
