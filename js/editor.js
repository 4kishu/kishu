(() => {
const KEY = 'portfolio-draft', published = JSON.stringify(window.SITE_DATA), copy = s => JSON.parse(s);
const lists = {
  projects: {title:'',description:'',tech:'',repo:'',status:['Completed','In Progress','Planned'],image:''},
  games: {title:'',genre:'',status:['Not set','Playing','Completed','Backlog'],rating:'',achievements:'',note:'',image:''},
  skills: {name:'',category:'',level:['Not set','Learning','Comfortable','Confident']},
  journey: {when:'',type:['Education','Programming','Achievement','Goal'],title:'',detail:''},
  currently: {label:'',value:''},
  links: {label:'',url:''}
};
const form = document.getElementById('form'), frame = document.getElementById('preview');
const say = t => document.getElementById('msg').textContent = t;
const valid = d => d && ['profile','valorant'].every(k => d[k] && typeof d[k] === 'object') &&
  Object.keys(lists).every(k => Array.isArray(d[k]) && d[k].every(x => x && Object.keys(lists[k]).every(f => typeof x[f] === 'string')));
let data = copy(published), open = 'projects';
try {
  const draft = JSON.parse(localStorage.getItem(KEY));
  if (draft && valid(draft.data)) {
    data = draft.data;
    say(draft.base === published ? 'Draft restored.' : 'Draft restored, but the published data.js has changed since. Reset to default to load the newer version.');
  }
} catch { say('Could not read a saved draft.'); }
const send = () => frame.contentWindow.postMessage(data, '*');
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify({base: published, data})); say('Draft saved in this browser.'); }
  catch { say('Draft could not be saved. Export a JSON backup.'); }
  send();
};
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const field = (obj, key, options) => {
  const input = Array.isArray(options)
    ? el('select', {}, ...options.map(o => el('option', {textContent: o})))
    : el(['about','intro','description','note','detail','hobbies'].includes(key) ? 'textarea' : 'input', {});
  input.value = obj[key] ?? '';
  input.oninput = () => { obj[key] = input.value; save(); };
  return el('label', {}, key, input);
};
function draw() {
  const names = ['profile','valorant', ...Object.keys(lists)];
  const tabs = el('div', {className: 'row'}, ...names.map(n => el('button', {type: 'button', textContent: n, ariaPressed: n === open, onclick: () => { open = n; draw(); }})));
  form.replaceChildren(tabs);
  if (!lists[open]) { form.append(...Object.keys(data[open]).map(k => field(data[open], k))); return; }
  const items = data[open], schema = lists[open];
  items.forEach((item, i) => form.append(el('fieldset', {},
    el('legend', {textContent: `${open} ${i + 1}`}),
    ...Object.entries(schema).map(([k, o]) => field(item, k, o)),
    el('button', {type: 'button', textContent: 'Delete', onclick: () => { if (confirm('Delete this entry?')) { items.splice(i, 1); save(); draw(); } }}))));
  form.append(el('button', {type: 'button', textContent: 'Add entry', onclick: () => {
    items.push(Object.fromEntries(Object.entries(schema).map(([k, o]) => [k, Array.isArray(o) ? o[0] : ''])));
    save(); draw();
  }}));
}
const download = (name, text) => {
  const a = el('a', {href: URL.createObjectURL(new Blob([text])), download: name});
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.getElementById('export').onclick = () => download('data.js', `window.SITE_DATA = ${JSON.stringify(data, null, 1)};\n`);
document.getElementById('backup').onclick = () => download('portfolio-backup.json', JSON.stringify(data, null, 1));
document.getElementById('import').onchange = async e => {
  try {
    const next = JSON.parse(await e.target.files[0].text());
    if (!valid(next)) throw 0;
    if (confirm('Replace your current draft with this backup?')) { data = next; save(); draw(); }
  } catch { say('That file is not a valid backup.'); }
  e.target.value = '';
};
document.getElementById('reset').onclick = () => {
  if (!confirm('Discard your draft and return to the published data?')) return;
  try { localStorage.removeItem(KEY); } catch {}
  data = copy(published); draw(); send(); say('Reset to published data.');
};
form.onsubmit = e => e.preventDefault();
addEventListener('message', e => { if (e.source === frame.contentWindow && e.data === 'ready') send(); });
frame.src = frame.src;
draw();
})();
