// The page is complete without this file: text, list of games, links. This brings the machines to life.
const root = document.documentElement, list = on => { root.classList.toggle('list', on); };
// No machines without a real graphics card: drawing them on the processor is too slow, and it stops Google from reading the page
let gl = false; try { const g = document.createElement('canvas').getContext('webgl2'), info = g.getExtension('WEBGL_debug_renderer_info'); gl = !/swiftshader|llvmpipe|softpipe|basic render/i.test(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch {}
// Older links to this address: /?project=name#work and /#stack
const query = new URLSearchParams(location.search), game = query.get('project'), old = game && document.getElementById(`list-${game}`) ? `#${game}` : location.hash === '#stack' ? '#skills' : '';
if (old) { query.delete('project'); history.replaceState(null, '', `${location.pathname}${query.size ? `?${query}` : ''}${old}`); }
const plain = !gl || query.has('no3d');
// Without the machines, a link to a game opens it in the list
document.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if (!a || !root.classList.contains('list')) return; e.preventDefault(); const d = document.getElementById(`list-${a.dataset.to}`); d.open = true; d.scrollIntoView({ block: 'start' }); });
// The loading screen: it only moves when something has really arrived
let done = 0; const load = k => { if (k <= done) return; done = k; const n = document.getElementById('load-n'); root.style.setProperty('--load', k); n.textContent = `${Math.round(k * 100)}%`; n.parentNode.setAttribute('aria-valuenow', Math.round(k * 100)); document.querySelectorAll('#load svg').forEach((m, i, all) => m.classList.toggle('on', k >= (i + 1) / all.length - .001)); if (k >= 1) setTimeout(open, 260); };
const open = () => { root.classList.remove('loading'); document.getElementById('load').inert = true; };
function code() { const want = [...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href), t = setInterval(() => { const have = new Set(performance.getEntriesByType('resource').filter(e => e.responseEnd).map(e => e.name)); load(.02 + .28 * want.filter(u => have.has(u)).length / want.length); if (done >= .3) clearInterval(t); }, 90); }
if (plain) flat(); else { root.classList.add('live'); code(); import('./show.js').then(m => m.start({ flat, load })).then(() => setTimeout(() => load(1), 3000)).catch(e => { console.error(e); flat(); }); }
function flat() { open(); root.classList.remove('live', 'reading'); list(true); document.querySelectorAll('#way b').forEach(b => b.remove()); const way = () => root.style.setProperty('--way', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4)); addEventListener('scroll', way, { passive: true }); addEventListener('resize', way); way(); document.querySelectorAll('a[href="#work"]').forEach(a => { a.href = '#list'; }); const to = location.hash.slice(1); if (!to) return; const d = document.getElementById(`list-${to}`); if (d) d.open = true; (d || document.getElementById(to === 'work' ? 'list' : to))?.scrollIntoView({ block: 'start' }); }
