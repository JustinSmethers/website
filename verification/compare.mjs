import { once } from 'node:events';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { capture } from './capture.mjs';

const [, , original, candidate] = process.argv;
if (!candidate) throw Error('Usage: node verification/compare.mjs <django-dist> <astro-dist>');

const out = 'verification-output';
mkdirSync(join(out, 'diff'), { recursive: true });
const failures = new Set();
const report = { pages: {}, screenshots: {} };

function compare(label, before, after) {
  if (isDeepStrictEqual(before, after)) return;
  const a = JSON.stringify(before), b = JSON.stringify(after);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const context = s => s.slice(Math.max(0, i - 60), i + 130);
  failures.add(`${label} at ${i}\n  Django ${context(a)}\n  Astro  ${context(b)}`);
}

// Serve only files inventoried under each export. Wrangler's redirect and
// status handling is independently tested against the real CLI by npm test.
async function serve(directory) {
  const files = new Map();
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = '/' + relative(directory, path).replaceAll('\\', '/');
    files.set(name.replace(/\/index\.html$/, '/'), readFileSync(path));
  }
  const types = {
    '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain',
  };
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost').pathname;
    const file = files.get(decodeURI(url));
    const type = url.endsWith('/') ? 'text/html; charset=utf-8' : types[extname(url)];
    res.writeHead(file ? 200 : 404, { 'content-type': type || 'application/octet-stream' });
    res.end(file);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const pages = [...files.keys()].filter(path => path.endsWith('/')).sort();
  return { server, files, pages, origin: 'http://127.0.0.1:' + server.address().port };
}

// About still uses CDN resources. Fetch each once and replay the actual
// response for both builds and every viewport, including the Tailwind script.
const resources = new Map();
async function setupPage(page) {
  page.on('pageerror', error => failures.add(page.url() + ' ' + error.message));
  page.on('console', msg => {
    if (msg.type() === 'error') failures.add(page.url() + ' ' + msg.text());
  });
  page.on('requestfailed', req => failures.add(req.url() + ' ' + req.failure()?.errorText));
  page.on('response', res => {
    if (res.status() >= 400) failures.add(res.status() + ' ' + res.url());
  });
  await page.route('https://**/*', async route => {
    const url = route.request().url();
    if (!resources.has(url)) {
      resources.set(url, route.fetch().then(async res => ({
        status: res.status(), contentType: res.headers()['content-type'], body: await res.body(),
      })));
    }
    try {
      await route.fulfill(await resources.get(url));
    } catch (error) {
      failures.add(url + ' ' + error.message);
      await route.abort();
    }
  });
}

async function inspect(site, browser) {
  const page = await browser.newPage({ baseURL: site.origin, reducedMotion: 'reduce' });
  await setupPage(page);
  const records = {};
  for (const path of site.pages) {
    await page.goto(path);
    records[path] = await page.evaluate(async () => {
      await Promise.all([...document.images].map(async img => {
        img.loading = 'eager';
        try { await img.decode(); }
        catch { throw Error('Image failed to decode on ' + location.href + ' ' + img.src); }
      }));
      await document.fonts.ready;
      const all = selector => [...document.querySelectorAll(selector)];
      const attrs = node => Object.fromEntries([...node.attributes].map(a => [a.name, a.value]));
      const text = node => node.innerText.replace(/\s+/g, ' ').trim();
      return {
        title: document.title,
        language: document.documentElement.lang,
        metadata: all('meta, link').map(attrs),
        profiles: all('script[type="application/ld+json"]').map(node => JSON.parse(node.textContent)),
        scripts: all('script[src]').map(attrs),
        headings: all('h1,h2,h3,h4,h5,h6').map(node => [node.tagName, node.id, text(node)]),
        anchors: all('[id], a[name]').map(node => node.id || node.name),
        posts: all('.reading-list a, .placard').map(node => [node.pathname, node.querySelector('time').dateTime]),
        links: all('a[href]').map(a => [a.getAttribute('href'), a.target, a.rel]),
        images: all('img').map(img => [img.getAttribute('src'), img.alt, img.title]),
        text: text(document.querySelector('article') || document.body),
        code: all('pre').map(node => node.innerText),
        requests: performance.getEntriesByType('resource').length,
        loadMs: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
      };
    });
  }
  await page.close();
  for (const [path, record] of Object.entries(records)) {
    for (const [href] of [...record.links, ...record.images]) {
      const url = new URL(href, site.origin + path);
      if (![site.origin, 'https://justinsmethers.com', 'https://www.justinsmethers.com'].includes(url.origin)) continue;
      const dest = decodeURI(url.pathname);
      const anchor = decodeURIComponent(url.hash.slice(1));
      if (!site.files.has(dest) || (anchor && !records[dest]?.anchors.includes(anchor))) {
        failures.add(`Broken internal link from ${path} to ${href}`);
      }
    }
  }
  compare('Index coverage', site.pages.filter(p => p.startsWith('/blog/post/')), records['/'].posts.map(([p]) => p).sort());
  return records;
}

async function verifyPages(a, b) {
  compare('Published URLs', a.pages, b.pages);
  compare('Export manifest', [...a.files.keys()].sort(), [...b.files.keys()].sort());
  for (const [path, bytes] of a.files) {
    if (path.endsWith('/') || !b.files.has(path)) continue;
    const current = b.files.get(path);
    if (path === '/sitemap.xml') {
      const xml = data => data.toString().replace(/^<\?xml[^>]+>/, '').replace(/>\s+</g, '><').trim();
      compare(path, xml(bytes), xml(current));
    } else if (!bytes.equals(current)) {
      if (path.startsWith('/static/')) failures.add('Asset bytes differ ' + path);
      else compare(path, bytes.toString(), current.toString());
    }
  }
  const browser = await chromium.launch();
  try {
    const before = await inspect(a, browser);
    const after = await inspect(b, browser);
    for (const path of a.pages) {
      if (!after[path]) continue;
      const sizes = [a, b].map(site => gzipSync(site.files.get(path)).length);
      // Time is diagnostic. Gate on deterministic request count, asset
      // bytes and HTML payload instead of noisy CI runner wall-clock time.
      report.pages[path] = {
        gzipBytes: sizes, loadMs: [before[path].loadMs, after[path].loadMs],
        requests: [before[path].requests, after[path].requests],
      };
      if (sizes[1] > sizes[0] * 1.05 + 100) failures.add(path + ' gzip bytes ' + sizes.join(' -> '));
      for (const key of Object.keys(before[path])) {
        if (key !== 'loadMs') compare(path + ' ' + key, before[path][key], after[path][key]);
      }
    }
    console.log(`${a.pages.length} → ${b.pages.length} pages, ${before['/'].posts.length} → ${after['/'].posts.length} posts, ${a.files.size - a.pages.length} non-HTML files`);
  } finally { await browser.close(); }
}

function imageDiff(file, retryable = false) {
  const [a, b] = ['before', 'after'].map(dir => PNG.sync.read(readFileSync(join(out, dir, file))));
  const width = Math.max(a.width, b.width), height = Math.max(a.height, b.height);
  const pad = img => {
    if (img.width === width && img.height === height) return img.data;
    const padded = new PNG({ width, height, fill: true });
    PNG.bitblt(img, padded, 0, 0, img.width, img.height, 0, 0);
    return padded.data;
  };
  const diff = new PNG({ width, height });
  const changed = pixelmatch(pad(a), pad(b), diff.data, width, height, { threshold: 0, includeAA: true });
  writeFileSync(join(out, 'diff', file), PNG.sync.write(diff));
  report.screenshots[file] = changed;
  if (changed || a.height !== b.height || a.width !== b.width) {
    if (retryable) return true;
    const rows = new Set();
    for (let i = 0; i < diff.data.length; i += 4) {
      if (diff.data[i] === 255 && diff.data[i + 1] === 0) rows.add(Math.floor(i / (4 * width)));
    }
    console.error(file, 'Affected rows:', [...rows].slice(0, 40).join(','));
    failures.add(`${file} ${changed} pixels differ, ${a.width}×${a.height} → ${b.width}×${b.height}`);
  }
}

const a = await serve(original), b = await serve(candidate);
try {
  await verifyPages(a, b);
  console.log('Total gzipped HTML bytes:', [0, 1].map(i =>
    Object.values(report.pages).reduce((n, page) => n + page.gzipBytes[i], 0)).join(' → '));
  await capture(a.origin, join(out, 'before'), setupPage);
  await capture(b.origin, join(out, 'after'), setupPage);
  const screenshots = readdirSync(join(out, 'before')).filter(name => name.endsWith('.png'));
  compare('Screenshot count', 60, screenshots.length);
  // Chromium occasionally rasterizes text differently between processes.
  // Retry only identical exports and still require an exact pixel match.
  const identical = a.files.size === b.files.size &&
    [...a.files].every(([path, bytes]) => b.files.get(path)?.equals(bytes));
  const retry = new Set(screenshots.filter(file => imageDiff(file, identical)));
  if (retry.size) {
    console.log('Recapturing identical exports once:', [...retry]);
    await capture(a.origin, join(out, 'before'), setupPage, retry);
    await capture(b.origin, join(out, 'after'), setupPage, retry);
    for (const file of retry) imageDiff(file);
  }
  console.log(`${screenshots.length} screenshot pairs, ${Object.values(report.screenshots).filter(Boolean).length} with pixel changes`);
} finally {
  a.server.close();
  b.server.close();
  writeFileSync(join(out, 'report.json'), JSON.stringify({ ...report, failures: [...failures] }, null, 2));
  for (const error of failures) console.error(error);
  if (failures.size) process.exitCode = 1;
}
