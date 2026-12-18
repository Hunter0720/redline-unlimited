import { rpmToRad } from '../vehicle/mustang-gt.mjs';

export function telemetry(s, car, commands) {
  const c = Math.cos(s.heading), sn = Math.sin(s.heading);
  const vx = c*s.u-sn*s.v, vy = sn*s.u+c*s.v;
  return {
    tick: s.tick, seconds: s.tick/120, position: { x:s.x, y:s.y }, heading:s.heading,
    velocity: { x:vx, y:vy, forward:s.u, left:s.v }, speed:Math.hypot(vx,vy),
    momentum: { x:car.mass*vx, y:car.mass*vy, angular:car.yawInertia*s.yawRate },
    acceleration: { longitudinal:s.ax, lateral:s.ay, combined:Math.hypot(s.ax,s.ay) },
    yawRate:s.yawRate, controls:{ ...commands, throttleApplied:s.throttleApplied,
      brakePressureRequested:commands.brake*car.maxBrakePressure },
    gear:s.gear, rpm:s.engineSpeed/rpmToRad, engineSpeed:s.engineSpeed, engineTorque:s.engineTorque,
    weightTransfer:{ ...s.transfer }, tires:s.wheels.map(w => ({ ...w })),
  };
}
