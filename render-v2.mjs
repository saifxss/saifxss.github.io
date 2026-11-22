// Preview redesign: the portfolio laid out like the Unity editor
// (Hierarchy on the left, Game view and Inspector on the right).
// Reads the same data/portfolio.json as the current site.
import { esc, hash } from './render-portfolio.mjs';

const asset = path => '/' + path.replace(/^\//, '');
const ext = href => /^https:/.test(href) ? ' target="_blank" rel="noopener"' : '';

const GROUPS = [
  { key: 'released', label: 'Released', test: p => p.status === 'released' },
  { key: 'awaiting', label: 'Finished, awaiting release', test: p => p.status !== 'released' && /awaiting/i.test(p.statusLabel) },
  { key: 'other', label: 'Prototypes and studio projects', test: p => p.status !== 'released' && !/awaiting/i.test(p.statusLabel) },
];

function field(label, value) {
  return `<div class="field"><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
}

function component(title, body, open = true) {
  return `<details class="component"${open ? ' open' : ''}><summary>${esc(title)}</summary><div class="component-body">${body}</div></details>`;
}

function projectPanel(p, first) {
  const media = p.vid
    ? `<video src="${asset(p.media)}" poster="${asset(p.poster)}" width="800" height="500" muted loop playsinline preload="${first ? 'metadata' : 'none'}" aria-label="${esc(p.title)} gameplay footage"></video><button class="play-toggle" type="button" aria-pressed="false">Play footage</button>`
    : `<img src="${asset(p.media)}" alt="${esc(p.title)} screenshot" width="800" height="500" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  const released = p.status === 'released';
  const fields = [
    field('Status', `<span class="status ${released ? 'is-released' : ''}">${esc(p.statusLabel.replaceAll(' · ', ', '))}</span>`),
    field('My role', esc(p.role.replaceAll(' · ', ', '))),
    p.studio ? field('Studio', esc(p.studio)) : '',
    field('Platform', esc(p.platform)),
    field('Year', `<span class="value">${esc(p.year)}</span>`),
  ].join('');
  return `<article class="project" id="${p.slug}" data-project="${p.slug}"${first ? '' : ' hidden'}>
  <div class="panel game"><div class="panel-tab">Game</div><div class="game-view">${media}</div></div>
  <div class="panel inspector"><div class="panel-tab">Inspector</div>
    <div class="inspector-head"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div>
    <dl class="fields">${fields}</dl>
    ${component('What I built', `<ul>${p.approach.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`)}
    ${component('The problem', `<p>${esc(p.challenge)}</p>`)}
    ${component('The result', `<p>${esc(p.outcome)}</p>`)}
    ${component('Tech', `<ul class="chips">${p.tech.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`)}
    <p class="inspector-links">${p.link ? `<a href="${esc(p.link)}"${ext(p.link)}>${esc(p.linkLabel || 'Open the project')}</a>` : ''}<a href="/projects/${p.slug}/">Read the full case study</a></p>
  </div>
</article>`;
}

export function renderV2(data) {
  const { profile: p, projects } = data;
  const hierarchy = GROUPS.map(g => {
    const items = projects.filter(g.test);
    if (!items.length) return '';
    return `<li class="group"><span class="group-label">${esc(g.label)}</span><ul>${items.map(x => `<li><a class="node" href="#${x.slug}" data-select="${x.slug}"${x === projects[0] ? ' aria-current="true"' : ''}><span class="node-name">${esc(x.title)}</span><span class="node-meta">${esc(x.platform)}, ${esc(x.year)}</span></a></li>`).join('')}</ul></li>`;
  }).join('');

  const experience = data.experience.map(e => `<article class="job"><header><h3>${esc(e.studio)}</h3><p>${esc(e.role)}</p><p class="value">${esc(e.dates)}</p></header><ul>${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></article>`).join('');

  const skills = data.skills.map(s => `<div class="skill-row"><h3>${esc(s.title)}</h3><p>${s.items.map(esc).join(', ')}</p></div>`).join('');
  const tools = data.tools.map(t => `<div class="skill-row"><h3>${esc(t.title)}</h3><p>${esc(t.description.replaceAll(' — ', ', '))}</p></div>`).join('');

  const css = hash('css/v2.css');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.name)}, Unity developer</title>
<meta name="description" content="${esc(p.intro)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="https://saifxss.github.io/">
<link rel="icon" href="/favicon.ico">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/v2.css?v=${css}">
</head><body>
<a class="skip" href="#work">Skip to the projects</a>
<header class="top"><div class="wrap top-row">
  <a class="brand" href="#top">${esc(p.name)}<span>Unity developer</span></a>
  <nav aria-label="Sections"><a href="#work">Work</a><a href="#experience">Experience</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav>
  <a class="button" href="${esc(p.resume)}"${ext(p.resume)}>Download CV</a>
</div></header>
<main id="top">
<section class="intro wrap">
  <h1>I build gameplay and UI systems in Unity.</h1>
  <p class="lede">${esc(p.shippedTitles)} shipped titles since ${esc(p.professionalSince)}, across mobile, WebGL and PC. Multiplayer with Photon, SDK integration, and UI that teams can keep building on.</p>
  <p class="facts">Based in ${esc(p.location)}. Open to remote work on EU or Gulf hours, or relocation to the Gulf or Europe.</p>
</section>

<section class="editor wrap" id="work" aria-label="Projects">
  <h2 class="visually-hidden">Projects</h2>
  <div class="panel hierarchy"><div class="panel-tab">Hierarchy</div>
    <ul class="tree">${hierarchy}</ul>
    <p class="tree-note">${esc(projects.length)} selected projects. Pick one to inspect it.</p>
  </div>
  <div class="stage">${projects.map((x, i) => projectPanel(x, i === 0)).join('\n')}</div>
</section>

<section class="wrap block" id="experience"><h2>Experience</h2><div class="jobs">${experience}</div>
  <p class="aside">${esc(data.earlierWork)}</p></section>

<section class="wrap block" id="skills"><h2>Skills</h2><div class="skill-table">${skills}</div>
  <h2 class="sub">Tools I built</h2><div class="skill-table">${tools}</div></section>

<section class="wrap block contact" id="contact"><h2>Contact</h2>
  <p class="lede">${esc(p.opportunities)}</p>
  <p class="contact-actions"><a class="button" href="mailto:${esc(p.email)}">Email me</a><a class="button quiet" href="${esc(p.resume)}"${ext(p.resume)}>Download CV</a></p>
  <dl class="fields contact-fields">
    ${field('Email', `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`)}
    ${field('Phone', `<a class="value" href="tel:${esc(p.phone.replaceAll(' ', ''))}">${esc(p.phone)}</a>`)}
    ${field('LinkedIn', `<a href="${esc(p.linkedin)}"${ext(p.linkedin)}>linkedin.com/in/seif-chamakhi</a>`)}
    ${field('GitHub', `<a href="${esc(p.github)}"${ext(p.github)}>github.com/saifxss</a>`)}
    ${field('Languages', data.languages.map(l => `${esc(l.name)} (${esc(l.level.toLowerCase())})`).join(', '))}
    ${field('Education', data.education.map(e => `${esc(e.title)}, ${esc(e.institution)}, <span class="value">${esc(e.dates)}</span>`).join('<br>'))}
  </dl>
</section>
</main>
<footer class="wrap foot"><span>${esc(p.name)}</span><a href="/arcade.html">Open the 3D arcade version</a></footer>
<script>
(function () {
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-project]'));
  var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-select]'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setPlaying(panel, on) {
    var v = panel.querySelector('video'), b = panel.querySelector('.play-toggle');
    if (!v) return;
    if (on) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else { v.pause(); }
    if (b) { b.textContent = on ? 'Pause footage' : 'Play footage'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }
  function select(slug, scroll) {
    if (!panels.some(function (x) { return x.dataset.project === slug; })) return;
    panels.forEach(function (x) { var on = x.dataset.project === slug; x.hidden = !on; setPlaying(x, on && !calm); });
    nodes.forEach(function (n) { if (n.dataset.select === slug) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current'); });
    if (scroll && window.matchMedia('(max-width: 860px)').matches) document.querySelector('.stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  nodes.forEach(function (n) { n.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', '#' + n.dataset.select); select(n.dataset.select, true); }); });
  document.querySelectorAll('.play-toggle').forEach(function (b) { b.addEventListener('click', function () { var panel = b.closest('[data-project]'); setPlaying(panel, panel.querySelector('video').paused); }); });
  var start = location.hash.slice(1);
  select(panels.some(function (x) { return x.dataset.project === start; }) ? start : panels[0].dataset.project, false);
})();
</script>
<noscript><style>[data-project][hidden]{display:grid!important}</style></noscript>
</body></html>
`;
}
