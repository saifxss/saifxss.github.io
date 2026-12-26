import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const browser = await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_BROWSER_PATH?{executablePath:process.env.PLAYWRIGHT_BROWSER_PATH}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=process.env.PORTFOLIO_URL||'http://localhost:8000';
const data=JSON.parse(readFileSync('data/portfolio.json'));
const errors=[];mkdirSync('test-results',{recursive:true});
async function setup(options={}){const context=await browser.newContext(options),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());return {context,page};}
async function fit(page,label){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+': no horizontal overflow');}
async function settle(page){await page.waitForFunction(()=>document.body.classList.contains('flat-machine')?document.body.classList.contains('is-focused'):document.body.dataset.camera==='focused'&&document.body.dataset.renderedViewport===`${innerWidth}x${innerHeight}`);}
async function bounds(page,label){const r=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}};const content=document.querySelector('#screen-content');return {w:innerWidth,h:innerHeight,screen:rect(document.querySelector('#machine-screen')),board:rect(document.querySelector('#machine-controls')),buttons:[...document.querySelectorAll('#machine-controls button,#machine-controls a')].map(rect),overflow:content.scrollWidth-content.clientWidth,read:content.clientHeight};});for(const el of [r.screen,r.board,...r.buttons])assert(el.x>=-1&&el.right<=r.w+1&&el.y>=-1&&el.bottom<=r.h+1,label+': fit');assert(r.board.y>=r.screen.bottom-1,label+': board below screen');for(const b of r.buttons)assert(b.w>=43&&b.h>=43,label+': accessible board targets');assert(r.read>=80&&r.overflow<=1,label+': readable content');}
// Homepage helpers: each game is a native <details data-game id="<slug>"> card.
const openStates=page=>page.evaluate(()=>[...document.querySelectorAll('details[data-game]')].map(d=>d.open));
const isOpen=(page,slug)=>page.locator('#'+slug).evaluate(d=>d.open);
try {
 const {context,page}=await setup({viewport:{width:1440,height:900},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});

 // Homepage: what he does, proof, CV and contact are all present.
 await page.goto(base+'/flat.html');
 assert(await page.locator('.hero h1').isVisible());assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('.hero h1').textContent(),data.profile.title);
 assert.equal(await page.locator('#machine-canvas').count(),0);
 const nums=await page.locator('.nums').innerText();for(const value of [data.profile.shippedTitles+'+',String(data.experience.length),'100k+','4.7'])assert(nums.includes(value),'proof numbers: '+value);
 assert((await page.locator('.hero').innerText()).includes(data.profile.intro));
 assert((await page.locator('#contact').innerText()).includes('French Basic'));assert((await page.locator('#contact').innerText()).includes(data.profile.email));
 assert.equal(await page.locator('#contact a[href^="mailto:"]').first().getAttribute('href'),'mailto:'+data.profile.email);
 assert.equal(await page.locator('.top .arcade').getAttribute('href'),'/arcade.html');assert.equal(await page.locator('[data-arcade]').getAttribute('href'),'/arcade.html');
 const cvLinks=page.locator('a[data-cv]');assert(await cvLinks.count()>=3);assert(await page.locator('.top a[data-cv]').isVisible());
 for(const link of await cvLinks.all()){assert.equal((await link.textContent()).trim(),'Download CV');assert.equal(await link.getAttribute('href'),data.profile.resume);assert.equal(await link.getAttribute('target'),'_blank');assert((await link.getAttribute('rel')).includes('noopener'));}
 assert(data.profile.resume.endsWith('/assets/Saif_Chamakhi_Resume.pdf'));assert.equal((await page.request.get(base+'/assets/Saif_Chamakhi_Resume.pdf')).status(),200);

 // Game cards: all seven, SaniBoy first; the first three start open, the rest collapsed.
 assert.equal(await page.locator('details[data-game]').count(),data.projects.length);
 assert.equal(await page.locator('details[data-game]').first().getAttribute('id'),'the-amazing-saniboy');
 assert.deepEqual(await openStates(page),[true,true,true,false,false,false,false]);
 assert((await page.locator('#the-amazing-saniboy').innerText()).includes('100k+'));
 for(const p of data.projects){
  const card=page.locator('#'+p.slug);if(!await isOpen(page,p.slug))await card.locator('summary').click();assert(await isOpen(page,p.slug),p.slug+': opens');
  const copy=await card.innerText();for(const value of [p.title,p.statusLabel,p.year,p.platform,p.kind,p.role,...p.tech])assert(copy.includes(value),p.slug+': card shows '+value);
  assert.equal(await card.locator('a').filter({hasText:'Read case study'}).getAttribute('href'),'/projects/'+p.slug+'/#work');
  if(p.link)assert.equal(await card.locator('a').filter({hasText:p.linkLabel}).getAttribute('href'),p.link);
  await card.locator('summary').click();assert(!await isOpen(page,p.slug),p.slug+': collapses');
 }
 assert.equal(await page.locator('#toggle-all').textContent(),'Expand all');await page.locator('#toggle-all').click();assert.deepEqual(await openStates(page),Array(7).fill(true));assert.equal(await page.locator('#toggle-all').textContent(),'Collapse all');
 await page.locator('#toggle-all').click();assert.deepEqual(await openStates(page),Array(7).fill(false));
 // Keyboard, thumbnail jump and the /?project= deep link used by project pages.
 await page.locator('#maleficus summary').focus();await page.keyboard.press('Enter');assert(await isOpen(page,'maleficus'));
 await page.locator('[data-jump="tikto-king"]').click();await page.waitForFunction(()=>document.getElementById('tikto-king').open);assert(page.url().endsWith('#tikto-king'));
 await page.goto(base+'/flat.html?project=shells-and-tails#work');await page.waitForFunction(()=>document.getElementById('shells-and-tails').open);
 await page.goto(base+'/flat.html');await page.screenshot({path:'test-results/final-normal-desktop.png'});

 // Experience and skills come straight from the data file.
 const experience=await page.locator('#experience').innerText();for(const role of data.experience)for(const value of [role.studio,role.dates,role.highlight])assert(experience.includes(value),'experience: '+value);
 const stack=await page.locator('#stack').innerText();for(const skill of data.resume.skills)assert(stack.includes(skill.label)&&stack.includes(skill.text),'skills: '+skill.label);
 for(const [index,hash] of ['#work','#experience','#stack','#contact'].entries()){assert.equal(await page.locator('.section-links a').nth(index).getAttribute('href'),hash);assert.equal(await page.locator(hash).count(),1);}

 // The seven project pages: full case study in the homepage's layout.
 for(const p of data.projects){await page.goto(base+'/projects/'+p.slug+'/');const copy=await page.locator('#project-screen').innerText();for(const value of [p.statusLabel,p.role,p.challenge,p.outcome,...p.approach])assert(copy.includes(value),p.slug+': complete case');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('.hero,#experience,#stack').count(),0);assert.equal(await page.locator('.section-links a').nth(1).getAttribute('href'),'/#experience');assert.equal(await page.locator('.section-links a').first().getAttribute('href'),'/#work');assert(await page.evaluate(()=>document.querySelector('#project-screen').compareDocumentPosition(document.querySelector('.case-project-navigation'))&Node.DOCUMENT_POSITION_FOLLOWING));assert.equal(await page.locator('.back-link').getAttribute('href'),'/?project='+p.slug+'#work');assert.equal(await page.locator('#project-screen .case-title').textContent(),p.title);for(const value of [p.year,p.platform,p.summary,...p.tech])assert(copy.includes(value),p.slug+': case shows '+value);assert.equal(await page.locator('.top a[data-cv]').getAttribute('href'),data.profile.resume);assert.equal(await page.locator('.case-project-navigation a[data-project]').count(),7);assert.equal(await page.locator('.case-project-navigation a[aria-current="page"]').getAttribute('href'),'/projects/'+p.slug+'/#work');if(p.link)assert.equal(await page.locator('#project-screen a').filter({hasText:p.linkLabel}).getAttribute('href'),p.link);}
 await page.locator('[data-project="0"]').click();assert(page.url().includes('/projects/maleficus/'));await page.waitForURL('**/projects/maleficus/#work');assert.equal(await page.locator('h1').textContent(),'Maleficus');await page.reload();assert.equal(await page.locator('h1').textContent(),'Maleficus');
 await page.locator('[data-share]').click();assert((await page.evaluate(()=>navigator.clipboard.readText())).includes('maleficus'));
 await context.close();console.log('PASS homepage proof, CV, collapsible game cards, deep links, and full static case pages');

 for(const [width,height] of [[320,740],[390,844],[768,1024],[1024,768],[2560,1440],[568,320]]){
  const {context,page}=await setup({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<700,isMobile:width<700});await page.goto(base+'/flat.html');await fit(page,width+' normal');
  // A Download CV action is always on screen without scrolling: header on wide screens, plus a fixed bar on narrow ones.
  assert(await page.locator('.top a[data-cv]').isVisible(),width+': header CV');
  if(width<=900){assert(await page.locator('.bar a[data-cv]').isVisible(),width+': bottom bar CV');assert(await page.locator('.bar a[href^="mailto:"]').isVisible(),width+': bottom bar email');const cv=await page.locator('.bar a[data-cv]').boundingBox();assert(cv.height>=44&&cv.y+cv.height<=height+1,width+': bar inside viewport');}
  else assert(await page.locator('.section-links a[href="#work"]').isVisible(),width+': section links');
  await page.locator('#draft-fever-bowl summary').click();assert(await isOpen(page,'draft-fever-bowl'));await page.locator('#toggle-all').click();assert.deepEqual(await openStates(page),Array(7).fill(true));await fit(page,width+' all cards open');
  for(const summary of await page.locator('details[data-game] summary').all()){const box=await summary.boundingBox();assert(box.height>=44,width+': card header is a comfortable tap target');}
  await page.goto(base+'/projects/the-amazing-saniboy/');await fit(page,width+' project page');assert(await page.locator('.top a[data-cv]').isVisible(),width+': project page CV');if(width===390)await page.screenshot({path:'test-results/final-project-mobile.png'});
  if(width===390){await page.goto(base+'/flat.html');await page.screenshot({path:'test-results/final-normal-mobile.png'});await page.locator('#contact').scrollIntoViewIfNeeded();await page.screenshot({path:'test-results/final-contact-mobile.png'});}
  await page.goto(base+'/arcade.html#work');await settle(page);assert.equal(await page.locator('.project-topline h2').textContent(),'Maleficus');await bounds(page,width+' arcade');assert.equal(await page.locator('#board-resume').getAttribute('href'),data.profile.resume);
  const selector=page.locator('[data-project-select]');if(await selector.isVisible())await selector.selectOption('0');else await page.locator('#screen-content [data-project="0"]').click();assert.equal(await page.locator('.project-status').innerText(),data.projects[0].statusLabel);
  for(const section of ['about','experience','stack','contact']){await page.locator(`[data-board-section="${section}"]`).click();await bounds(page,width+' '+section);}
  if(width===390)await page.screenshot({path:'test-results/final-arcade-mobile.png'});
  await context.close();console.log('PASS '+width+'x'+height+': normal, CV reach, game cards, arcade sections/board');
 }
 const noJS=await setup({javaScriptEnabled:false,viewport:{width:390,height:844}});
 await noJS.page.goto(base+'/flat.html');assert.equal(await noJS.page.locator('details[data-game]').count(),7);assert(await noJS.page.locator('#the-amazing-saniboy').evaluate(d=>d.open));assert(await noJS.page.locator('.bar a[data-cv]').isVisible());assert(await noJS.page.locator('#toggle-all').isHidden());await noJS.page.locator('#draft-fever-bowl summary').click();assert(await noJS.page.locator('#draft-fever-bowl').evaluate(d=>d.open));await fit(noJS.page,'noJS home');
 await noJS.page.goto(base+'/projects/maleficus/');assert.equal(await noJS.page.locator('#project-screen .case-title').textContent(),'Maleficus');assert.equal(await noJS.page.locator('.case-project-navigation a[data-project]').count(),7);assert(await noJS.page.locator('[data-share]').isHidden());assert(await noJS.page.locator('.bar a[data-cv]').isVisible());assert.equal(await noJS.page.locator('.hero,#experience,#stack').count(),0);await fit(noJS.page,'noJS');await noJS.context.close();
 for(const mode of ['no-webgl','save-data','module-failure']){
  const {context,page}=await setup({viewport:{width:390,height:844}});
  if(mode==='no-webgl')await page.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:orig.call(this,type,...args);};});
  if(mode==='save-data')await page.addInitScript(()=>Object.defineProperty(navigator.connection,'saveData',{value:true}));
  if(mode==='module-failure')await page.route('**/machine-scene.js*',r=>r.abort());
  await page.goto(base+'/arcade.html#contact');await page.waitForSelector('.flat-machine');await bounds(page,mode);assert(await page.locator('#screen-content a[href^="mailto:"]').first().isVisible());await context.close();console.log('PASS '+mode);
 }
 for(const gone of ['/v2/','/css/v2.css'])assert.equal((await (await setup()).page.request.get(base+gone)).status(),404,gone+' preview is removed');
 assert.equal(data.profile.shippedTitles,9);assert.equal(data.languages.find(l=>l.name==='French').level,'Basic');assert.equal(data.projects.filter(p=>p.status==='released').length,2);assert.deepEqual(errors,[]);console.log('PASS accurate release data, no-JavaScript content, v2 preview removed, and no uncaught runtime errors');
}finally{await browser.close();}
