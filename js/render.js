(() => {
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const txt = v => /^\[.*\]$/.test(v) ? `<span class="ph">${esc(v)}</span>` : esc(v);
const safe = u => /^(https?:|mailto:)/i.test(u) ? u : '';
const img = s => (/^images\/[\w\-./]+$/.test(s) && !s.includes('..')) || (window.__preview && /^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(s));
const $ = id => document.getElementById(id);
window.render = d => {
  const p = d.profile, v = d.valorant;
  document.querySelectorAll('[data-f]').forEach(e => e.innerHTML = txt(p[e.dataset.f]));
  $('handle').textContent = p.handle ? `(@${p.handle})` : '';
  $('portrait').innerHTML = img(p.image) ? `<img src="${esc(p.image)}" alt="Photo of ${esc(p.name)}" loading="lazy">` : '';
  const links = d.links.map(l => /^copy:./.test(l.url)
    ? `<button data-copy="${esc(l.url.slice(5))}">${esc(l.label)}: ${esc(l.url.slice(5))} (copy)</button>`
    : safe(l.url) ? `<a class="btn" href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>` : '').join('');
  document.querySelectorAll('[data-links]').forEach(e => e.innerHTML = links);
  const rows = [['Current rank', v.rank], ['Peak rank', v.peak], ['Server', v.server], ['Main agents', v.agents], ['Role', v.role]];
  $('vList').innerHTML = rows.filter(r => r[1]).map(r => `<div><dt>${r[0]}</dt><dd>${txt(r[1])}</dd></div>`).join('');
  $('vExtra').innerHTML = txt(v.extra);
  $('gameList').innerHTML = d.games.map(g => `<article class="game" data-status="${esc(g.status)}">${img(g.image) ? `<img class="cover" src="${esc(g.image)}" alt="${esc(g.title)} cover art" loading="lazy">` : `<div class="cover" aria-hidden="true">${esc([...g.title][0] || '?')}</div>`}<div class="body">${g.status ? `<span class="chip">${esc(g.status)}</span>` : ''}<h3>${esc(g.title)}</h3>${g.note ? `<p>${esc(g.note)}</p>` : ''}</div></article>`).join('');
};
})();
