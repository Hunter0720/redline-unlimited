const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('GAME ERROR:',e.stack||e.message)});
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'});
 await page.getByRole('tab',{name:'Race'}).waitFor();
 await page.getByRole('tab',{name:'Garage'}).click();
 await page.locator('#vehicle').waitFor();
 assert.equal(await page.locator('#vehicle option').count(),5);
 const track=page.locator('select').filter({has:page.locator('option',{hasText:'Summit Technical'})});
 await page.getByRole('tab',{name:'Race'}).click();
 assert.equal(await track.locator('option').count(),8);
 for(const i of ['1','2','3','4','5','6','7','0']){await track.selectOption(i);await page.waitForTimeout(300);}
 await page.getByRole('tab',{name:'Garage'}).click();
 await page.locator('#upgrade').click();
 assert.match(await page.locator('#wallet').innerText(),/500 CR/);
 await page.locator('#start').click();
 await page.keyboard.down('w');await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>3,{},{timeout:30000});await page.keyboard.up('w');
 assert.ok(Number(await page.locator('#speed').innerText())>0,'car accelerates');
 await page.keyboard.press('c');await page.keyboard.press('Escape');
 await page.locator('#menu').waitFor({state:'visible'});
 await page.reload({waitUntil:'networkidle'});await page.getByRole('tab',{name:'Garage'}).click();await page.locator('#wallet').waitFor();
 assert.match(await page.locator('#wallet').innerText(),/500 CR/);
 await page.getByRole('tab',{name:'Race'}).click();
 await page.getByRole('button',{name:'AI TEST DRIVER — START'}).click();
 await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>3,{},{timeout:30000});
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Stop automated test'}).click();
 const samples=await page.evaluate(()=>Array.from({length:Number(localStorage.getItem('redline.reportChunks')||0)},(_,i)=>JSON.parse(localStorage.getItem('redline.report.'+i)||'[]')).flat());
 assert.ok(samples.length>0,'AI produces telemetry');
 assert.ok(samples.every(s=>Number.isFinite(s.speed)&&Number.isFinite(s.trackError)),'finite telemetry');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'EXPORT ALL TEST DATA',exact:true}).click();const file=await download;const report=JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8'));assert.equal(report.sampleCount,samples.length);assert.ok(Array.isArray(report.steeringDiagnostics)&&Array.isArray(report.engineering)&&Array.isArray(report.history));assert.deepEqual(errors,[]);
 console.log('PASS: startup, roster, tracks, purchase, acceleration, camera, pause, persistence');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
