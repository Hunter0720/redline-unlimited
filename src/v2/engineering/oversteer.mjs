import { createSimulation } from '../core/simulation.mjs';

const degrees = r => r*180/Math.PI;
export const cases = ['power','counter','lift','modulate','spin','gripStep','sustain','lateCatch'];
export function maneuver(name) {
  const surface = {grip: name==='gripStep' ? .72 : 1, airDensity:1.225};
  const sim = createSimulation({speed:16,surface,assists:{abs:false,tc:false,esc:false}});
  const rows = [];
  let beta=0, yaw=0;
  for (let i=0;i<720;i++) {
    if (name==='gripStep' && i===204) surface.grip=1;
    let command = {steer:.32,throttle:.18};
    if (i>=120) command={steer:.32,throttle:1};
    if (i>=204) {
      switch(name) {
        case 'counter': case 'gripStep': command=i<284 ? {steer:-.85,throttle:0} : {}; break;
        case 'lift': command={steer:0,throttle:0}; break;
        case 'modulate': command=i<320 ? {steer:-.25,throttle:.28} : {}; break;
        case 'power': command=i<320 ? {steer:-.25,throttle:1} : {}; break;
        case 'spin': break;
        case 'sustain': {
          // Test driver targets a left drift for two seconds, then unwinds.
          // Only the ordinary pedal and steering inputs enter the simulator.
          const error=14+beta;
          command=i<444 ? {steer:.05+.05*error,throttle:.38+.033*error} :
            {steer:.075*beta-.012*yaw,throttle:0};
          break;
        }
        case 'lateCatch':
          if(i>=228) command={steer:.075*beta-.012*yaw,throttle:0};
          break;
      }
    }
    const s=sim.step(command);
    beta=degrees(Math.atan2(s.velocity.left,s.velocity.forward));
    yaw=degrees(s.yawRate);
    rows.push({tick:s.tick,steer:s.controls.requested,applied:s.controls.applied,
      sideslip:beta,yaw,
      speed:s.speed,tires:s.tires.map(w=>({id:w.id,fx:w.longitudinalForce,fy:w.lateralForce,
        limit:w.limit,brake:w.brakePressure,abs:w.absFactor,esc:w.stabilityCommand})),
      pedal:s.controls.throttle,throttle:s.controls.throttleApplied});
  }
  return rows;
}
export function metrics(rows,start=204) {
  const disturbed = rows.slice(start);
  const last = disturbed.findLastIndex(s=>Math.abs(s.sideslip)>1 || Math.abs(s.yaw)>2.865);
  const recovery = last>=disturbed.length-30 ? null : (last+1)/120;
  const peak = field=>Math.max(...rows.map(s=>Math.abs(s[field])));
  const forceStep = Math.max(...disturbed.slice(0,12).flatMap((s,i)=>s.tires.map((w,j)=>
    Math.hypot(w.fx-rows[start+i-1].tires[j].fx,w.fy-rows[start+i-1].tires[j].fy))));
  return {peakSlip:peak('sideslip'),peakYaw:peak('yaw'),recovery,forceStep,
    atIntervention:rows[start-1]};
}
