import { createSimulation } from '../core/simulation.mjs';

const degrees = radians => radians * 180 / Math.PI;
const slip = s => degrees(Math.atan2(s.velocity.left,s.velocity.forward));
const rounded = x => Number(x.toFixed(4));
function straight() {
  const sim = createSimulation(), times = {};
  let applied=0, rearSlip=0, wheelTorque=0, rpm=0, launchTicks=0, last;
  for(let i=0;i<120*240;i++) {
    last=sim.step({throttle:1});
    for(const kmh of [30,60,80,100,120]) {
      if(times[kmh]===undefined && last.speed*3.6>=kmh) times[kmh]=last.seconds;
    }
    if(!times[30]) {
      applied+=last.controls.throttleApplied;
      rearSlip+=last.tires[2].slipRatio;
      wheelTorque+=last.tires[2].driveTorque;
      rpm+=last.rpm;
      launchTicks++;
    }
  }
  return {launch30:times[30],launch60:times[60],launch100:times[100],
    rolling80to120:times[120]-times[80],terminalKmh:last.speed*3.6,
    launchThrottle:applied/launchTicks,launchSlip:rearSlip/launchTicks,
    launchWheelNm:wheelTorque/launchTicks,launchRpm:rpm/launchTicks};
}
function stop() {
  const sim=createSimulation({speed:100/3.6});
  for(let i=0;i<1200;i++) {
    const s=sim.step({brake:1});
    if(s.speed<.01) return {stopMetres:s.position.x,stopSeconds:s.seconds};
  }
  throw Error('Failed to stop');
}
function corner(sign) {
  const sim=createSimulation({speed:16});
  let s;
  for(let i=0;i<480;i++) s=sim.step({steer:sign*.28,throttle:.12});
  return {steerDeg:degrees(s.controls.applied),yawDegS:degrees(s.yawRate),lateral:s.acceleration.lateral};
}
function lane() {
  const sim=createSimulation({speed:36});
  let peakYaw=0,peakSlip=0,s;
  for(let i=0;i<480;i++) {
    s=sim.step({steer:i<192 ? .15*Math.sin(2*Math.PI*i/192) : 0,throttle:.1});
    peakYaw=Math.max(peakYaw,Math.abs(degrees(s.yawRate)));
    peakSlip=Math.max(peakSlip,Math.abs(slip(s)));
  }
  return {laneYaw:peakYaw,laneSlip:peakSlip,laneEndYaw:degrees(s.yawRate),laneOffset:s.position.y};
}
function drift(enabled) {
  const sim=createSimulation({speed:16,assists:{abs:enabled,tc:enabled,esc:enabled}});
  let peak=0,recovery=0,lift;
  for(let i=0;i<720;i++) {
    const s=sim.step(i<120 ? {steer:.32,throttle:.18} : i<204 ? {steer:.32,throttle:1}
      : i<284 ? {steer:-.85} : {});
    if(i===203) lift=slip(s);
    peak=Math.max(peak,Math.abs(slip(s)));
    // Time until both measures stay below threshold for the remaining run.
    if(i>=204 && (Math.abs(slip(s))>1 || Math.abs(s.yawRate)>.05)) recovery=(i-203)/120;
  }
  return {peak,lift,recovery};
}
const result={...straight(),...stop(),...lane(),left:corner(1),right:corner(-1),
  assisted:drift(true),unassisted:drift(false)};
console.log(JSON.stringify(result,(_,v)=>typeof v==='number' ? rounded(v) : v,2));
