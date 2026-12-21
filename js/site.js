(() => {
document.documentElement.classList.add('js');
const nav = document.getElementById('nav'), menu = document.getElementById('menu'), filters = document.getElementById('filters');
let filter = 'All';
const apply = () => {
  const cards = [...document.querySelectorAll('#gameList .card')];
  cards.forEach(c => c.hidden = filter !== 'All' && c.dataset.status !== filter);
  document.getElementById('empty').hidden = cards.some(c => !c.hidden);
};
const show = d => { render(d); apply(); };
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
  catch { status.textContent = `Couldn't copy. My Discord is ${name}`; }
  e.target.textContent = status.textContent;
});
// Preview only: accepts data from the editor page that frames this one. Reads no storage.
if (parent !== window && location.search === '?preview') {
  addEventListener('message', e => { if (e.source === parent && e.origin === location.origin) show(e.data); });
  parent.postMessage('ready', '*');
}
})();
