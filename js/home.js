// Homepage behaviour: collapsible game cards. The page works without this
// file (cards are native <details>); the script adds expand-all, deep links,
// and keeps only visible footage playing.
const cards = [...document.querySelectorAll('details[data-game]')];
const all = document.getElementById('toggle-all');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true;

function sync(card) {
  const video = card.querySelector('video');
  if (video) {
    if (calm) { video.removeAttribute('autoplay'); video.controls = true; video.pause(); }
    else if (card.open) video.play().catch(() => {});
    else video.pause();
  }
  label();
}

function label() {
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
all.hidden = false;
all.addEventListener('click', () => {
  const everyOpen = cards.every(c => c.open);
  cards.forEach(c => { c.open = !everyOpen; });
  label(); // the toggle event is async; update the button now
});

// Thumbnails and #slug links open the card they point at.
addEventListener('hashchange', () => reveal(location.hash.slice(1), false));
if (location.hash) reveal(location.hash.slice(1), false);

// Project pages link back with /?project=<slug>#work.
const fromProject = new URLSearchParams(location.search).get('project');
if (fromProject) reveal(fromProject);
