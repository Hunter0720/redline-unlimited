import { mustangGT, rpmToRad } from '../vehicle/mustang-gt.mjs';
import { dryAsphalt } from '../world/surface.mjs';
import { controls } from '../controls/driver.mjs';
import { chassisStep } from '../physics/chassis.mjs';
import { telemetry } from '../engineering/telemetry.mjs';

export const HZ = 120;
export function createSimulation({ vehicle = mustangGT(), surface = dryAsphalt, assists = {}, speed = 0 } = {}) {
  const enabled = { abs:true, tc:true, esc:true, ...assists };
  const wheels = ['FL','FR','RL','RR'].map((id,i) => {
    const front = i < 2;
    return { id, front, x:(front ? 1-vehicle.frontFraction : -vehicle.frontFraction)*vehicle.wheelbase,
      y:(i%2 ? -.5 : .5)*(front ? vehicle.frontTrack : vehicle.rearTrack),
      omega:speed/vehicle.radius, slipRatio:0 };
  });
  const s = { x:0,y:0,u:speed,v:0,heading:0,yawRate:0,ax:0,ay:0,filteredX:0,filteredY:0,
    gear:1,engineSpeed:750*rpmToRad,engineTorque:0,shiftCooldown:0,wheels,tick:0 };
  let phase = 0, steering = 0;
  function step(input = {}) {
    if (Math.hypot(s.u,s.v) < .5 && input.direction === -1) s.gear = -1;
    if (Math.hypot(s.u,s.v) < .5 && input.direction === 1 && s.gear < 0) s.gear = 1;
    const command = controls(input,s.u,steering,1/HZ,vehicle);
    steering = command.applied;
    for (let i=0; i<4; i++) chassisStep(s,vehicle,command,enabled,surface,1/(4*HZ));
    s.tick++;
    return telemetry(s,vehicle,command);
  }
  return {
    step, assists:enabled,
    advance(seconds, inputAtTick, onTick) {
      if (!Number.isFinite(seconds) || seconds<0) throw new RangeError('Expected nonnegative finite seconds');
      phase += seconds*HZ;
      const count = Math.floor(phase+1e-10);
      phase -= count;
      for (let i=0; i<count; i++) {
        const sample = step(inputAtTick(s.tick));
        onTick?.(sample);
      }
      return count;
    },
  };
}
