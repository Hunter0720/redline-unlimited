import { clamp } from '../controls/driver.mjs';

export function contact(car, wheel, u, v, normal, surfaceGrip) {
  // Finite creep velocity gives a continuous force through parking speeds.
  const reference = Math.max(3.5, Math.abs(u));
  const slip = (wheel.omega*car.radius-u)/reference;
  const angle = Math.atan2(v,reference);
  const sx = car.longitudinalStiffness*slip;
  const sy = -(wheel.front ? car.frontCornering : car.rearCornering)*angle;
  const demand = Math.hypot(sx,sy);
  const limit = normal*car.friction*surfaceGrip*
    clamp(1-.10*(normal/(car.mass*9.80665/4)-1), .8, 1.15);
  const utilization = Math.tanh(demand)*(1-.16*(1-Math.exp(-Math.max(0,demand-2)*.45)));
  const scale = demand ? limit*utilization/demand : 0;
  return { longitudinalForce: sx*scale, lateralForce: sy*scale, normal,
    slipRatio: slip, slipAngle: angle, limit, utilization };
}
