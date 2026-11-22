// Homepage and project-page renderer. Pure black, white type, footage carries
// the colour. Every string comes from data/portfolio.json; nothing is written
// by hand here except section titles and button labels.
import { SITE, hash, esc, safeJSON } from './render-portfolio.mjs';

// Released work first, then the rest in the order a recruiter should meet it.
const ORDER = ['the-amazing-saniboy', 'maleficus', 'alberts-ark-idle', 'draft-fever-bowl', 'the-plooshies', 'tikto-king', 'shells-and-tails'];
const SANIBOY = 'the-amazing-saniboy';
const asset = path => '/' + path.replace(/^\//, '');
const still = g => asset(g.vid ? g.poster : g.media);
const projectURL = g => `/projects/${g.slug}/#work`;
const ext = 'target="_blank" rel="noopener"';
const list = items => `<ul>${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
const cv = p => `<a class="btn btn-w" href="${esc(p.resume)}" ${ext} data-cv>Download CV</a>`;
const win = g => g.slug === SANIBOY ? `<p class="win"><b>100k+</b> downloads <i></i> <b>4.7</b> stars on Google Play</p>` : '';
const statusTags = g => `<ul class="tags">
              <li class="tag ${g.status === 'released' ? 'live' : 'wip'}">${esc(g.statusLabel)}</li>
              <li class="tag">${esc(g.year)}</li>
              <li class="tag">${esc(g.platform)}</li>
            </ul>`;
const techTags = g => `<ul class="tags tech">${g.tech.map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul>`;

function ordered(data) {
  const games = ORDER.map(slug => data.projects.find(g => g.slug === slug));
  if (games.includes(undefined) || games.length !== data.projects.length) throw new Error('render-home.mjs ORDER must list every project slug exactly once.');
  return games;
}

function media(g, playing) {
  return g.vid
    ? `<video src="${asset(g.media)}" poster="${asset(g.poster)}" width="800" height="500" muted loop playsinline preload="${playing ? 'metadata' : 'none'}"${playing ? ' autoplay' : ''} aria-label="${esc(g.title)} gameplay"></video>`
    : `<img src="${asset(g.media)}" alt="${esc(g.title)} screenshot" width="800" height="500"${playing ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

// Shared document head, header, footer and the fixed phone bar.
// `home` is '' on the homepage and '/' elsewhere, so section links work from both.
function page({ p, title, description, canonical, image, imageAlt, home, skip, body }) {
  return `<!DOCTYPE html>
<!-- Built from data/portfolio.json by render-home.mjs. Edit source files, not this output. -->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="author" content="${esc(p.name)}"><meta name="theme-color" content="#000000"><link rel="canonical" href="${canonical}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${SITE}/${image}"><meta property="og:image:alt" content="${esc(imageAlt)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.ico"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/css/home.css?v=${hash('css/home.css')}"><script type="application/ld+json">${safeJSON({ '@context': 'https://schema.org', '@type': 'Person', name: p.name, jobTitle: p.title, url: SITE, email: p.email, sameAs: [p.github, p.linkedin] })}</script><script src="/js/home.js?v=${hash('js/home.js')}" defer></script></head>
<body>
<a class="skip-link" href="#work">${skip}</a>
<div class="page" id="top">
  <header class="top">
    <div class="wrap">
      <a class="mark" href="${home || '#top'}">${esc(p.name)}</a>
      <nav class="section-links" aria-label="Sections">
        <a href="${home}#work">Games</a>
        <a href="${home}#experience">Experience</a>
        <a href="${home}#stack">Skills</a>
        <a href="${home}#contact">Contact</a>
      </nav>
      <a class="arcade" href="/arcade.html">3D arcade</a>
      ${cv(p)}
    </div>
  </header>

  <main>${body}
  </main>

  <footer>${esc(p.name)} · ${esc(p.title)} · ${esc(p.location)}</footer>

  <div class="bar">
    ${cv(p)}
    <a class="btn" href="mailto:${esc(p.email)}">Email me</a>
  </div>
</div>
</body></html>
`;
}

function card(g, i) {
  return `
        <details class="game${i % 2 ? ' flip' : ''}" id="${g.slug}" data-game style="--amb:url('${still(g)}')"${i === 0 ? ' open' : ''}>
          <summary>
            <img class="thumb" src="${still(g)}" alt="" width="84" height="63" loading="lazy" decoding="async">
            <h3>${esc(g.title)}</h3>
            ${statusTags(g)}
            <span class="chev" aria-hidden="true"></span>
          </summary>
          <div class="body">
            <div class="say">${win(g)}
              <p class="kind">${esc(g.kind)}</p>
              <p class="role">${esc(g.role)}${g.studio ? ' · ' + esc(g.studio) : ''}</p>
              ${techTags(g)}
              <div class="go">
                <a class="btn btn-w" href="${projectURL(g)}">Read case study</a>${g.link ? `
                <a class="btn" href="${esc(g.link)}" ${ext}>${esc(g.linkLabel)}</a>` : ''}
              </div>
            </div>
            <div class="shot">${media(g, i === 0)}</div>
          </div>
        </details>`;
}

export function renderHome(data) {
  const { profile: p } = data;
  const games = ordered(data);
  const saniboy = games[0];
  const jump = games.map(g => `<a href="#${g.slug}" data-jump="${g.slug}"><img src="${still(g)}" alt="" width="240" height="180" loading="lazy" decoding="async"><span>${esc(g.title)}</span></a>`).join('');
  const experience = data.experience.map(e => `
          <li><span class="when">${esc(e.dates)}</span><span class="who"><b>${esc(e.studio)}</b> ${esc(e.role)}</span><span class="what">${esc(e.highlight)}</span></li>`).join('');
  const skills = data.resume.skills.map(s => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.text)}</dd></div>`).join('');
  const languages = data.languages.map(l => `${esc(l.name)} ${esc(l.level)}`).join(' · ');
  const education = data.education[0];

  return page({
    p, home: '', skip: 'Skip to games',
    title: `${p.name} | Unity Developer · Mobile & WebGL`,
    description: `${p.positioning}. ${p.intro}`,
    canonical: `${SITE}/`, image: saniboy.poster, imageAlt: `${saniboy.title} gameplay`,
    body: `
    <div class="hero">
      <div class="wrap">
        <h1>${esc(p.title)}</h1>
        <p class="sub">Gameplay systems, UI systems, Photon multiplayer, SDK integration</p>
        <p class="proof">${esc(p.intro)}</p>
        <div class="cta">
          ${cv(p)}
          <a class="btn" href="mailto:${esc(p.email)}">Email me</a>
          <a class="btn" href="/arcade.html" data-arcade>3D arcade</a>
        </div>
        <dl class="nums" aria-label="Career highlights">
          <div><dt>${esc(p.shippedTitles)}+</dt><dd>Shipped titles</dd></div>
          <div><dt>${data.experience.length}</dt><dd>Studios</dd></div>
          <div><dt>100k+</dt><dd>SaniBoy downloads</dd></div>
          <div><dt>4.7</dt><dd>Stars on Google Play</dd></div>
        </dl>
      </div>
      <nav class="jump" aria-label="Games">${jump}</nav>
    </div>

    <section id="work">
      <div class="wrap">
        <div class="games-head">
          <h2>Games</h2>
          <button type="button" class="btn" id="toggle-all" aria-pressed="false" hidden>Expand all</button>
        </div>
        <div class="stack">${games.map(card).join('')}
        </div>
        <p class="earlier">${esc(data.earlierWork)}</p>
      </div>
    </section>

    <section id="experience">
      <div class="wrap">
        <h2>Experience</h2>
        <ol class="xp">${experience}
        </ol>
      </div>
    </section>

    <section id="stack">
      <div class="wrap">
        <h2>Skills</h2>
        <dl class="skills">${skills}</dl>
      </div>
    </section>

    <section class="contact" id="contact">
      <div class="wrap">
        <h2>Contact</h2>
        <a class="mail" href="mailto:${esc(p.email)}">${esc(p.email)}</a>
        <p class="proof">${esc(p.location)} · ${esc(p.availability)}</p>
        <div class="cta">
          ${cv(p)}
          <a class="btn" href="mailto:${esc(p.email)}">Email me</a>
        </div>
        <div class="others">
          <a href="${esc(p.linkedin)}" ${ext}>LinkedIn</a>
          <a href="${esc(p.github)}" ${ext}>GitHub</a>
          <a href="tel:${esc(p.phone.replaceAll(' ', ''))}">${esc(p.phone)}</a>
          <a href="/arcade.html">3D arcade</a>
        </div>
        <p class="facts">${esc(education.title)}, ${esc(education.institution)} (${esc(education.dates)}) · Languages: ${languages}</p>
      </div>
    </section>`,
  });
}

// One page per game, in the homepage's layout: the game's card, opened out in full.
export function renderProject(data, slug) {
  const { profile: p } = data;
  const games = ordered(data);
  const g = games.find(game => game.slug === slug);
  if (!g) throw new Error(`renderProject: unknown slug ${slug}`);
  // data-project keeps the index from data/portfolio.json so links stay stable if ORDER changes.
  const more = games.map(game => `<a href="${projectURL(game)}" data-project="${data.projects.indexOf(game)}"${game === g ? ' aria-current="page"' : ''}><img src="${still(game)}" alt="" width="240" height="180" loading="lazy" decoding="async"><span>${esc(game.title)}</span></a>`).join('');

  return page({
    p, home: '/', skip: 'Skip to the case study',
    title: `${g.title} | ${p.name} · Unity Developer`,
    description: g.summary,
    canonical: `${SITE}/projects/${g.slug}/`, image: g.poster || g.media, imageAlt: `${g.title} gameplay`,
    body: `
    <div class="wrap case-wrap" id="work">
      <a class="back-link" href="/?project=${g.slug}#work">← All games</a>
      <article class="game case" id="project-screen" style="--amb:url('${still(g)}')">
        <header class="case-head">
          ${statusTags(g)}
          <h1 class="case-title">${esc(g.title)}</h1>${win(g)}
          <p class="kind">${esc(g.summary)}</p>
          <div class="go">${g.link ? `
            <a class="btn btn-w" href="${esc(g.link)}" ${ext}>${esc(g.linkLabel)}</a>` : ''}
            <button class="btn" type="button" data-share="${g.slug}" hidden>Copy link</button>
          </div>
        </header>
        <div class="case-body">
          <div class="case-media">
            <div class="shot">${media(g, true)}</div>
            ${techTags(g)}
          </div>
          <div class="case-text">
            <h2>My role</h2>
            <p>${esc(g.role)}${g.studio ? ' · ' + esc(g.studio) : ''}</p>
            <h2>The challenge</h2>
            <p>${esc(g.challenge)}</p>
            <h2>What I built</h2>
            ${list(g.approach)}
            <h2>The result</h2>
            <p>${esc(g.outcome)}</p>
          </div>
        </div>
      </article>
    </div>

    <section class="case-project-navigation" aria-labelledby="more-games">
      <div class="wrap">
        <h2 id="more-games">More games</h2>
        <nav class="jump more" aria-labelledby="more-games">${more}</nav>
      </div>
    </section>

    <section class="contact" id="contact">
      <div class="wrap">
        <h2>Looking for a Unity developer?</h2>
        <a class="mail" href="mailto:${esc(p.email)}">${esc(p.email)}</a>
        <p class="proof">${esc(p.location)} · ${esc(p.availability)}</p>
        <div class="cta">
          ${cv(p)}
          <a class="btn" href="mailto:${esc(p.email)}">Email me</a>
        </div>
      </div>
    </section>`,
  });
}
