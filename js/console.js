(() => {
'use strict';
const REPO = '4kishu/kishu', BRANCH = 'main', PATH = 'data/data.js', API = 'https://api.github.com';
const DRAFT = 'console-draft', STATUSES = ['', 'Completed', 'Playing', 'Retired'];
const SCHEMA = {
  profile: {name: 'Name', handle: 'Username', location: 'Location', intro: ['Short introduction (top of page)', 1], about: ['About me', 1], hobbies: ['Hobbies and interests', 1], image: ['Profile image', 'profile']},
  valorant: {rank: 'Current rank', peak: 'Peak rank', server: 'Server / region', agents: 'Main agents', role: 'Preferred role', extra: ['Additional information', 1]}
};
const ITEM = {
  games: {title: 'Title', status: ['Status', STATUSES], note: ['My notes', 1], image: ['Cover artwork', 'games']},
  links: {label: 'Label (e.g. Email)', url: 'Link (https://, mailto: or copy:username)'}
};
const MAX_IN = 8 * 1024 * 1024, MAX_OUT = 300 * 1024;
let token = null, sha = null, data = null, tab = 'profile', dirty = false, timer;
const pending = new Map();
const $ = id => document.getElementById(id);
const say = (t, bad) => { $('msg').textContent = t; $('msg').className = bad ? 'bad' : ''; };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const b64 = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
async function gh(path, opts = {}) {
  let r;
  try { r = await fetch(API + path, {method: opts.method || 'GET', cache: 'no-store', headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'}, body: opts.body && JSON.stringify(opts.body)}); }
  catch { throw {status: 0}; }
  if (!r.ok) throw {status: r.status};
  return r.json();
}
const explain = e => e.message || ({0: 'Network problem. Check your connection and try again.', 401: 'GitHub rejected the token (wrong or expired). Disconnect and use a new one.', 403: 'GitHub refused the request (missing permission or rate limit). Check the token has Contents: Read and write.', 404: 'Repository or file not found, or the token has no Contents access.', 409: 'conflict', 422: 'conflict'}[e.status] || `GitHub error ${e.status}.`);
const imgOk = p => !p || (/^images\/[\w\-./]+$/.test(p) && !p.includes('..'));
function valid(d) {
  const strs = (o, keys) => o && typeof o === 'object' && keys.every(k => typeof o[k] === 'string');
  return d && strs(d.profile, Object.keys(SCHEMA.profile)) && strs(d.valorant, Object.keys(SCHEMA.valorant)) &&
    imgOk(d.profile.image) && Array.isArray(d.games) && Array.isArray(d.links) &&
    d.games.every(g => strs(g, Object.keys(ITEM.games)) && STATUSES.includes(g.status) && imgOk(g.image)) &&
    d.links.every(l => strs(l, ['label', 'url']) && /^(https?:\/\/|mailto:|copy:.)/i.test(l.url));
}
const url = (p, v) => v ? `data:${v.mime};base64,${v.b64}` : p;
function preview() {
  const f = $('preview'); if (!f.contentWindow || !data) return;
  const c = structuredClone(data);
  if (pending.has(c.profile.image)) c.profile.image = url(0, pending.get(c.profile.image));
  c.games.forEach(g => { if (pending.has(g.image)) g.image = url(0, pending.get(g.image)); });
  f.contentWindow.postMessage(c, '*');
}
function touch() {
  dirty = true; $('dirty').textContent = 'Unsaved changes'; clearTimeout(timer);
  timer = setTimeout(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify({base: sha, data, images: [...pending]})); say('Draft saved in this browser.'); }
    catch { say('Draft too large for browser storage. Export JSON to be safe.', true); }
  }, 400);
  preview();
}
function clean() { dirty = false; $('dirty').textContent = ''; try { localStorage.removeItem(DRAFT); } catch {} }
function field(obj, key, spec) {
  const [label, kind] = Array.isArray(spec) ? spec : [spec, 0];
  let input;
  if (Array.isArray(kind) && typeof kind[0] === 'string' && STATUSES.includes(kind[0])) input = el('select', {}, ...kind.map(o => el('option', {value: o, textContent: o || '(none)'})));
  else input = el(kind === 1 ? 'textarea' : 'input', kind === 1 ? {rows: 3} : {});
  input.value = obj[key] ?? '';
  input.oninput = () => { obj[key] = input.value; touch(); };
  const wrap = el('label', {}, label, input);
  if (typeof kind === 'string') wrap.append(imageBox(obj, key, kind, input));
  return wrap;
}
function imageBox(obj, key, folder, input) {
  const thumb = el('img', {className: 'thumb', alt: ''}), up = el('input', {type: 'file', accept: 'image/jpeg,image/png,image/webp'});
  const show = () => { const v = pending.get(obj[key]); thumb.hidden = !obj[key]; thumb.src = v ? url(0, v) : obj[key]; };
  up.onchange = async () => {
    const f = up.files[0]; if (!f) return;
    try {
      const out = await processImage(f, folder === 'profile' ? 600 : 800);
      const path = `images/${folder}/${(obj.title || obj.name || folder).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || folder}-${Math.random().toString(36).slice(2, 7)}.${out.ext}`;
      pending.set(path, {b64: out.b64, mime: out.mime}); obj[key] = path; input.value = path; show(); touch();
      say(`Image ready (${Math.round(out.size / 1024)} KB). It uploads when you press Save.`);
    } catch (e) { say(e.message || 'Could not read that image.', true); }
    up.value = '';
  };
  show();
  return el('div', {}, thumb, up);
}
async function processImage(file, maxW) {
  if (file.size > MAX_IN) throw new Error('Image is over 8 MB. Choose a smaller file.');
  const h = new Uint8Array(await file.slice(0, 12).arrayBuffer()), s = String.fromCharCode(...h);
  const real = (h[0] === 0xFF && h[1] === 0xD8) || s.startsWith('\x89PNG') || (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP');
  if (!real) throw new Error('That is not a JPEG, PNG or WebP image.');
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error('That image is damaged or unsupported.'); }
  if (bmp.width * bmp.height > 40e6) throw new Error('Image dimensions are too large.');
  const k = Math.min(1, maxW / bmp.width), c = el('canvas', {width: Math.round(bmp.width * k), height: Math.round(bmp.height * k)});
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [.82, .7, .55, .4]) {
    const blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
    if (blob && blob.size <= MAX_OUT) {
      const d = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      return {b64: d.split(',')[1], mime: blob.type, ext: blob.type === 'image/webp' ? 'webp' : 'png', size: blob.size};
    }
  }
  throw new Error('Image is still over 300 KB after compression. Use a smaller image.');
}
function draw() {
  const names = ['profile', 'games', 'valorant', 'contact'];
  $('tabs').replaceChildren(...names.map(n => el('button', {type: 'button', textContent: n[0].toUpperCase() + n.slice(1), onclick: () => { tab = n; draw(); }, ariaPressed: String(n === tab)})));
  const f = $('form'); f.replaceChildren();
  if (tab === 'profile' || tab === 'valorant') { Object.entries(SCHEMA[tab]).forEach(([k, s]) => f.append(field(data[tab], k, s))); return; }
  const key = tab === 'games' ? 'games' : 'links', items = data[key];
  items.forEach((it, i) => f.append(el('fieldset', {}, ...Object.entries(ITEM[key]).map(([k, s]) => field(it, k, s)),
    el('button', {type: 'button', textContent: 'Delete', onclick: () => { if (confirm(`Delete "${it.title || it.label || 'this entry'}"?`)) { items.splice(i, 1); touch(); draw(); } }}))));
  f.append(el('button', {type: 'button', textContent: key === 'games' ? 'Add game' : 'Add link', onclick: () => { items.push(Object.fromEntries(Object.keys(ITEM[key]).map(k => [k, '']))); touch(); draw(); }}));
}
async function load() {
  const c = await gh(`/repos/${REPO}/contents/${PATH}?ref=${BRANCH}`);
  const m = unb64(c.content).match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
  const parsed = m && JSON.parse(m[1]);
  if (!valid(parsed)) throw {message: 'data/data.js on GitHub is not in the expected format.'};
  sha = c.sha; data = parsed; pending.clear();
}
async function connect() {
  const t = $('token').value.trim();
  if (!/^github_pat_\w+$/.test(t)) return say('Use a fine-grained token (it starts with github_pat_).', true);
  token = t; $('token').value = ''; say('Connecting…');
  try {
    const repo = await gh(`/repos/${REPO}`);
    if (repo.full_name.toLowerCase() !== REPO || !repo.permissions?.push) throw {message: `This token cannot write to ${REPO}.`};
    let others = [];
    try { others = (await gh('/user/repos?per_page=100')).filter(r => r.full_name.toLowerCase() !== REPO); } catch {}
    if (others.length) throw {message: 'This token can reach other repositories. Create a new one limited to kishu only.'};
    await load();
    let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch {}
    if (d && valid(d.data) && confirm(d.base === sha ? 'Restore your unsaved draft?' : 'You have a draft made before the site changed on GitHub. Restore it anyway? (Cancel loads the GitHub version.)')) {
      data = d.data; (d.images || []).forEach(([p, v]) => pending.set(p, v)); dirty = true; $('dirty').textContent = 'Unsaved changes';
    }
    $('gate').hidden = true; $('dash').hidden = false; $('preview').src = 'index.html?preview'; draw(); say('Connected.');
  } catch (e) { token = null; say(explain(e), true); }
}
function disconnect() {
  if (dirty && !confirm('You have unsaved changes (your draft stays in this browser). Disconnect?')) return;
  token = null; sha = null; data = null; pending.clear(); dirty = false;
  $('dash').hidden = true; $('gate').hidden = false; $('preview').src = 'about:blank'; say('Disconnected. Token cleared from memory.');
}
function download(name, text) { const a = el('a', {href: URL.createObjectURL(new Blob([text])), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const backup = () => JSON.stringify({data, images: Object.fromEntries(pending)}, null, 1);
async function save() {
  if (!token) return;
  if (!valid(data)) return say('Some fields are invalid (check link formats and image paths).', true);
  const used = new Set([data.profile.image, ...data.games.map(g => g.image)]);
  $('save').disabled = true; say('Saving…');
  try {
    for (const [p, v] of [...pending]) {
      if (!used.has(p)) { pending.delete(p); continue; }
      await gh(`/repos/${REPO}/contents/${p}`, {method: 'PUT', body: {message: `Console: add ${p}`, content: v.b64, branch: BRANCH}});
      pending.delete(p);
    }
    const r = await gh(`/repos/${REPO}/contents/${PATH}`, {method: 'PUT', body: {message: 'Console: update site data', content: b64(`window.SITE_DATA = ${JSON.stringify(data, null, 1)};\n`), sha, branch: BRANCH}});
    sha = r.content.sha; clean(); say('Saved. The live site updates in about 1–3 minutes.');
  } catch (e) {
    if (e.status === 401) { say(explain(e), true); return disconnect(); }
    if (e.status === 409 || e.status === 422) { download('console-backup.json', backup()); say('The site changed on GitHub since you loaded it, so nothing was overwritten. A backup of your edits was downloaded. Press "Reload from GitHub" and re-apply them (or import the backup).', true); }
    else say(explain(e), true);
  } finally { $('save').disabled = false; }
}
async function reload(ask) {
  if (ask && !confirm('Discard your edits and load the current version from GitHub?')) return;
  try { await load(); clean(); draw(); preview(); say('Loaded the latest version from GitHub.'); } catch (e) { say(explain(e), true); }
}
$('connect').onclick = connect; $('save').onclick = save; $('disconnect').onclick = disconnect;
$('token').onkeydown = e => { if (e.key === 'Enter') connect(); };
$('reload').onclick = () => reload(true); $('reset').onclick = () => reload(true);
$('export').onclick = () => download('portfolio-backup.json', backup());
$('import').onchange = async e => {
  try {
    const j = JSON.parse(await e.target.files[0].text()), d = j.data || j;
    if (!valid(d)) throw 0;
    const imgs = Object.entries(j.images || {}).filter(([p, v]) => imgOk(p) && p && /^image\/(webp|png|jpeg)$/.test(v.mime) && /^[\w+/=]+$/.test(v.b64) && v.b64.length < 500e3);
    if (confirm('Replace your current edits with this backup?')) { data = d; imgs.forEach(([p, v]) => pending.set(p, v)); touch(); draw(); say('Backup imported. Press Save to publish it.'); }
  } catch { say('That file is not a valid backup.', true); }
  e.target.value = '';
};
addEventListener('message', e => { if (e.source === $('preview').contentWindow && e.data === 'ready') preview(); });
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
})();
