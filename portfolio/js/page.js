// The page is complete without this file: text, list of games, links. This brings the machines to life.
const root = document.documentElement, list = on => { root.classList.toggle('list', on); };
let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch {}
// Older links to this address: /?project=name#work and /#stack
const query = new URLSearchParams(location.search), game = query.get('project'), old = game && document.getElementById(`list-${game}`) ? `#${game}` : location.hash === '#stack' ? '#skills' : '';
if (old) { query.delete('project'); history.replaceState(null, '', `${location.pathname}${query.size ? `?${query}` : ''}${old}`); }
const plain = !gl || query.has('no3d');
// Without the machines, a link to a game opens it in the list
document.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if (!a || !root.classList.contains('list')) return; e.preventDefault(); const d = document.getElementById(`list-${a.dataset.to}`); d.open = true; d.scrollIntoView({ block: 'start' }); });
if (plain) flat(); else { root.classList.add('live'); import('./show.js').then(m => m.start({ flat })).catch(e => { console.error(e); flat(); }); }
function flat() { root.classList.remove('live', 'reading'); list(true); document.querySelectorAll('#way b').forEach(b => b.remove()); const way = () => root.style.setProperty('--way', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4)); addEventListener('scroll', way, { passive: true }); addEventListener('resize', way); way(); document.querySelectorAll('a[href="#work"]').forEach(a => { a.href = '#list'; }); const to = location.hash.slice(1); if (!to) return; const d = document.getElementById(`list-${to}`); if (d) d.open = true; (d || document.getElementById(to === 'work' ? 'list' : to))?.scrollIntoView({ block: 'start' }); }
