const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
(async()=>{
 const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.locator('main#home').waitFor({state:'visible'});
  for(const id of ['watch','portfolio','gov','home']){
    await page.evaluate(id=>location.hash=id,id);
    await page.locator('main#'+id).waitFor({state:'visible'});
  }
  for(const [hash,dest] of [['merlin','/merlin.html'],['econLabor','/economy.html#jobs'],['policy','/politics.html'],['definitions','/learn.html#dictionary']]){
    await page.goto('http://127.0.0.1:8765/#'+hash,{waitUntil:'domcontentloaded'});
    await page.waitForURL(u=>(u.pathname+u.hash)===dest,{timeout:10000});
  }
  const brief=await browser.newPage({viewport:{width:1440,height:900}});
  brief.on('pageerror',e=>errors.push('brief: '+e.message));
  await brief.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await brief.goto('http://127.0.0.1:8765/brief.html',{waitUntil:'domcontentloaded'});
  await brief.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await brief.locator('#tiles .tile').count()>0,'brief shows market tiles');
  assert(await brief.locator('#stories .story').count()>0,'brief shows stories');
  const charted=brief.locator('#tiles .tile:has(svg)');
  if(await charted.count()){await charted.first().click();await brief.locator('#detail').waitFor({state:'visible'})}
  for(const pg of ['merlin.html','markets.html','sectors.html','economy.html','politics.html','financial-policy.html','behavior.html','industry.html','resource-atlas.html','learn.html']){
   for(const vp of [{width:1440,height:900},{width:390,height:844}]){
    const p=await browser.newPage({viewport:vp});p.on('pageerror',e=>errors.push(pg+': '+e.message));
    await p.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
    await p.goto('http://127.0.0.1:8765/'+pg,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
    assert(await p.locator('header.mbar [aria-current=page]').count()===1,pg+' marks its nav link');
    assert(await p.locator('#app section.block').count()>=2,pg+' renders its sections');
    assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),pg+' has no sideways scroll at '+vp.width+'px');
    await p.close()}}
  /* every baked story picture a page asks for exists, and story tiles carry one */
  {const p=await browser.newPage({viewport:{width:1440,height:900}});const miss=[];p.on('response',r=>{if(/assets\/art\//.test(r.url())&&r.status()>399&&!/-f\.webp/.test(r.url()))miss.push(r.url())});
   await p.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await p.goto('http://127.0.0.1:8765/brief.html',{waitUntil:'domcontentloaded'});await p.locator('#stories .s3d').first().waitFor({state:'attached',timeout:15000});await p.locator('#stories').scrollIntoViewIfNeeded();await p.waitForTimeout(1500);
   assert.deepEqual(miss,[]);await p.close()}
  /* the data pictures draw on a desktop and a phone */
  for(const [pg,sel] of [['industry.html','#jobsite .ptag'],['industry.html','.snext .pic svg circle'],['economy.html','#stripes .pstr button.rw'],['economy.html','#meaning .prange'],['markets.html','#regime .pic svg'],['learn.html','#cheat .prange']])for(const vp of [{width:1440,height:900},{width:390,height:844}]){
   const p=await browser.newPage({viewport:vp});p.on('pageerror',e=>errors.push(pg+' picture: '+e.message));
   await p.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await p.goto('http://127.0.0.1:8765/'+pg,{waitUntil:'domcontentloaded'});await p.locator(sel).first().waitFor({state:'attached',timeout:15000});
   assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),pg+' pictures fit at '+vp.width+'px');await p.close()}
  const ask=await browser.newPage({viewport:{width:1440,height:900}});ask.on('pageerror',e=>errors.push('ask: '+e.message));
  await ask.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await ask.goto('http://127.0.0.1:8765/markets.html',{waitUntil:'domcontentloaded'});
  await ask.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  await ask.keyboard.press('Control+k');await ask.locator('.hud-cmd input').fill('how scared is the market?');
  assert.match(await ask.locator('.hud-cmd li.ans').innerText(),/mood score is \d+ out of 100/,'Ask MERLIN answers the fear question from data');
  await ask.keyboard.press('Enter');await ask.waitForURL(u=>u.pathname.endsWith('/behavior.html')&&u.hash==='#mood',{timeout:10000});
  await ask.close();
  for(const vp of [{width:1440,height:900},{width:390,height:844}]){
   const hq=await browser.newPage({viewport:vp});hq.on('pageerror',e=>errors.push('hq: '+e.message));
   await hq.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await hq.goto('http://127.0.0.1:8765/immersive.html',{waitUntil:'domcontentloaded'});
   await hq.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(await hq.locator('#queue .att').count()>=3,'HQ ranks what needs attention');
   assert.equal(await hq.locator('#dock a').count(),8,'HQ docks every department');
   assert(!(await hq.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'HQ has no sideways scroll at '+vp.width+'px');
   await hq.close()}
  {const amb=await browser.newPage({viewport:{width:1920,height:1080}});amb.on('pageerror',e=>errors.push('ambient: '+e.message));
   await amb.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await amb.goto('http://127.0.0.1:8765/ambient.html',{waitUntil:'domcontentloaded'});
   await amb.locator('#board .row').nth(3).waitFor({state:'attached',timeout:15000});
   await amb.waitForFunction(()=>document.getElementById('scene').contentDocument?.getElementById('app')?.getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(!(await amb.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'ambient has no sideways scroll');
   await amb.close()}
  /* the other two ambient views, on a 32:9 ultrawide and a 16:9 screen */
  for(const [page,ready] of [['ambient-ai.html','#movers li'],['ambient-world.html','#fx div'],['ambient-room.html','body[data-ready]']])for(const vp of [{width:3840,height:1080},{width:1920,height:1080}]){
   const v=await browser.newPage({viewport:vp});v.on('pageerror',e=>errors.push(page+': '+e.message));
   await v.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await v.goto('http://127.0.0.1:8765/'+page,{waitUntil:'domcontentloaded'});
   await v.locator(ready).first().waitFor({state:'attached',timeout:60000});await v.waitForTimeout(800);
   assert(!(await v.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),page+' has no sideways scroll at '+vp.width+'px');
   await v.close()}
  /* the cockpit flies on a 32:9 ultrawide, a 16:9 screen and a phone, and its walls read real data */
  for(const vp of [{width:3840,height:1080},{width:1920,height:1080},{width:390,height:844}]){
   const v=await browser.newPage({viewport:vp});v.on('pageerror',e=>errors.push('cockpit: '+e.message));
   await v.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await v.goto('http://127.0.0.1:8765/cockpit.html?go',{waitUntil:'domcontentloaded'});
   await v.locator('body[data-ready]').waitFor({state:'attached',timeout:15000});await v.waitForFunction(()=>document.querySelector('#zone em')?.innerText.trim()!=='—',null,{timeout:20000}).catch(()=>{});
   assert.notEqual(await v.locator('#zone em').innerText(),'—','cockpit names its sector');
   assert(!(await v.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'cockpit has no sideways scroll at '+vp.width+'px');
   await v.close()}
  /* time machine: rewinding clips data to that week, shows the ribbon, and the slider opens */
  for(const vp of [{width:1440,height:900},{width:390,height:844}]){
   const tm=await browser.newPage({viewport:vp});tm.on('pageerror',e=>errors.push('time machine: '+e.message));
   await tm.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   const day='2026-10-16';
   await tm.goto('http://127.0.0.1:8765/markets.html?asof='+day,{waitUntil:'domcontentloaded'});
   await tm.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(await tm.locator('.tm-ribbon').count()===1,'time machine ribbon shows when rewound');
   const last=await tm.evaluate(()=>MERLIN.S('SP500')?.obs.at(-1)[0]);
   assert(last&&last<=day,'rewound S&P data stops at the chosen week ('+last+')');
   assert(await tm.locator('#app section.block').count()>=2,'rewound markets page renders');
   await tm.goto('http://127.0.0.1:8765/economy.html',{waitUntil:'domcontentloaded'});
   await tm.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(await tm.locator('.tm-ribbon').count()===1,'rewind carries across pages');
   await tm.locator('.hud-bar .tmbtn').click();await tm.locator('.tm-pane input[type=range]').waitFor({state:'visible'});
   assert(!(await tm.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'time machine has no sideways scroll at '+vp.width+'px');
   await tm.goto('http://127.0.0.1:8765/brief.html',{waitUntil:'domcontentloaded'});
   await tm.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(await tm.locator('#tiles .tile').count()>0,'rewound brief shows market tiles');
   await tm.locator('.tm-ribbon button.now').click();await tm.waitForLoadState('domcontentloaded');
   await tm.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert.equal(await tm.locator('.tm-ribbon').count(),0,'back to today clears the rewind');
   await tm.close()}
  /* Orbit: every room fills from the data files on a desktop and a phone */
  for(const vp of [{width:1440,height:900},{width:390,height:844}])for(const [room,sel] of [['home','#tiles .tile'],['home','#queue .att'],['home','#watchList li'],['today','#lead .story'],['markets','#bars .bar'],['world','#sigs li'],['next','#early li']]){
   const o=await browser.newPage({viewport:vp});o.on('pageerror',e=>errors.push('orbit '+room+': '+e.message));
   await o.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await o.goto('http://127.0.0.1:8765/orbit.html#'+room,{waitUntil:'domcontentloaded'});await o.locator(sel).first().waitFor({state:'visible',timeout:15000});
   assert(!(await o.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'orbit has no sideways scroll at '+vp.width+'px');await o.close()}
  assert.deepEqual(errors,[]);
  console.log('Local navigation and JavaScript smoke checks passed. External feeds intentionally blocked; live data not tested.');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
