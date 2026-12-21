(() => {
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const txt = v => /^\[.*\]$/.test(v) ? `<span class="ph">${esc(v)}</span>` : esc(v);
const safe = u => /^(https?:|mailto:)/i.test(u) ? u : '';
const $ = id => document.getElementById(id);
const shot = (src, alt) => `<div class="shot">${src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : 'Image placeholder'}</div>`;
window.render = d => {
  const p = d.profile, v = d.valorant;
  document.querySelectorAll('[data-f]').forEach(e => e.innerHTML = txt(p[e.dataset.f]));
  const links = d.links.map(l => l.url.startsWith('copy:')
    ? `<button data-copy="${esc(l.url.slice(5))}">${esc(l.label)}: ${esc(l.url.slice(5))} (copy)</button>`
    : safe(l.url) ? `<a class="btn" href="${esc(l.url)}">${esc(l.label)}</a>` : '').join('');
  document.querySelectorAll('[data-links]').forEach(e => e.innerHTML = links);
  $('terminal').textContent = '$ cat player.json\n' + JSON.stringify({name:p.name, handle:p.handle, location:p.location, education:p.education, valorant:v.rank}, null, 2);
  $('projectList').innerHTML = d.projects.map(x => `<article class="card">${shot(x.image, 'Screenshot of ' + x.title)}<small>${esc(x.status)}</small><h3>${txt(x.title)}</h3><p>${txt(x.description)}</p><small>${txt(x.tech)}</small>${safe(x.repo) ? `<p><a href="${esc(x.repo)}">GitHub repository</a></p>` : ''}</article>`).join('');
  $('skillList').innerHTML = [...new Set(d.skills.map(s => s.category))].map(c => `<div class="card"><h3>${txt(c)}</h3>${d.skills.filter(s => s.category === c).map(s => `<p>${txt(s.name)} · <small>${esc(s.level)}</small></p>`).join('')}</div>`).join('');
  $('valorant').innerHTML = `<small>Valorant competitive</small><h3>${txt(v.rank)} · ${txt(v.server)}</h3><p>Peak: ${txt(v.peak)} · Role: ${txt(v.role)} · Agents: ${txt(v.agents)}</p>`;
  $('gameList').innerHTML = d.games.map(g => `<article class="card" data-status="${esc(g.status)}">${shot(g.image, g.title + ' artwork')}<small>${g.status === 'Not set' ? 'Status not set' : esc(g.status)} · ${txt(g.genre)}</small><h3>${txt(g.title)}</h3><p>${txt(g.note)}</p><small>Rating: ${g.rating ? esc(g.rating) + '/10' : 'not rated'}${g.achievements ? ' · ' + esc(g.achievements) : ''}</small></article>`).join('');
  $('journeyList').innerHTML = d.journey.map(j => `<li><small>${txt(j.when)} · ${esc(j.type)}</small><h3>${txt(j.title)}</h3><p>${txt(j.detail)}</p></li>`).join('');
  $('currentList').innerHTML = d.currently.map(c => `<div class="card"><dt>${txt(c.label)}</dt><dd>${txt(c.value)}</dd></div>`).join('');
  const t = d.games.map(g => `<span>${esc(g.title)}${g.status === 'Not set' ? '' : ' · ' + esc(g.status)}</span>`).join('');
  $('ticker').innerHTML = t + t;
};
})();
