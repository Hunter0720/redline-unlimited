const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async()=>{
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:900,height:600}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8000/v2.html');
    await page.waitForFunction(()=>document.querySelector('#status').textContent==='');
    await page.evaluate(async()=>{
      const {readTelemetry}=await import('/src/v2/core/prototype.mjs');
      window.sample=readTelemetry;
    });
    const until=condition=>page.waitForFunction(condition,null,{timeout:35000});
    await until(()=>sample().tick>5);
    const colors=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      const c=document.createElement('canvas');c.width=90;c.height=60;
      const ctx=c.getContext('2d');ctx.drawImage(document.querySelector('#road'),0,0,90,60);
      const pixels=ctx.getImageData(0,0,90,60).data, distinct=new Set();
      for(let i=0;i<pixels.length;i+=4) distinct.add(pixels.slice(i,i+3).join(','));
      resolve(distinct.size);
    })));
    assert.ok(colors>20,'rendered scene has visible geometry');
    await page.click('summary');
    await page.locator('#road').click({position:{x:500,y:320}});
    await page.keyboard.down('w');
    await until(()=>sample().speed>5 && Number(document.querySelector('#speed').textContent)>12);
    await page.keyboard.down('a');
    await until(()=>sample().heading>.025);
    await page.keyboard.up('a');await page.keyboard.up('w');
    assert.ok(await page.locator('#telemetry').innerText().then(t=>t.includes('RR')));
    assert.ok(Number(await page.locator('#rpm').innerText())>1000);
    await page.keyboard.down('s');
    await until(()=>sample().velocity.forward < -2 && document.querySelector('#gear').textContent==='R');
    await page.keyboard.up('s');
    await page.keyboard.down('Space');
    await until(()=>sample().speed<.08);
    await page.keyboard.up('Space');
    for(const key of ['abs','tc','esc']){
      const button=page.locator('[data-assist="'+key+'"]');
      await button.click();assert.equal(await button.getAttribute('aria-pressed'),'false');
    }
    await page.keyboard.press('r');
    await until(()=>sample().speed===0 && sample().position.x===0 && sample().gear===1);
    await page.click('#sound');await until(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='true');
    await page.click('#sound');await until(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='false');
    await page.evaluate(()=>{
      window.pad={mapping:'standard',axes:[-.5],buttons:Array.from({length:16},()=>({value:0}))};
      pad.buttons[7].value=.55;
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    });
    await until(()=>sample().speed>2 && sample().controls.requested>.3 && sample().controls.throttle===.55);
    assert.equal(await page.locator('#device').textContent(),'Controller');
    await page.evaluate(()=>{pad.buttons[7].value=0;pad.buttons[3].value=1;});
    await until(()=>sample().position.x===0 && sample().speed===0);
    await page.click('#reset');
    assert.deepEqual(errors,[]);
    console.log('PASS V2: rendered scene, keyboard drive/steer/brake/reverse, instruments, wheel telemetry, assist switches, audio toggle, gamepad axes/trigger/reset, keyboard and button reset');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
