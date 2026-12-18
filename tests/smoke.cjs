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
 const samples=await page.evaluate(()=>JSON.parse(localStorage.getItem('redline.testReport')||'[]'));
 assert.ok(samples.length>0,'AI produces telemetry');
 assert.ok(samples.every(s=>Number.isFinite(s.speed)&&Number.isFinite(s.trackError)),'finite telemetry');
 assert.deepEqual(errors,[]);
 console.log('PASS: startup, roster, tracks, purchase, acceleration, camera, pause, persistence');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
