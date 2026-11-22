// Behaviour for the homepage and the project pages. Both work without this
// file (game cards are native <details>, project links are plain links); the
// script adds expand-all, deep links, copy-link, and keeps only visible
// footage playing.
const cards = [...document.querySelectorAll('details[data-game]')];
const all = document.getElementById('toggle-all');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true;

// Reduced motion or Save-Data: no autoplay, the visitor gets normal controls.
function quiet(video) { video.removeAttribute('autoplay'); video.controls = true; video.pause(); }

function sync(card) {
  const video = card.querySelector('video');
  if (video) {
    if (calm) quiet(video);
    else if (card.open) video.play().catch(() => {});
    else video.pause();
  }
  label();
}

function label() {
  if (!all) return;
  const everyOpen = cards.every(c => c.open);
  all.textContent = everyOpen ? 'Collapse all' : 'Expand all';
  all.setAttribute('aria-pressed', String(everyOpen));
}

function reveal(slug, scroll = true) {
  const card = cards.find(c => c.id === slug);
  if (!card) return;
  card.open = true;
  if (scroll) card.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}

cards.forEach(card => { card.addEventListener('toggle', () => sync(card)); sync(card); });

if (all) {
  all.hidden = false;
  all.addEventListener('click', () => {
    const everyOpen = cards.every(c => c.open);
    cards.forEach(c => { c.open = !everyOpen; });
    label(); // the toggle event is async; update the button now
  });
}

if (cards.length) {
  // Thumbnails and #slug links open the card they point at.
  addEventListener('hashchange', () => reveal(location.hash.slice(1), false));
  if (location.hash) reveal(location.hash.slice(1), false);
  // Project pages link back with /?project=<slug>#work.
  const fromProject = new URLSearchParams(location.search).get('project');
  if (fromProject) reveal(fromProject);
}

// Project pages: footage outside a card, and the copy-link button.
if (calm) document.querySelectorAll('.case video').forEach(quiet);
document.querySelectorAll('[data-share]').forEach(button => {
  if (!navigator.clipboard) return;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const url = `${location.origin}/projects/${button.dataset.share}/`;
    try { await navigator.clipboard.writeText(url); button.textContent = 'Link copied'; }
    catch { button.textContent = 'Copy failed'; }
    setTimeout(() => { button.textContent = 'Copy link'; }, 2000);
  });
});
