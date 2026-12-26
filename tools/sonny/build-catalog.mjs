// Builds sonny/catalog.json from the official Sonny Angel product pages.
// Usage: node build-catalog.mjs            (downloads the pages)
//        node build-catalog.mjs <folder>   (reads saved <page>.html files instead)
// Rules: figures already in the catalog are never removed and never change id,
// so nothing in a saved collection can disappear.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../../sonny/catalog.json');
const ov = JSON.parse(fs.readFileSync(path.join(here, 'overrides.json'), 'utf8'));
const E = 'https://www.sonnyangel.com/renewal/en/';
const PAGES = {
  regular: 'https://www.sonnyangel.com/en/products/',
  limited: E + 'products/mini-figure-limited/',
  hippers: E + 'products/mini-figure-hippers/',
  gift: E + 'products/mini-figure-gift/',
  artist: E + 'products/artist-collection/',
  master: E + 'master-collection/',
  others: E + 'products/others/',
};
const UP = 'https://www.sonnyangel.com/renewal/wp-content/uploads/';

const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const text = s => s.replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&(\w+);/g, (m, n) => named[n] ?? m).replace(/\s+/g, ' ').replace(/[‘’]/g, "'").trim();
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rel = u => { const i = u.indexOf('/uploads/'); return i < 0 || !/^https:\/\/www\.sonnyangel\.com\//.test(u) ? '' : u.slice(i + 9); };
const fix = (map, k) => map[k] ?? map[k.replace(/'/g, '’')] ?? k;

function parse(html) {
  const out = []; let cur = null;
  const re = /<h2[^>]*>([\s\S]*?)<\/h2>|<a\s([^>]*fg-thumb[^>]*)>\s*<img([^>]*)>/g;
  for (let m; (m = re.exec(html));) {
    if (m[1] !== undefined) { const t = text(m[1]); if (t) out.push(cur = { h: t, figs: [] }); continue; }
    if (!cur) continue;
    const at = (s, n) => (s.match(new RegExp(`${n}="([^"]*)"`)) || [])[1] || '';
    const img = rel(at(m[2], 'href'));
    if (img) cur.figs.push({ name: text(at(m[2], 'data-caption-title')), img, th: rel(at(m[3], 'data-src-fg')) });
  }
  return out.filter(s => s.figs.length);
}

function seriesMeta(h, cat, figs) {
  let year = null, older = false, name = h;
  const m = name.match(/\s*\(\s*(~?)\s*(20\d\d)\s*\)\s*$/);
  if (m) { name = name.slice(0, m.index).trim(); older = !!m[1]; year = +m[2]; }
  name = fix(ov.seriesNames, name);
  if (older) { name += ` (until ${year})`; }
  const y2 = name.match(/\b(20\d\d)$/);
  if (!year && y2) year = +y2[1];
  if (!older && ov.years[name]) year = ov.years[name];
  // Newer uploads are filed by release year; the 2018 to 2019 folders are a bulk import.
  if (!year && cat !== 'regular') { const f = +figs[0].img.slice(0, 4); if (f >= 2020) year = f; }
  return { name, year, older };
}

async function load(k, dir) {
  if (dir) return fs.readFileSync(path.join(dir, k + '.html'), 'utf8');
  const r = await fetch(PAGES[k], { headers: { 'user-agent': 'Mozilla/5.0 (personal collection tracker; weekly check)' } });
  if (!r.ok) throw new Error(`${k}: HTTP ${r.status}`);
  return r.text();
}

const dir = process.argv[2];
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { series: [] };
// Optional last value in an overrides entry: a number (left-right position) or { lucky, box, pos, was }.
// was = the name a figure had before a rename, so its id (and saved collections) stay the same.
// box = [center x, top y, width, picture width/height] cuts one figure out of a group picture.
function extra(o) {
  if (typeof o === 'number') o = { pos: o };
  const out = {};
  if (o?.pos) out.pos = o.pos;
  if (o?.lucky) out.lucky = 1;
  if (o?.box) { const [cx, top, w, a] = o.box, r = n => Math.round(n * 10) / 10, left = Math.min(1 - w, Math.max(0, cx - w / 2)); out.box = [r(-left / w * 100), r(-top / (w * 1.25 * a) * 100), r(100 / w)]; }
  return out;
}
const rare = (id, name, img, o) => { const e = extra(o); return { id: `secret:${id}:${slug(o?.was || name)}`, name, img: img || '', th: '', ...(e.lucky ? {} : { secret: 1 }), ...e }; };
const fresh = [];
for (const cat of Object.keys(PAGES)) {
  const found = parse(await load(cat, dir));
  if (!found.length) throw new Error(`No series found on the ${cat} page. Its layout may have changed; catalog left as is.`);
  for (const s of found) fresh.push({ cat, ...seriesMeta(s.h, cat, s.figs), figs: s.figs });
}
// Same series name twice (yearly reissues): add the year so they stay apart.
const count = {}; fresh.forEach(s => count[s.name] = (count[s.name] || 0) + 1);
fresh.forEach(s => { if (count[s.name] > 1) s.name += ' ' + (s.year || (s.cat === 'others' ? '(Other)' : '(earlier)')); });

const oldFig = new Map(); old.series.forEach(s => s.figs.forEach(f => oldFig.set(f.id, f)));
const used = new Set(), series = [];
for (const s of fresh) {
  const id = ov.seriesIds?.[s.name] || slug(s.name), prev = old.series.find(o => o.id === id);
  const figs = s.figs.map((f, i) => {
    const name = fix(ov.figureNames, f.name) || ov.namesByImage?.[path.basename(f.img).replace(/\.\w+$/, '')] || `Figure ${i + 1}`;
    const known = prev?.figs.find(p => !p.secret && !p.lucky && p.name === name && !used.has(p.id));
    let fid = known?.id ?? f.img.replace(/\.\w+$/, '');
    if (used.has(fid)) fid += '~' + id;
    while (used.has(fid)) fid += '+';
    used.add(fid);
    return { id: fid, name, img: f.img, th: f.th };
  });
  for (const e of ov.secrets[s.name] || []) { const f = rare(id, ...e); used.add(f.id); figs.push(f); }
  series.push({ id, name: s.name, cat: s.cat, year: s.year, ...(s.older ? { older: 1 } : {}), figs });
}
for (const s of ov.extraSeries || []) {
  const id = slug(s.name); if (series.some(x => x.id === id)) { console.warn('Already listed:', s.name); continue; }
  const figs = [...s.figs.map(([name, img, o]) => ({ id: `extra:${id}:${slug(name)}`, name, img: img || '', th: '', ...extra(o) })), ...s.secrets.map(e => rare(id, ...e))];
  figs.forEach(f => used.add(f.id)); series.push({ id, name: s.name, cat: s.cat, year: s.year, figs });
}
// Keep anything the official site has since taken down.
for (const o of old.series) {
  const left = o.figs.filter(f => !used.has(f.id));
  if (!left.length) continue;
  const home = series.find(s => s.id === o.id);
  if (home) home.figs.push(...left); else series.push({ ...o, figs: left });
}
for (const n of Object.keys(ov.secrets)) if (!series.some(s => s.name === n)) console.warn('Secrets listed for unknown series:', n);

const total = series.reduce((n, s) => n + s.figs.length, 0);
const body = { base: UP, series };
const same = JSON.stringify({ base: old.base, series: old.series }) === JSON.stringify(body);
if (!same) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), ...body }));
}
console.log(`${series.length} series, ${total} figures, ${same ? 'no changes' : 'catalog updated'}`);
