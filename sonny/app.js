'use strict';
const API = (window.SONNY_API || '').replace(/\/+$/, '');
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), sheet = $('#sheet'), fx = $('#fx'), toastEl = $('#toast');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const bow = (c = '') => `<svg class="bow ${c}" aria-hidden="true"><use href="#bow"/></svg>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* ---------- Data ---------- */
// items[figureId] = { o: owned count, w: wishlist, i: ISO pick, d: date added, t: last change }
// custom[id] = { name, series, secret, img, t, x: deleted }
let state = read('sonny.state', null) || { items: {}, custom: {} };
let session = read('sonny.session', null);
let prefs = { view: 'grid', sort: 'new', only: 'all', cat: 'all', bsort: 'new', iso: 'all', ...read('sonny.prefs', {}) };
let dirty = read('sonny.dirty', false);
let base = '', series = [], figs = new Map(), seriesById = new Map();
let catalogRaw = { base: '', series: [] };
const CATS = { regular: 'Regular', limited: 'Limited', hippers: 'Hippers', gift: 'Gift', artist: 'Artist', master: 'Master', others: 'Other' };

function index() {
  base = catalogRaw.base; figs = new Map(); seriesById = new Map();
  series = catalogRaw.series.map((s, n) => ({ ...s, n, figs: [...s.figs] }));
  for (const s of series) seriesById.set(s.id, s);
  const mine = Object.entries(state.custom).filter(([, c]) => !c.x);
  for (const [id, c] of mine) {
    let s = seriesById.get(c.series);
    if (!s) { s = seriesById.get('my-own') || { id: 'my-own', name: 'My own additions', cat: 'others', year: null, n: -1, figs: [], own: 1 }; if (!seriesById.has('my-own')) { seriesById.set('my-own', s); series.push(s); } }
    s.figs.push({ id, name: c.name, secret: c.secret ? 1 : 0, own: c.img || '', custom: 1 });
  }
  for (const s of series) for (const f of s.figs) { f.s = s; figs.set(f.id, f); }
}
const it = id => state.items[id] || {};
const own = f => it(f.id).o || 0;
const kind = f => f.lucky ? 'Lucky' : !f.secret ? '' : /\brobby\b/i.test(f.name) ? 'Robby' : 'Secret';
const rarity = f => kind(f) === 'Robby' ? 'Robby Angel' : kind(f) ? kind(f) : f.s.cat === 'limited' ? 'Limited edition' : f.s.cat === 'artist' ? 'Artist Collection' : f.s.cat === 'master' ? 'Master Collection' : f.s.cat === 'gift' ? 'Gift figure' : 'Regular';
const rarityRank = f => kind(f) ? ['Secret', 'Robby', 'Lucky'].indexOf(kind(f)) - 3 : ['master', 'artist', 'limited', 'gift', 'hippers', 'others', 'regular'].indexOf(f.s.cat) + 1;
function prog(s) {
  const main = s.figs.filter(f => !kind(f)), sec = s.figs.filter(kind);
  const have = main.filter(own).length, haveSec = sec.filter(own).length;
  return { have, total: main.length, haveSec, sec: sec.length, any: have + haveSec > 0, done: main.length > 0 && have === main.length };
}
function save() {
  dirty = true; write('sonny.dirty', true);
  if (!write('sonny.state', state)) toast('This phone is out of storage, so that may not save.');
  clearTimeout(save.t); save.t = setTimeout(sync, 700);
}
function change(id, patch) {
  const before = { ...it(id) }, now = Math.max(Date.now(), (before.t || 0) + 1);
  const next = { ...before, ...patch, t: now };
  if (!before.o && next.o) { next.d = now; next.w = 0; next.i = 0; }
  state.items[id] = next; save(); return before;
}
function setOwned(f, n, celebrate = true) {
  const was = own(f), doneBefore = prog(f.s).done;
  const before = change(f.id, { o: Math.max(0, n) });
  if (n > was) {
    const p = prog(f.s);
    if (celebrate) party(!doneBefore && p.done && p.total > 1 ? `${f.s.name} complete!` : '');
    toast(was ? `${f.name}: you have ${n}` : `${f.name} added`, () => { change(f.id, { o: before.o || 0, w: before.w || 0, i: before.i || 0, d: before.d }); refresh(); });
  }
}
function merge(a, b) {
  const out = { items: { ...a.items }, custom: { ...a.custom } };
  for (const k of ['items', 'custom']) for (const [id, v] of Object.entries(b[k] || {})) if (!out[k][id] || (v.t || 0) > (out[k][id].t || 0)) out[k][id] = v;
  return out;
}

/* ---------- Account ---------- */
async function call(path, body, auth = true) {
  let r;
  try { r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth && session ? { authorization: 'Bearer ' + session.token } : {}) }, body: JSON.stringify(body || {}) }); }
  catch { throw Object.assign(new Error("Can't connect right now. Check your internet and try again."), { offline: true }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && auth && session) { session = null; write('sonny.session', null); closeSheet(); render(); }
    throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { status: r.status });
  }
  return j;
}
let syncing = false;
async function sync() {
  if (!API || !session || syncing) return;
  syncing = true;
  try {
    dirty = false;
    const r = await call('/sync', { state });
    const before = JSON.stringify(state);
    state = merge(state, r.state); write('sonny.state', state); write('sonny.dirty', dirty);
    if (JSON.stringify(state) !== before) { index(); if (!sheet.open) refresh(); }
  } catch { dirty = true; write('sonny.dirty', true); }
  finally { syncing = false; if (dirty && navigator.onLine) { clearTimeout(save.t); save.t = setTimeout(sync, 15000); } }
}
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// The password itself never leaves the phone; a slow, salted key made from it does.
async function stretch(user, pass) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('sonny-angels:' + user.trim().toLowerCase()), iterations: 400000 }, k, 256));
}
function signedIn(r) { session = { token: r.token, user: r.user, face: r.face }; write('sonny.session', session); history.replaceState(null, '', '#/collection'); ui.route = 'collection/'; render('in-u'); sync(); }
const hasFace = () => !!(window.PublicKeyCredential && navigator.credentials);
async function faceSetup() {
  const o = await call('/passkey/start', { for: 'add' });
  const c = await navigator.credentials.create({ publicKey: { challenge: unb64(o.challenge), rp: { id: location.hostname, name: "Madeleine's Angels" }, user: { id: unb64(o.userId), name: session.user, displayName: session.user }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, timeout: 90000 } });
  await call('/passkey/add', { id: c.id, clientData: b64(c.response.clientDataJSON), authData: b64(c.response.getAuthenticatorData()), key: b64(c.response.getPublicKey()), alg: c.response.getPublicKeyAlgorithm() });
  session.face = true; write('sonny.session', session);
}
async function faceLogin() {
  const o = await call('/passkey/start', { for: 'login' }, false);
  const c = await navigator.credentials.get({ publicKey: { challenge: unb64(o.challenge), rpId: location.hostname, userVerification: 'required', timeout: 90000 } });
  signedIn(await call('/passkey/login', { id: c.id, clientData: b64(c.response.clientDataJSON), authData: b64(c.response.authenticatorData), sig: b64(c.response.signature) }, false));
}

/* ---------- Pieces ---------- */
const bad = new Set(); // picture addresses that failed, so they are not retried on every update
function pic(f, big) {
  let img = '';
  if (f.own) img = `<img class="own" src="${esc(f.own)}" alt="">`;
  else if (f.img) {
    const abs = /^https:/.test(f.img), full = abs ? f.img : base + f.img, thumb = f.th && base + f.th, src = big || !thumb || bad.has(thumb) ? full : thumb;
    const style = f.box ? `left:${+f.box[0]}%;top:${+f.box[1]}%;width:${+f.box[2]}%` : f.pos ? `object-position:${+f.pos}% 50%` : '';
    if (!bad.has(src)) img = `<img class="${f.box ? 'crop' : f.id.startsWith('secret:') ? 'pair' : ''}" ${style ? `style="${style}"` : ''} src="${esc(src)}" data-full="${esc(full)}" alt="" ${big ? '' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
  }
  const n = own(f);
  return `<span class="pic">${img || bow('none')}${kind(f) ? `<span class="badge">${kind(f)}</span>` : ''}${n > 1 ? `<span class="qty">x${n}</span>` : ''}</span>`;
}
const tile = (f, { sr = true, dim = false, quick = false } = {}) => `<div class="fig ${dim && !own(f) ? 'no' : ''}" data-id="${esc(f.id)}"><button class="open" data-act="fig" data-id="${esc(f.id)}">${pic(f)}<span class="nm">${esc(f.name)}</span>${sr ? `<span class="sr">${esc(f.s.name)}</span>` : ''}</button>${quick && !own(f) ? `<button class="quick" data-act="got" data-id="${esc(f.id)}" aria-label="Add ${esc(f.name)} to my collection"><span>${ic('plus')}</span></button>` : ''}</div>`;
const line = (f, add) => `<div class="li"><button class="open" data-act="fig" data-id="${esc(f.id)}">${pic(f)}<span><span class="nm">${esc(f.name)}</span><span class="sr">${esc(f.s.name)}${kind(f) ? ', ' + kind(f).toLowerCase() : ''}${own(f) ? `, you have ${own(f)}` : ''}</span></span></button>${add ? `<button class="iconbtn" data-act="got" data-id="${esc(f.id)}" aria-label="Add ${esc(f.name)}">${ic('plus')}</button>` : ''}</div>`;
// Progress looks like beading lace: one slot per figure, with satin ribbon woven through the ones she has.
function lacebar(p) {
  const n = p.total || 1, w = 17, W = Math.max(n * w + 28, 232);
  let s = '';
  for (let k = 0; k < n; k++) s += k < p.have ? `<g class="rib" style="--k:${k}"><rect x="${k * w + 1}" y="5.500" width="15" height="9" rx="2.800" fill="#f5aabd"/><rect x="${k * w + 3}" y="7" width="11" height="1.800" rx=".9" fill="#fff" opacity=".55"/></g>` : `<rect x="${k * w + 2}" y="7" width="13" height="6" rx="3" fill="#fff" stroke="#efcdd6" stroke-width="1.400"/>`;
  return `<svg class="lacebar" viewBox="0 0 ${W} 20" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${s}${p.done ? `<use href="#bow" x="${n * w - 1}" y="-1" width="27" height="22"/>` : ''}</svg>`;
}
const count = p => `${p.have} of ${p.total}${p.sec ? `, ${p.haveSec}/${p.sec} rare` : ''}`;
const scard = s => { const p = prog(s), face = s.figs.find(own) || s.figs[0]; return `<button class="card scard" data-act="series" data-id="${esc(s.id)}">${pic(face)}<span><span class="shead"><b>${esc(s.name)}</b></span><span class="meta">${s.year ? s.year + ', ' : ''}${count(p)}</span>${lacebar(p)}</span></button>`; };
const seg = (key, opts) => { const at = Math.max(0, opts.findIndex(o => o[0] === prefs[key])); return `<div class="seg" style="--n:${opts.length};--at:${at}" role="group"><i></i>${opts.map(o => `<button data-act="pref" data-key="${key}" data-val="${o[0]}" aria-pressed="${prefs[key] === o[0]}">${o[1]}</button>`).join('')}</div>`; };
const pick = (key, label, opts) => `<label class="pick"><select data-pref="${key}" aria-label="${label}">${opts.map(o => `<option value="${o[0]}" ${prefs[key] === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
const empty = (h, p, btn = '') => `<div class="empty">${bow()}<h2>${h}</h2><p>${p}</p>${btn}</div>`;
const byYear = (a, b) => (b.year || 0) - (a.year || 0) || a.n - b.n;
const byName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true });

/* ---------- Screens ---------- */
const TABS = [['collection', 'Collection'], ['browse', 'Browse'], null, ['iso', 'ISO'], ['wishlist', 'Wishlist']];
const screens = {
  collection() {
    const mine = [...figs.values()].filter(own), copies = mine.reduce((n, f) => n + own(f), 0);
    if (!mine.length) return empty('Your shelf is ready', 'Add your first Sonny Angel and it will show up here.', '<button class="btn" data-act="add">Add an angel</button>');
    const done = series.filter(s => prog(s).done && !s.own).length;
    const doubles = mine.filter(f => own(f) > 1).length;
    let list = mine.filter(f => prefs.only === 'all' || (prefs.only === 'doubles' ? own(f) > 1 : kind(f)));
    list.sort({ new: (a, b) => (it(b.id).d || 0) - (it(a.id).d || 0), old: (a, b) => (it(a.id).d || 0) - (it(b.id).d || 0), name: byName, series: (a, b) => byName(a.s, b.s) || byName(a, b), rare: (a, b) => rarityRank(a) - rarityRank(b) || byName(a, b), year: (a, b) => byYear(a.s, b.s) }[prefs.sort]);
    let body;
    if (!list.length) body = empty(prefs.only === 'doubles' ? 'No doubles' : 'No rare ones yet', prefs.only === 'doubles' ? 'When you have more than one of an angel, it shows here for trading.' : 'Your secret, Robby, and lucky figures will show here.');
    else if (prefs.view === 'grid') body = `<div class="grid">${list.map(f => tile(f)).join('')}</div>`;
    else if (prefs.view === 'list') body = `<div class="list">${list.map(f => line(f)).join('')}</div>`;
    else {
      const g = new Map(); list.forEach(f => g.set(f.s, [...(g.get(f.s) || []), f]));
      body = [...g].map(([s, fs]) => `<section class="shelf"><div class="shead"><button data-act="series" data-id="${esc(s.id)}">${esc(s.name)}</button><small>${count(prog(s))}</small></div><div class="grid">${fs.map(f => tile(f, { sr: false })).join('')}</div></section>`).join('');
    }
    return `<div class="sum"><span class="num">${mine.length}</span><p><b>${mine.length === 1 ? 'angel' : 'different angels'}</b><br>${plural(copies, 'figure')} in all, ${plural(done, 'full series').replace('seriess', 'series')}</p></div>
      <div class="chips">${[['all', 'All'], ['doubles', `Doubles${doubles ? ' ' + doubles : ''}`], ['secret', 'Rare']].map(o => `<button class="chip" data-act="pref" data-key="only" data-val="${o[0]}" aria-pressed="${prefs.only === o[0]}">${o[1]}</button>`).join('')}</div>
      <div class="row">${seg('view', [['grid', 'Grid'], ['series', 'Series'], ['list', 'List']])}${pick('sort', 'Sort by', [['new', 'Newest added'], ['old', 'Oldest added'], ['name', 'Name'], ['series', 'Series'], ['rare', 'Rarity'], ['year', 'Release year']])}</div>${body}`;
  },
  browse() {
    return `<input class="field" type="search" id="q" placeholder="Search angels or series" aria-label="Search angels or series" autocomplete="off" value="${esc(ui.q)}">
      <div class="chips">${[['all', 'All'], ...Object.entries(CATS)].map(o => `<button class="chip" data-act="pref" data-key="cat" data-val="${o[0]}" aria-pressed="${prefs.cat === o[0]}">${o[1]}</button>`).join('')}</div>
      <div id="found">${found()}</div>`;
  },
  iso() {
    const head = `<div class="row">${seg('iso', [['all', 'All missing'], ['picked', 'My picks']])}</div><button class="btn wide" data-act="add">I opened one</button><div style="height:16px"></div>`;
    if (prefs.iso === 'picked') {
      const l = [...figs.values()].filter(f => it(f.id).i && !own(f)).sort((a, b) => (it(b.id).t || 0) - (it(a.id).t || 0));
      return head + (l.length ? `<div class="grid">${l.map(f => tile(f, { quick: true })).join('')}</div>` : empty('No picks yet', 'Open any angel and turn on "In search of" to hunt for it here.', '<button class="btn plain" data-act="tab" data-id="browse">Browse series</button>'));
    }
    const l = series.filter(s => !s.own).map(s => [s, prog(s)]).filter(([, p]) => p.any && (p.have < p.total || p.haveSec < p.sec)).sort((a, b) => a[1].done - b[1].done || (a[1].total - a[1].have) - (b[1].total - b[1].have) || byYear(a[0], b[0]));
    if (!l.length) return head + empty('Nothing missing', 'Once you own an angel from a series, the ones you still need appear here.');
    return head + l.map(([s, p]) => `<section class="card"><div class="shead"><b><button data-act="series" data-id="${esc(s.id)}" style="padding:4px 0;font-weight:600;text-align:left">${esc(s.name)}</button></b><small>${count(p)}</small></div>${lacebar(p)}<div class="strip">${s.figs.filter(f => !own(f)).map(f => tile(f, { sr: false, quick: true })).join('')}</div></section>`).join('');
  },
  wishlist() {
    const l = [...figs.values()].filter(f => it(f.id).w).sort((a, b) => (it(b.id).t || 0) - (it(a.id).t || 0));
    if (!l.length) return empty('Make a wish', 'Browse the series and tap the ones you love to add them here.', '<button class="btn" data-act="tab" data-id="browse">Browse series</button>');
    return `<p class="note" style="margin-bottom:14px">${plural(l.length, 'angel')} you'd love to have</p><div class="grid">${l.map(f => tile(f, { quick: true })).join('')}</div>`;
  },
  series(id) {
    const s = seriesById.get(id); if (!s) return empty('Series not found', 'It may have been renamed.', '<button class="btn" data-act="tab" data-id="browse">Browse series</button>');
    const p = prog(s);
    return `<div class="card"><div class="shead"><b>${p.done ? 'Complete!' : p.any ? `${p.total - p.have} to go` : 'Not started yet'}</b><small>${count(p)}</small></div>${lacebar(p)}<p class="meta" style="margin-top:6px">${CATS[s.cat]}${s.year ? `, ${s.older ? 'retired around' : 'released'} ${s.year}` : ''}</p></div>
      ${[['', ''], ['Secret', 'Secret'], ['Robby', 'Robby Angel'], ['Lucky', 'Lucky']].map(([k, label]) => { const l = s.figs.filter(f => kind(f) === k); return l.length ? `${label ? `<h2 class="part">${label}</h2>` : ''}<div class="grid">${l.map(f => tile(f, { sr: false, dim: true, quick: true })).join('')}</div>` : ''; }).join('')}
      <p class="foot"><button class="link" data-act="custom" data-id="${esc(s.id)}">Is one missing? Add it yourself</button></p>`;
  },
};
function search(q, max = 60) {
  const words = q.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean);
  const key = f => f.key ||= `${f.name} ${f.s.name} ${f.s.year || ''} ${kind(f)}`.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const hits = [...figs.values()].filter(f => words.every(w => key(f).includes(w)));
  const first = f => f.name.toLowerCase().startsWith(words[0]) ? 0 : f.name.toLowerCase().includes(words[0]) ? 1 : 2;
  return hits.sort((a, b) => first(a) - first(b) || byYear(a.s, b.s)).slice(0, max);
}
function found() {
  if (ui.q.trim()) {
    const l = search(ui.q).filter(f => prefs.cat === 'all' || f.s.cat === prefs.cat);
    return l.length ? `<div class="grid">${l.map(f => tile(f, { dim: false, quick: true })).join('')}</div>` : empty('No match', 'Try a shorter word, or add it yourself.', '<button class="btn plain" data-act="custom">Add my own</button>');
  }
  const l = series.filter(s => prefs.cat === 'all' || s.cat === prefs.cat);
  l.sort({ new: byYear, name: byName, most: (a, b) => { const x = prog(a), y = prog(b); return y.have / (y.total || 1) - x.have / (x.total || 1) || byYear(a, b); } }[prefs.bsort]);
  return `<div class="row" style="justify-content:space-between"><span class="note">${plural(l.length, 'series').replace('seriess', 'series')}</span>${pick('bsort', 'Sort series', [['new', 'Newest first'], ['name', 'A to Z'], ['most', 'Most complete']])}</div>${l.map(scard).join('')}`;
}

// Updates a part of the page in place: only what changed is touched, so pictures don't reload and scrolling stays put.
const keyOf = n => n.nodeType === 1 ? n.dataset.key2 || (n.dataset.id ? n.className.split(' ')[0] + n.dataset.act + n.dataset.id : n.id) : '';
function morph(old, now) {
  if (old.nodeType !== now.nodeType || old.nodeName !== now.nodeName) { old.replaceWith(now); return; }
  if (old.nodeType !== 1) { if (old.nodeValue !== now.nodeValue) old.nodeValue = now.nodeValue; return; }
  for (const a of [...old.attributes]) if (!now.hasAttribute(a.name)) old.removeAttribute(a.name);
  for (const a of now.attributes) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
  if (old.nodeName === 'SELECT' || old.nodeName === 'INPUT') { if (old.nodeName === 'SELECT') { if (old.innerHTML !== now.innerHTML) old.innerHTML = now.innerHTML; } return; }
  kids(old, now);
}
function kids(old, now) {
  const keyed = new Map(); for (const c of old.childNodes) { const k = keyOf(c); if (k) keyed.set(k, c); }
  let at = old.firstChild;
  for (const n of [...now.childNodes]) {
    const k = keyOf(n), hit = k ? keyed.get(k) : at && !keyOf(at) && at.nodeName === n.nodeName ? at : null;
    if (hit) { if (hit === at) at = at.nextSibling; else old.insertBefore(hit, at); morph(hit, n); }
    else old.insertBefore(n, at);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
}
function put(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }

const ui = { q: '', tab: 'collection', scroll: {}, route: '' };
const route = () => { const m = location.hash.match(/^#\/(\w+)(?:\/(.+))?$/); return m && screens[m[1]] ? [m[1], m[2] ? decodeURIComponent(m[2]) : ''] : ['collection', '']; };
function render(anim = '') {
  stale = false;
  if (API && !session) { ui.route = ''; return login(); }
  const [name, arg] = route(), tab = name === 'series' ? ui.tab : name; ui.tab = tab;
  const title = name === 'series' ? (seriesById.get(arg)?.name || 'Series') : name === 'collection' ? "Madeleine's Angels" : name === 'iso' ? 'In search of' : TABS.find(t => t && t[0] === name)[1];
  const at = TABS.findIndex(t => t && t[0] === tab);
  if (!$('nav.tabs')) app.innerHTML = `<header class="top"></header><main></main><nav class="tabs" aria-label="Main"><span class="marker">${bow()}</span>${TABS.map(t => t ? `<button class="tab" data-act="tab" data-id="${t[0]}">${ic(t[0])}${t[1]}</button>` : `<button class="addbtn" data-act="add" aria-label="Add an angel">${ic('plus')}</button>`).join('')}</nav>`;
  put($('header.top'), `${name === 'series' ? `<button class="iconbtn" data-act="back" aria-label="Back">${ic('back')}</button>` : ''}<h1 class="${title.length > 19 ? 'long' : ''}">${esc(title)}</h1><button class="iconbtn" data-act="me" aria-label="My account">${ic('user')}</button>`);
  $('.marker').style.transform = `translateX(${at * 100}%)`;
  document.querySelectorAll('nav .tab').forEach(b => b.dataset.id === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const main = $('main'), here = name + '/' + arg;
  if (anim || main.dataset.at !== here) { main.innerHTML = screens[name](arg); main.dataset.at = here; }
  else put(main, screens[name](arg));
  if (anim) { main.className = ''; void main.offsetWidth; main.className = anim + ' grow'; }
}
var stale = false; // with a sheet open, the page behind waits and updates once when the sheet closes
const refresh = () => { if (sheet.open) stale = true; else render(); };
addEventListener('hashchange', () => {
  const [n, a] = route(), key = n + '/' + a, was = ui.route || 'collection/';
  const idx = r => TABS.findIndex(t => t && r.startsWith(t[0] + '/'));
  const anim = n === 'series' ? 'in-r' : was.startsWith('series/') ? 'in-l' : idx(key) >= idx(was) ? 'in-r' : 'in-l';
  closeSheet(); render(anim); ui.route = key; scrollTo(0, was.startsWith('series/') || n !== 'series' ? ui.scroll[key] || 0 : 0);
});
addEventListener('scroll', () => { if (ui.route) ui.scroll[ui.route] = scrollY; }, { passive: true });

/* ---------- Sheets ---------- */
const layer = on => { for (const el of [fx, toastEl]) (on ? sheet : document.body).append(el); }; // stay above an open dialog
function openSheet(html, tall) { sheet.classList.toggle('tall', !!tall); document.documentElement.classList.add('still'); clearTimeout(closeSheet.t); sheet.classList.remove('out'); sheet.innerHTML = `<div class="sheet">${html}</div>`; layer(true); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function closeSheet() { if (!sheet.open || sheet.classList.contains('out')) return; sheet.classList.add('out'); closeSheet.t = setTimeout(() => { layer(false); document.documentElement.classList.remove('still'); sheet.close(); sheet.classList.remove('out'); sheet.innerHTML = ''; if (stale) { stale = false; render(); } }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200); }
const setSheet = html => put($('.sheet', sheet), html);
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
const sheetTop = t => `<div class="sheettop"><h2>${t}</h2><button class="iconbtn" data-act="close" aria-label="Close">${ic('close')}</button></div>`;

function figSheet(id, again) {
  const f = figs.get(id); if (!f) return;
  const n = own(f), x = it(id);
  const html = `${sheetTop('')}<div class="hero">${pic(f, true)}</div><div class="center"><h2>${esc(f.name)}</h2><button class="link" data-act="series" data-id="${esc(f.s.id)}">${esc(f.s.name)}</button></div>
    <div class="facts"><span>${rarity(f)}</span>${f.s.year ? `<span>${f.s.year}</span>` : ''}${n && x.d ? `<span>Added ${new Date(x.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>` : ''}</div>
    ${n ? `<div class="step"><button class="iconbtn" data-act="less" data-id="${esc(id)}" aria-label="One fewer">${ic('minus')}</button><b aria-live="polite">You have ${n}</b><button class="iconbtn" data-act="more" data-id="${esc(id)}" aria-label="One more">${ic('plus')}</button></div>` : `<button class="btn wide" data-act="more" data-id="${esc(id)}" style="margin-bottom:12px">Add to my collection</button>`}
    <button class="toggle" role="switch" aria-checked="${!!x.w}" data-act="flip" data-key="w" data-id="${esc(id)}">Wishlist<span class="sw"></span></button>
    ${n ? '' : `<button class="toggle" role="switch" aria-checked="${!!x.i}" data-act="flip" data-key="i" data-id="${esc(id)}">In search of (ISO)<span class="sw"></span></button>`}
    ${f.custom ? `<p class="center"><button class="link" data-act="delcustom" data-id="${esc(id)}">Delete this one I added</button></p>` : ''}`;
  again ? setSheet(html) : openSheet(html);
}
function addSheet(mode = 'find') {
  prefs.add = mode;
  const tabs = seg('add', [['find', 'Search'], ['photo', 'Photo'], ['own', 'My own']]).replaceAll('data-act="pref"', 'data-act="addmode"');
  const bodies = {
    find: () => `<input class="field" type="search" id="aq" placeholder="Which one did you get?" aria-label="Search for an angel" autocomplete="off"><div class="results" id="ares">${addResults('')}</div>`,
    photo: () => !API ? `<div class="empty">${bow()}<h2>Photos aren't on yet</h2><p>They turn on once the account server is connected. Search works right now.</p></div>` : `<div id="photo"><p class="note" style="margin:16px 0">Take a clear photo of one angel or a whole group. You can choose several photos, and you check every match before it's added.</p><label class="btn wide">${ic('camera')}Choose or take photos<input type="file" id="shots" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label></div>`,
    own: () => customForm(''),
  };
  const html = `${sheetTop('Add an angel')}<div id="addtabs">${tabs}</div><div id="addbody">${bodies[mode]()}</div>`;
  sheet.open && $('#addbody') ? ($('#addbody').innerHTML = bodies[mode](), put($('#addtabs'), tabs), sheet.scrollTop = 0) : openSheet(html, true);
}
function addResults(q) {
  if (q.trim()) { const l = search(q, 40); return l.length ? `<div class="list">${l.map(f => line(f, true)).join('')}</div>` : `<div class="empty"><p>No match for that. Try the headpiece, like "rabbit", or add your own.</p></div>`; }
  const started = series.filter(s => prog(s).any).sort(byYear), rest = series.filter(s => !prog(s).any).sort(byYear);
  return `<p class="note" style="margin-bottom:10px">Or pick the series you opened</p>${[...started, ...rest].slice(0, 24).map(scard).join('')}`;
}
const customForm = sid => `<form class="form" id="customform"><label>Name<input class="field" name="name" required maxlength="60" autocomplete="off"></label><label>Series<span class="pick"><select name="series"><option value="">Not in a series</option>${[...series].filter(s => !s.own).sort(byName).map(s => `<option value="${esc(s.id)}" ${s.id === sid ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></span></label><button type="button" class="toggle" role="switch" aria-checked="false" data-act="sw">Secret figure<span class="sw"></span></button><button type="button" class="toggle" role="switch" aria-checked="true" data-act="sw">I have it already<span class="sw"></span></button><label class="btn plain">${ic('camera')}<span id="cname">Add a photo (optional)</span><input type="file" name="photo" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label><button class="btn wide">Save</button></form>`;
async function shrink(file, max, q) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try { await img.decode(); } catch { throw new Error("That photo couldn't be opened. Try another one."); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
let matches = [];
async function identify(files) {
  const box = $('#photo'), list = [...files].slice(0, 10); if (!list.length) return;
  matches = []; const errors = [];
  box.innerHTML = `<div class="center wait">${bow()}<p id="waitmsg" role="status">Looking at your photo</p></div>`;
  for (let n = 0; n < list.length; n++) {
    if (!box.isConnected) return;
    if (list.length > 1) $('#waitmsg').textContent = `Looking at photo ${n + 1} of ${list.length}`;
    try { const r = await call('/identify', { image: (await shrink(list[n], 1400, .85)).split(',')[1] }); for (const m of r.figures) { const ids = m.ids.filter(i => figs.has(i)); if (ids.length) matches.push({ ids, id: ids[0], on: !!m.sure, sure: !!m.sure }); } }
    catch (e) { errors.push(e.message); if (e.offline || e.status === 429) break; }
  }
  if (box.isConnected) showMatches(errors);
}
function showMatches(errors = []) {
  const box = $('#photo'), on = matches.filter(m => m.on).length;
  const retry = `<label class="btn plain wide" style="margin-top:10px">${ic('camera')}Try other photos<input type="file" id="shots" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label>`;
  box.innerHTML = `${errors.length ? `<p class="err" role="alert" style="margin:14px 0">${esc([...new Set(errors)].join(' '))}</p>` : ''}${matches.length ? `<p class="note" style="margin:16px 0 8px">Check each match, and change any that are wrong.</p>${matches.map((m, n) => { const f = figs.get(m.id); return `<div class="match">${pic(f)}<div class="mid"><span class="pick"><select data-match="${n}" aria-label="Which angel is this?">${m.ids.map(i => { const g = figs.get(i); return `<option value="${esc(i)}" ${i === m.id ? 'selected' : ''}>${esc(g.name)}, ${esc(g.s.name)}</option>`; }).join('')}</select></span>${m.sure ? '' : '<span class="sr">Not sure about this one</span>'}</div><button class="box" role="checkbox" aria-checked="${m.on}" data-act="matchon" data-id="${n}" aria-label="Add ${esc(f.name)}"><span>${ic('check')}</span></button></div>`; }).join('')}<button class="btn wide" style="margin-top:14px" data-act="addmatches" ${on ? '' : 'disabled'}>Add ${plural(on, 'angel')}</button>` : errors.length ? '' : `<div class="empty">${bow()}<h2>No angels found</h2><p>Try a brighter, closer photo with the headpiece showing.</p></div>`}${retry}`;
}
function meSheet() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const home = standalone ? '' : `<p class="note" style="margin:14px 0">To put this on your home screen: in Safari, tap Share, then Add to Home Screen.</p>`;
  openSheet(`${sheetTop(API ? `Hi, ${esc(session.user)}` : 'My account')}${API ? `<p class="note" id="syncnote">${dirty ? 'Some changes are waiting to save online.' : 'Your collection is saved to your account.'}</p>${home}
    ${hasFace() ? `<button class="btn wide" style="margin:14px 0 10px" data-act="face">${ic('face')}${session.face ? 'Set up Face ID on this phone too' : 'Turn on Face ID'}</button>` : ''}
    <button class="btn plain wide" data-act="pwform">Change password</button><div id="pw"></div><p class="err" role="alert" id="meerr"></p><p class="center"><button class="link" data-act="out">Sign out</button></p>` : `<p class="note">Your collection is saved on this phone only.</p>${home}`}
    <p class="note center" style="margin-top:12px">Catalog: ${figs.size} figures in ${series.length} series${catalogRaw.updated ? `, updated ${new Date(catalogRaw.updated + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` : ''}. Names and pictures come from the official Sonny Angel site.</p>`);
}
function login(mode = 'in') {
  const up = mode === 'up';
  app.innerHTML = `<div class="login"><div class="panel">${bow()}<h1>${up ? 'Make it yours' : "Madeleine's Angels"}</h1><form class="form" id="loginform" data-mode="${mode}"><label>Username<input class="field" name="user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required minlength="2" maxlength="30"></label><label>Password<input class="field" type="password" name="pass" autocomplete="${up ? 'new-password' : 'current-password'}" required ${up ? 'minlength="8"' : ''}></label>${up ? '<label>Invite code<input class="field" name="code" autocomplete="off" autocapitalize="none" required></label>' : ''}<p class="err" role="alert"></p><button class="btn wide">${up ? 'Create account' : 'Sign in'}</button></form>${!up && hasFace() ? `<button class="btn plain wide" style="margin-top:12px" data-act="facelogin">${ic('face')}Sign in with Face ID</button>` : ''}<p class="center" style="margin-top:8px"><button class="link" data-act="loginmode" data-id="${up ? 'in' : 'up'}">${up ? 'I already have an account' : 'Create an account'}</button></p></div></div>`;
}

/* ---------- Effects ---------- */
function toast(msg, undo) {
  clearTimeout(toast.t); toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; toastEl.classList.add('on');
  if (undo) $('button', toastEl).onclick = e => { e.stopPropagation(); toastEl.classList.remove('on'); undo(); };
  toast.t = setTimeout(() => toastEl.classList.remove('on'), 3600);
}
function party(say = '') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && !say) return;
  const n = say ? 22 : 10;
  fx.innerHTML = bow('big') + Array.from({ length: n }, (_, k) => { const a = k / n * 6.283 + Math.random() * .4, r = (say ? 150 : 105) + Math.random() * 60; return `<svg class="bow bit" style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px;--r:${(Math.random() * 160 - 80).toFixed(0)}deg"><use href="#bow"/></svg>`; }).join('') + (say ? `<p class="say">${esc(say)}</p>` : '');
  clearTimeout(party.t); party.t = setTimeout(() => fx.innerHTML = '', 2000);
}

/* ---------- Events ---------- */
const pop = id => document.querySelectorAll(`.fig[data-id="${CSS.escape(id)}"]`).forEach(e => e.classList.add('pop'));
const acts = {
  tab: id => { if (location.hash === `#/${id}` || (!location.hash && id === 'collection')) return scrollTo({ top: 0, behavior: 'smooth' }); ui.route ||= route().join('/'); location.hash = `#/${id}`; },
  series: id => { ui.route ||= route().join('/'); closeSheet(); location.hash = `#/series/${encodeURIComponent(id)}`; },
  back: () => { if (history.length > 1 && ui.route.startsWith('series/')) history.back(); else location.hash = `#/${ui.tab}`; },
  add: () => addSheet(), close: closeSheet, me: meSheet,
  addmode: (_, b) => addSheet(b.dataset.val),
  custom: id => { addSheet('own'); const s = $('#customform select'); if (id) s.value = id; },
  fig: id => figSheet(id),
  got: id => { const f = figs.get(id), fresh = !own(f); setOwned(f, own(f) + 1, fresh); refresh(); pop(id); if ($('#ares') && $('#aq').value.trim()) put($('#ares'), addResults($('#aq').value)); },
  more: id => { const f = figs.get(id); setOwned(f, own(f) + 1, !own(f)); figSheet(id, true); refresh(); },
  less: id => { const f = figs.get(id); setOwned(f, own(f) - 1); figSheet(id, true); refresh(); },
  flip: (id, b) => { const on = !it(id)[b.dataset.key]; change(id, { [b.dataset.key]: on ? 1 : 0 }); b.setAttribute('aria-checked', on); refresh(); },
  sw: (_, b) => b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'),
  pref: (_, b) => { const { key, val } = b.dataset; prefs[key] = val; write('sonny.prefs', prefs); render(); },
  matchon: n => { matches[n].on = !matches[n].on; showMatches(); },
  addmatches: () => { const l = matches.filter(m => m.on), done = new Set(series.filter(s => prog(s).done)); l.forEach(m => { const f = figs.get(m.id); change(f.id, { o: own(f) + 1 }); }); const full = l.map(m => figs.get(m.id).s).find(s => prog(s).done && !done.has(s)); refresh(); closeSheet(); setTimeout(() => { party(full ? `${full.name} complete!` : ''); toast(`${plural(l.length, 'angel')} added`); }, 230); },
  delcustom: id => { if (!confirm('Delete this angel you added?')) return; state.custom[id] = { x: 1, t: Date.now() }; change(id, { o: 0, w: 0, i: 0 }); index(); closeSheet(); refresh(); },
  loginmode: id => login(id),
  facelogin: (_, b) => busy(b, faceLogin, $('#loginform .err')),
  face: (_, b) => busy(b, async () => { await faceSetup(); closeSheet(); toast('Face ID is on'); }, $('#meerr')),
  pwform: () => { $('#pw').innerHTML = `<form class="form" id="pwform" style="margin-top:14px"><input hidden autocomplete="username" value="${esc(session.user)}"><label>New password<input class="field" type="password" name="pass" minlength="8" autocomplete="new-password" required></label><button class="btn wide">Save password</button></form>`; $('#pw input[name=pass]').focus(); },
  out: async () => { await sync(); if (dirty && !confirm('Some changes have not saved online yet. Sign out and lose them?')) return; call('/logout').catch(() => {}); session = null; state = { items: {}, custom: {} }; dirty = false; for (const k of ['session', 'state', 'dirty']) write('sonny.' + k, null); index(); closeSheet(); render(); },
};
async function busy(btn, fn, errEl) {
  btn.disabled = true; if (errEl) errEl.textContent = '';
  try { await fn(); } catch (e) { if (errEl) errEl.textContent = e.name === 'NotAllowedError' ? "Face ID didn't finish. Try again, or use your password." : e.name === 'InvalidStateError' ? 'Face ID is already on for this phone.' : e.message; }
  finally { btn.disabled = false; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) acts[b.dataset.act]?.(b.dataset.id, b); });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; clearTimeout(ui.t); ui.t = setTimeout(() => { if ($('#found')) put($('#found'), found()); }, 120); }
  if (e.target.id === 'aq') { clearTimeout(ui.t); ui.t = setTimeout(() => { if ($('#ares')) put($('#ares'), addResults(e.target.value)); }, 120); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pref) { prefs[t.dataset.pref] = t.value; write('sonny.prefs', prefs); refresh(); }
  if (t.id === 'shots') identify(t.files);
  if (t.dataset.match) { matches[t.dataset.match].id = t.value; matches[t.dataset.match].on = true; showMatches(); }
  if (t.name === 'photo') $('#cname').textContent = t.files[0] ? 'Photo added' : 'Add a photo (optional)';
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, btn = $('button.btn:not([type])', f), v = n => f.elements[n]?.value || '';
  if (f.id === 'loginform') busy(btn, async () => { const user = v('user').trim(); signedIn(await call(f.dataset.mode === 'up' ? '/signup' : '/login', { user, key: await stretch(user, v('pass')), code: v('code').trim() }, false)); if (f.dataset.mode === 'up' && hasFace()) meSheet(); }, $('.err', f));
  if (f.id === 'pwform') busy(btn, async () => { await call('/password', { key: await stretch(session.user, v('pass')) }); closeSheet(); toast('Password changed'); }, $('#meerr'));
  if (f.id === 'customform') busy(btn, async () => {
    const [sec, have] = [...f.querySelectorAll('[role=switch]')].map(x => x.getAttribute('aria-checked') === 'true'), file = f.elements.photo.files[0];
    const id = 'my:' + b64(crypto.getRandomValues(new Uint8Array(9)));
    const img = file ? await shrink(file, 260, .72) : '';
    state.custom[id] = { name: v('name').trim(), series: v('series'), secret: sec ? 1 : 0, img, t: Date.now() }; index();
    if (have) change(id, { o: 1 }); else save();
    closeSheet(); refresh(); setTimeout(() => { party(); toast(`${v('name').trim()} added`); }, 230);
  }).catch(() => {});
});
// Picture missing: try the full size, then show a bow.
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.closest('.pic')) return; bad.add(i.getAttribute('src')); if (i.dataset.full && i.getAttribute('src') !== i.dataset.full) i.src = i.dataset.full; else i.outerHTML = bow('none'); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); else if (dirty) sync(); });
addEventListener('online', sync);

(async () => {
  try { catalogRaw = await (await fetch('catalog.json')).json(); } catch { app.innerHTML = empty("Couldn't load the catalog", 'Check your internet, then open the app again.'); return; }
  index(); ui.route = route().join('/'); render('in-u'); sync();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
})();
