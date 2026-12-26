# Saif Chamakhi's portfolio

A static portfolio for Unity gameplay and UI engineering, with an optional interactive 3D arcade.

## Develop

Node.js 20 or newer is enough to build and serve the website:

```sh
npm run build
npm run serve
# Default portfolio: http://localhost:8000/
# 3D arcade: http://localhost:8000/arcade.html
```

Set `PORT` to use another local port. GitHub Pages publishes the committed static files from `main`; building alone does not publish.

`/cabinet.html` is a second take on the arcade, not linked from the site and set to noindex. It is a retro hall with one machine per game and one for his career, each showing the real footage, description and links up close. Stopping at a machine turns the whole hall into that game's world (`cabinet/js/worlds.js`). Its code and art live in `cabinet/`; text comes from `data/portfolio.json`. There is no build step for it. Add `?no3d` for the flat version.

`/popup.html` is a third take, also unlinked and noindex: a pop-up book with one game per spread, the real footage on a paper screen and characters cut out of the key art. Its code and art live in `popup/` (it borrows the painted worlds and sound from `cabinet/js/`); what stands on each page is listed in `popup/js/spreads.js`. `?no3d` gives a plain list.

`/` is the front page: a normal page whose games part is a row of arcade machines. Scrolling turns one machine into seven; pressing a machine opens its footage and details. After the games the same stage shows the companies as cartridges for a console, the skills as buttons of its controller, and the contact as the back of the machine (`portfolio/js/desk.js`). The page text (`index.html`) is written by `node portfolio/build.mjs`, also part of `npm run build`, from `data/portfolio.json` (run it after editing the data); the 3D part is `portfolio/js/show.js`, with props in `cabinet/js/props.js`. `?no3d` gives a plain list.

## Content and source

- `data/portfolio.json` is the single source of truth for profile details, projects, release status, experience, tools, skills, education, languages, and the curated one-page résumé (`resume`).
- `render-home.mjs` renders `flat.html` (the front page before the 3D one, unlisted) and the seven project case studies; `render-portfolio.mjs` holds shared helpers and the older layout kept as `classic.html`.
- `build.mjs` validates content and local media, generates both presentations, seven project URLs, and the sitemap.
- `css/home.css` and `js/home.js` style and drive `flat.html` and the project pages. `css/classic.css` and `js/experience.js` serve only the `classic.html` compatibility copy.
- `templates/arcade.html`, `css/machine.css`, and `js/machine-ui.js` build the accessible HTML screen and physical control board.
- `js/machine-scene.js` provides the procedural Three.js cabinet, room, rotation, projection, and rendering lifecycle. Vendor modules are pinned to r185.
- `profile.resume` in `data/portfolio.json` is the Google Drive résumé URL used by every résumé button.
- `tools/build_resume.py` optionally generates a local, text-selectable résumé using Python and ReportLab. It writes to `output/pdf/` and `assets/`; it does not modify the linked Google Drive document.
- `index.html`, `flat.html`, `arcade.html`, `projects/*/index.html`, `classic.html`, `preview.html`, and `sitemap.xml` are generated. Do not edit these outputs directly.
- `classic.html` preserves older normal-version links; `preview.html` preserves the arcade preview. Both use production canonical URLs and are excluded from indexing.
- `bundle/`, `prerender.mjs`, `build-experiences.mjs`, and `js/arcade3d.js` are retained historical sources. The active build no longer imports them or parses the original design export.

The portfolio owner confirms nine shipped titles overall. Two of the seven featured case studies, The Amazing SaniBoy and Albert's Ark Idle, are publicly released. Other case statuses distinguish completed work awaiting release, playtested prototypes, and unreleased studio projects. The 20+ legacy titles restored and republished at StolenPad are described separately. Download/rating milestones describe SaniBoy, rather than claiming sole credit for a team's commercial outcome. The résumé source documents game development since 2019, studio work since 2023, and Basic French.

To change the résumé destination, update `profile.resume` and run `npm run build`. Both presentations open the same external link in a new tab.

## Design direction

Every page shares one palette: pure black (`#000000`), white text and primary actions, grey secondary text (`#b4bac4`), hairlines (`#24262b`), and the Figtree typeface. Game footage supplies the colour; on the homepage each game card carries a soft blurred wash of its own art. Green (`#12b76a` / `#5bd69a`) accompanies written release status. The 3D arcade uses the same black-and-white palette. Information is never communicated by colour alone.

Project footage supplies the rich color. Typography, fine borders, deliberate spacing, and readable 16px case-study copy establish the visual hierarchy. Mobile uses a visible native project selector and large primary actions. All seven cases have shareable static URLs, such as `/projects/the-amazing-saniboy/#work`. Reload, back/forward, keyboard selection, and copy links preserve the chosen project. Case content is rendered before JavaScript, and the no-script view exposes the remaining projects.

`flat.html` lists the games in the order set in `render-home.mjs` (released work first): each game is a native `<details>` card with a white outline that expands to footage, contribution and links. The Amazing SaniBoy opens by default; `Expand all` opens the rest. `/#project-slug` and `/?project=project-slug#work` open that game's card. Project order in `data/portfolio.json` still sets the order on project pages and in the arcade, where Maleficus leads.

The opening copy states the Unity role and nine shipped titles plainly. A separate SaniBoy release highlight surfaces its download/rating milestones beside Maleficus, and opens that case study. Mobile hypercasual work is explicit in StolenPad's experience; puzzle games are identified as a hiring interest rather than an unsupported project credit.

Full case studies open directly with the project, challenge, contribution, and outcome. The project chooser follows the story; navigation to another case loads its static page and matching metadata. The return link restores the same project on the overview. Global navigation consistently returns to the portfolio sections. Case pages do not repeat the homepage hero, experience, and toolkit. Arcade content follows the same project order, with all details available on the machine.

## Arcade controls and performance

Drag the room or cabinet to rotate 360°, or use the keyboard-accessible rotation buttons. Reset restores the front angle. Opening a section returns the cabinet to a readable front view; a drag cannot activate the screen. The rear hides the projected HTML rather than showing it through the cabinet.

The joystick browses projects. Labelled buttons open Profile, Work, Experience, Toolkit, Contact, and the résumé. Screen content scrolls independently while the board remains accessible. Project links use `/arcade.html#work/project-slug` and preserve query parameters. Mobile uses a native project selector; short landscape screens reserve space for reading.

The renderer runs on demand. WebGL DPR is capped at 1.25 on touch and 1.5 on desktop, with a 2.6-million-pixel buffer ceiling and adaptive quality. Text is native-resolution HTML. Background tabs pause rendering and video; reduced motion stops automatic media playback and camera animation. Save-Data skips 3D. Missing WebGL, a scene-module failure, or context loss retains a static, usable HTML screen and board. Neither the normal homepage nor its case pages load Three.js.

## Verify

Browser checks need Playwright and Chromium:

```sh
npm install
npx playwright install chromium
npm run serve
# In another terminal:
npm test
npm run test:polish
```

The suites check normal and arcade layouts from 320 to 2560px, the confirmed release counts, all seven case studies, static project routes/reload/history, keyboard and mobile menus, project selectors, résumé link targets, clipboard sharing, native board target sizes, mouse/touch rotation, orientation changes, WebGL context loss, Save-Data, missing modules, and no-JavaScript content. Screenshots go into ignored `test-results/`; uncaught browser errors fail the suites.

Optional environment variables: `PORTFOLIO_URL`, `PLAYWRIGHT_BROWSER_PATH`, and `PLAYWRIGHT_MODULE_PATH`. Device checks use browser emulation; physical iOS/Android GPU performance remains a device-specific check.
