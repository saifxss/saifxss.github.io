// Writes index.html, the front page, from data/portfolio.json, so the page always says the same as the rest of the site.
// Run: node portfolio/build.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(new URL('../data/portfolio.json', import.meta.url))), { profile: me } = data;
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const plain = s => s.replaceAll(' · ', ', '), dates = d => d.replace(' – ', ' to ').replace('Present', 'now');
const ORDER = ['the-amazing-saniboy', 'maleficus', 'tikto-king', 'alberts-ark-idle', 'draft-fever-bowl', 'the-plooshies', 'shells-and-tails'], games = ORDER.map(s => data.projects.find(p => p.slug === s));
const thumb = p => p.vid ? p.poster.replace('.jpg', '.webp') : `cabinet/art/${p.slug}-screen.webp`;
const media = p => p.vid ? `<video src="${p.media}" poster="${thumb(p)}" controls muted loop playsinline preload="none"></video>` : `<img src="${thumb(p)}" alt="${esc(p.title)}" loading="lazy">`;
const entry = p => `<details class="entry" id="list-${p.slug}"><summary><img src="${thumb(p)}" alt="" loading="lazy"><h3>${esc(p.title)}</h3><p>${esc(plain(p.statusLabel))}, ${esc(p.year)}</p></summary><div class="entry-body"><div>${media(p)}</div><div><p class="lead">${esc(p.summary)}</p><p class="quiet">${esc(plain(p.role))}${p.studio ? `, ${esc(p.studio)}` : ''}. ${esc(p.tech.join(', '))}.</p><h4>The problem</h4><p>${esc(p.challenge)}</p><h4>What I did</h4>${list(p.approach)}<h4>The result</h4><p>${esc(p.outcome)}</p>${p.link ? `<p><a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}</div></div></details>`;
const job = j => { const mine = games.filter(p => p.studio === j.studio); return `<li><div class="who"><h3>${esc(j.studio)}</h3><p>${esc(j.role)}</p><p>${esc(dates(j.dates))}</p></div><div class="what">${list(j.bullets)}${mine.length ? `<div class="made">${mine.map(p => `<a href="#${p.slug}" data-to="${p.slug}"><img src="${thumb(p)}" alt="" loading="lazy" width="160" height="100"><span>${esc(p.title)}</span></a>`).join('')}</div>` : ''}</div></li>`; };
// a new version gets a new address, so nobody sees a new page with an old style
const fresh = f => `${f}?v=${createHash('sha256').update(readFileSync(new URL(`../${f}`, import.meta.url))).digest('hex').slice(0, 8)}`;
// every script the page needs, so the browser fetches them side by side
const modules = ['vendor/three.core.min.js', 'vendor/three.module.min.js', ...['art', 'hall', 'machine', 'props', 'screen', 'skins', 'worlds'].map(n => `cabinet/js/${n}.js`), ...readdirSync(new URL('./js/', import.meta.url)).filter(n => n !== 'page.js').map(n => `portfolio/js/${n}`)];
// asked for at once, instead of when the code gets to them
const early = ['data/portfolio.json', 'portfolio/fonts/bowlby.woff2', 'portfolio/fonts/jersey10.woff2', ...ORDER.flatMap(s => ['side', 'marquee', 'screen'].map(n => `cabinet/art/${s}-${n}.webp`))];
const cv = (c = '') => `<a class="btn full${c}" href="${esc(me.resume)}" target="_blank" rel="noopener">Download CV</a>`, mail = `<a class="btn" href="mailto:${esc(me.email)}">Email me</a>`;

writeFileSync(new URL('../index.html', import.meta.url), `<!DOCTYPE html>
<!-- Written by portfolio/build.mjs from data/portfolio.json. Change those, not this file. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(me.name)}, ${esc(me.title)}</title>
  <meta name="description" content="${esc(me.name)}, Unity developer with ${me.shippedTitles}+ shipped titles. Scroll, and one arcade machine turns into all his games.">
  <meta name="author" content="${esc(me.name)}">
  <meta name="google-site-verification" content="x72prSxizeCiEyE0u7u_bJRKWVAlyxN2XxQB4KYIBbM">
  <link rel="canonical" href="https://saifxss.github.io/">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(me.name)}, ${esc(me.title)}">
  <meta property="og:description" content="${me.shippedTitles}+ shipped titles, one with 100,000+ downloads. Gameplay, UI and multiplayer for mobile, web and PC.">
  <meta property="og:url" content="https://saifxss.github.io/">
  <meta property="og:image" content="https://saifxss.github.io/portfolio/share.jpg">
  <meta property="og:image:alt" content="An arcade machine with the name ${esc(me.name)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: me.name, alternateName: me.alternateName, jobTitle: me.title, url: 'https://saifxss.github.io', email: me.email, sameAs: [me.github, me.linkedin] }).replaceAll('<', '\\u003c')}</script>
  <meta name="theme-color" content="#000000">
  <link rel="icon" href="favicon.ico">
  <link rel="preload" href="portfolio/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${fresh('portfolio/style.css')}">
  ${modules.map(m => `<link rel="modulepreload" href="${m}">`).join('\n  ')}
  <style>html,body{background:#000}#load{display:none}.loading #load{display:grid}.loading{overflow:hidden}</style>
  <script>if(!/[?&]no3d/.test(location.search)){var r=document.documentElement;r.classList.add('loading');setTimeout(function(){r.classList.add('slow')},9000);${JSON.stringify(early)}.forEach(function(f){var l=document.createElement('link');l.rel='preload';l.href=f;l.as=/webp$/.test(f)?'image':/json$/.test(f)?'fetch':'font';if(l.as!='image')l.crossOrigin='';document.head.append(l)})}</script>
</head>
<body>
<div id="load"><div role="progressbar" aria-label="Loading the games" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
  <p>Loading the games</p><div class="machines" aria-hidden="true">${games.map(() => '<svg viewBox="0 0 30 60"><path d="M4 1h22v9H4zM5 12h20v15H5zM3 29h24l2 6H1zM5 37h20v22H5z"/><path class="glass" d="M8 14h14v11H8zM12 43h6v8h-6z"/></svg>').join('')}</div><i></i><b id="load-n">0%</b></div>
  <a href="?no3d">Slow connection? Open the simple page</a></div>
<a class="skip" href="#experience">Skip to experience</a>
<header id="top">
  <div id="way" aria-hidden="true"><i></i></div>
  <a class="mark" href="#home">${esc(me.name)}</a>
  <nav aria-label="Sections"><i id="coin" aria-hidden="true"></i><a href="#work">Games</a><a href="#experience">Experience</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav>
  <div class="tools"><button type="button" id="sound" aria-pressed="false" hidden>Sound off</button>${cv(' small')}</div>
</header>
<main>
  <div id="show">
    <span id="home" class="spot"></span><span id="work" class="spot"></span>
    <div id="stage" data-mode="page">
      <canvas id="scene" aria-hidden="true"></canvas>
      <div id="hero">
        <h1>I build games in Unity.</h1>
        <p class="lead">${me.shippedTitles}+ shipped titles, one with 100,000+ downloads. I do gameplay, UI and multiplayer for mobile, web and PC.</p>
        <div class="row"><a class="btn full" href="#work" id="start">See the games</a>${mail}</div>
      </div>
      <button type="button" id="hint"><span class="mouse" aria-hidden="true"></span><span class="by-mouse">Scroll down</span><span class="by-hand">Swipe up</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button>
      <section id="now" aria-label="Games">
        <div class="say"><p id="state"></p><h2 id="title">Games</h2><p id="line"></p></div>
        <div class="row"><button type="button" class="btn full" id="open">See full details</button><a class="btn" id="link" target="_blank" rel="noopener" hidden></a></div>
        <ul id="names">${games.map((p, i) => `<li><button type="button" data-go="${i}"><span>${esc(p.title.replace('The Amazing ', '').replace(' Idle', ''))}</span></button></li>`).join('')}</ul>
      </section>
      <div id="info"><div id="info-text" role="region" aria-live="polite"><p id="info-state"></p><h2 id="info-title"></h2><div id="info-body"></div><button type="button" class="btn" id="more" aria-expanded="false">What I did there</button><div id="info-made"></div></div><ul id="tabs"></ul></div>
      <div id="end"><h2>Let's make a game.</h2><a class="mail" href="mailto:${esc(me.email)}">${esc(me.email)}</a><p class="quiet">${esc(me.location)}. ${esc(plain(me.availability))}.</p>
        <p class="hint">Or press a plate on the back of the machine.</p><div class="row" id="ways">${cv()}<a class="btn" href="${esc(me.linkedin)}" target="_blank" rel="noopener">LinkedIn</a><a class="btn" href="${esc(me.github)}" target="_blank" rel="noopener">GitHub</a><a class="btn" href="tel:${esc(me.phone.replaceAll(' ', ''))}">${esc(me.phone)}</a></div></div>
      <button type="button" id="prev" class="side" aria-label="Previous game"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg></button>
      <button type="button" id="next" class="side" aria-label="Next game"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg></button>
      <article id="card" aria-labelledby="card-title"><h2 id="card-title"></h2><div id="card-body" tabindex="0" role="region" aria-label="About this game"></div></article>
      <button type="button" id="leave" class="btn full">Back to the page</button>
    </div>
  </div>

  <section id="list"><div class="wrap"><h2>Games</h2>${games.map(entry).join('')}</div></section>

  <div id="rest">
  <section id="experience"><div class="wrap"><h2>Experience</h2><ol class="jobs">${data.experience.map(job).join('')}</ol><p class="quiet earlier">${esc(data.earlierWork)}</p></div></section>

  <section id="skills"><div class="wrap"><h2>Skills</h2><dl>${data.resume.skills.map(s => `<div><dt>${esc(s.label.replace(' & ', ' and '))}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl></div></section>

  <section id="contact"><div class="wrap"><div class="end"><h2>Let's make a game.</h2>
    <a class="mail" href="mailto:${esc(me.email)}">${esc(me.email)}</a>
    <p class="quiet">${esc(me.location)}. ${esc(plain(me.availability))}.</p>
    <div class="row">${cv()}<a class="btn" href="${esc(me.linkedin)}" target="_blank" rel="noopener">LinkedIn</a><a class="btn" href="${esc(me.github)}" target="_blank" rel="noopener">GitHub</a><a class="btn" href="tel:${esc(me.phone.replaceAll(' ', ''))}">${esc(me.phone)}</a></div>
    <p class="quiet">${esc(data.education[0].title)}, ${esc(data.education[0].institution)}. ${data.languages.map(l => `${esc(l.name)} (${esc(l.level.toLowerCase())})`).join(', ')}.</p></div>
  </div><a class="again" href="#work" aria-label="Back to the games"><img src="portfolio/row.webp" alt="" loading="lazy" width="2400" height="640"></a></section>
  </div>
</main>
<script type="module" src="${fresh('portfolio/js/page.js')}" onerror="document.documentElement.classList.remove('loading')"></script>
</body>
</html>
`);
