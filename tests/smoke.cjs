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
  await page.goto('http://127.0.0.1:8765/#merlin',{waitUntil:'domcontentloaded'});
  await page.locator('#merlin').waitFor({state:'visible'});
  assert(await page.locator('#merlinUniverse').count());
  assert(await page.locator('.merlinElectron').count()>=7);
  await page.locator('#developmentTracker').waitFor({state:'attached'});
  await page.locator('.dailyDeck').waitFor({state:'visible'});
  for(const id of ['economy','industry','financialPolicy','home','merlin']){
    await page.evaluate(id=>location.hash=id,id);
    await page.locator('main#'+id).waitFor({state:'visible'});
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
  assert.deepEqual(errors,[]);
  console.log('Local navigation and JavaScript smoke checks passed. External feeds intentionally blocked; live data not tested.');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
