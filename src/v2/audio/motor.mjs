export function motorAudio() {
  let ctx, engine, level, hiss, filter;
  async function toggle() {
    if(ctx?.state==='running') {await ctx.suspend();return false;}
    if(!ctx) {
      ctx=new AudioContext();
      engine=ctx.createOscillator();
      engine.type='sawtooth';
      level=ctx.createGain();level.gain.value=.012;
      filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;
      engine.connect(filter).connect(level).connect(ctx.destination);engine.start();
      const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
      const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=1900;
      hiss=ctx.createGain();hiss.gain.value=0;
      source.connect(band).connect(hiss).connect(ctx.destination);source.start();
    }
    await ctx.resume();return true;
  }
  function update(s) {
    if(ctx?.state!=='running') return;
    const now=ctx.currentTime;
    engine.frequency.setTargetAtTime(s.rpm/60*2,now,.035);
    filter.frequency.setTargetAtTime(360+1300*s.controls.throttleApplied,now,.08);
    level.gain.setTargetAtTime(.018+.035*s.controls.throttleApplied,now,.04);
    const slip=Math.max(...s.tires.map(w=>Math.hypot(w.slipRatio,w.slipAngle)));
    hiss.gain.setTargetAtTime(Math.min(.12,Math.max(0,slip-.10)*.28)*Math.min(1,s.speed/4),now,.045);
  }
  return {toggle,update};
}
