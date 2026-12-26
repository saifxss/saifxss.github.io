// The page is complete without this file: text, list of games, links. This brings the machines to life.
const root = document.documentElement, list = on => { root.classList.toggle('list', on); };
let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch {}
const plain = !gl || new URLSearchParams(location.search).has('no3d');
// Without the machines, a link to a game opens it in the list
document.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if (!a || !root.classList.contains('list')) return; e.preventDefault(); const d = document.getElementById(`list-${a.dataset.to}`); d.open = true; d.scrollIntoView({ block: 'start' }); });
if (plain) flat(); else { root.classList.add('live'); import('./show.js').then(m => m.start({ flat })).catch(e => { console.error(e); flat(); }); }
function flat() { root.classList.remove('live', 'reading'); list(true); document.querySelectorAll('a[href="#work"]').forEach(a => { a.href = '#list'; }); }
