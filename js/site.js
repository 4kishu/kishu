(() => {
document.documentElement.classList.add('js');
const nav = document.getElementById('nav'), menu = document.getElementById('menu'), filters = document.getElementById('filters');
let filter = 'All';
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), {threshold: .05}) : null;
const apply = () => {
  const cards = [...document.querySelectorAll('.game')];
  cards.forEach(c => c.hidden = filter !== 'All' && c.dataset.status !== filter);
  document.getElementById('empty').hidden = cards.some(c => !c.hidden);
};
const show = d => {
  render(d); apply();
  document.querySelectorAll('section:not(#hero) > *:not(h2)').forEach(e => { if (io) { e.classList.add('rv'); io.observe(e); } });
};
show(window.SITE_DATA);
const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = () => setMenu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
filters.onclick = e => {
  if (e.target.tagName !== 'BUTTON') return;
  filter = e.target.textContent;
  [...filters.children].forEach(b => b.setAttribute('aria-pressed', b === e.target));
  apply();
};
document.addEventListener('click', async e => {
  const name = e.target.dataset.copy;
  if (!name) return;
  const status = document.getElementById('status');
  try { await navigator.clipboard.writeText(name); status.textContent = `Copied ${name}`; }
  catch { status.textContent = `Couldn't copy. Discord: ${name}`; }
});
// Preview only: when framed by the console, accept data from the parent window. Reads no storage.
if (parent !== window && location.search === '?preview') {
  window.__preview = true;
  addEventListener('message', e => { if (e.source === parent && e.origin === location.origin) show(e.data); });
  parent.postMessage('ready', '*');
}
})();
