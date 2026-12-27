import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {validate, sorted, escape as e, disclaimer} from './catalog.mjs';
import {owner, domain, origin, pages, repository, securityContact} from './site.mjs';

const projects = JSON.parse(await readFile('data/catalog.json'));
validate(projects);
const images = JSON.parse(await readFile('data/images.json'));
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York'
});

const entries = sorted(projects).map((p, i) => {
  const {path, width, height} = images[p.slug];
  const loading = i === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<li data-project="${e(p.slug)}">
  <article class="project">
    <div class="drawing"><img src="/${e(path)}" width="${width}" height="${height}" alt="" ${loading} decoding="async"></div>
    <h2><a href="${e(p.url)}">${e(p.title)}</a></h2>
    <p>${e(p.description)}</p>
    <time datetime="${e(p.publishedAt)}">${date.format(new Date(p.publishedAt))}</time>
    <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>
  </article>
</li>`;
}).join('\n');

const checking = process.argv.includes('--check');
async function output(file, value) {
  if (checking) {
    if (value !== await readFile(file, 'utf8')) throw Error(`Stale generated file: ${file}`);
    return;
  }
  await mkdir(dirname(file), {recursive: true});
  await writeFile(file, value);
}

function render(template, fields) {
  return template.replace(/{{([A-Z]+)}}/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) throw Error(`Unknown template field: ${key}`);
    return fields[key];
  });
}

const layout = await readFile('templates/page.html', 'utf8');
const shared = {
  CSS: await readFile('templates/style.css', 'utf8'), DISCLAIMER: e(disclaimer),
  DOMAIN: e(domain), OWNER: e(owner), REPO: e(repository), SECURITY: e(securityContact)
};
for (const page of pages) {
  const home = page.path === '/';
  const content = await readFile(`templates/${page.template}.html`, 'utf8');
  const nav = pages.filter(p => !home || p !== page).map(p =>
    `<a href="${p.path}"${p === page ? ' aria-current="page"' : ''}>${p.path === '/' ? 'Index' : e(p.label)}</a>`
  ).join('\n    ');
  const html = render(layout, {
    ...shared, NAV: nav, CANONICAL: origin + page.path, LAYOUT: home ? 'index' : 'info',
    HEADING: e(page.heading), DESCRIPTION: e(page.description),
    TITLE: e(home ? `${domain} · ${page.label}` : `${page.label} · ${domain}`),
    INTRO: home ? `\n    <aside class="intro" aria-label="About these sites">${shared.DISCLAIMER}</aside>` : '',
    CONTENT: render(content.trimEnd(), {...shared, ENTRIES: entries, COUNT: String(projects.length).padStart(2, '0')})
  });
  await output(page.path.slice(1) + 'index.html', html);
}

// The catalog supplies project roots. Only reviewed, public reading paths go below them.
const reading = JSON.parse(await readFile('data/reading-pages.json', 'utf8'));
const urls = pages.map(page => origin + page.path);
for (const [slug, paths] of Object.entries(reading)) {
  if (!projects.some(p => p.slug === slug)) throw Error(`Unlisted project: ${slug}`);
  for (const path of paths) {
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*(?:\/|\.html)$/.test(path))
      throw Error(`Invalid reading path: ${path}`);
  }
}
for (const project of projects) {
  urls.push(project.url);
  for (const path of reading[project.slug] ?? []) urls.push(project.url + path);
}
if (new Set(urls).size !== urls.length) throw Error('Duplicate sitemap URL');
await output('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${e(url)}</loc></url>`).join('\n')}
</urlset>
`);
await output('robots.txt', `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`);
await output('.well-known/security.txt', `Contact: ${securityContact}
Expires: 2027-12-01T00:00:00Z
Preferred-Languages: en
Canonical: ${origin}/.well-known/security.txt
Policy: ${origin}/contact/#security
`);
console.log(`${checking ? 'Checked' : 'Built'} ${pages.length} pages, ${urls.length} sitemap URLs, robots.txt and security.txt`);
