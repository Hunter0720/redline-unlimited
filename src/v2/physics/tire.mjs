import { clamp } from '../controls/driver.mjs';

export function contact(car, wheel, u, v, normal, surfaceGrip, dt) {
  // Finite creep velocity gives a continuous force through parking speeds.
  const reference = Math.max(3.5, Math.abs(u));
  const slip = (wheel.omega*car.radius-u)/reference;
  const angle = Math.atan2(v,reference);
  const sx = car.longitudinalStiffness*slip;
  const sy = -(wheel.front ? car.frontCornering : car.rearCornering)*angle;
  const demand = Math.hypot(sx,sy);
  // Contact patch grips up over a finite interval when crossing onto dry pavement.
  const previousGrip = wheel.contactGrip ?? surfaceGrip;
  const contactGrip = surfaceGrip <= previousGrip ? surfaceGrip :
    surfaceGrip+(previousGrip-surfaceGrip)*Math.exp(-dt/car.gripBuildSeconds);
  const lateralLimit = normal*car.friction*contactGrip*
    clamp(1-.10*(normal/(car.mass*9.80665/4)-1), .8, 1.15);
  const excess = Math.max(0,demand-2);
  const sliding = 1-Math.exp(-.45*excess);
  const utilization = Math.tanh(demand)*(1-car.slideLoss*sliding*sliding);
  // Spin can saturate the longitudinal contact stress while lateral slip
  // continues to load the tread. Resolve both on the same friction ellipse.
  const longitudinalDemand = car.spinDemandScale*Math.tanh(sx/car.spinDemandScale);
  const direction = Math.hypot(longitudinalDemand,sy);
  const nx = direction ? longitudinalDemand/direction : 0;
  const ny = direction ? sy/direction : 0;
  const longLimit = lateralLimit*(wheel.front ? 1 : car.rearLongGrip);
  // Lateral tread deformation takes a finite travel distance to develop.
  // Filter normalized stress so a changing normal load still bounds force.
  const response = 1-Math.exp(-dt*reference/car.lateralRelaxationLength);
  const prior = wheel.lateralStress ?? 0;
  const lateralStress = prior + response*(ny*utilization-prior);
  const available = Math.sqrt(Math.max(0,1-lateralStress**2));
  const scrubLength = car.scrubRelaxationLength*Math.min(1,Math.abs(sy));
  const longitudinalResponse = scrubLength ? 1-Math.exp(-dt*reference/scrubLength) : 1;
  const previousStress = wheel.longitudinalStress ?? 0;
  const longitudinalStress = clamp(previousStress + longitudinalResponse*(nx*utilization-previousStress),
    -available,available);
  const longitudinalForce = longitudinalStress*longLimit, lateralForce = lateralStress*lateralLimit;
  const used = Math.hypot(longitudinalStress,lateralStress);
  const limit = used ? Math.hypot(longitudinalForce,lateralForce)/used : lateralLimit;
  return { longitudinalForce,lateralForce,lateralStress,longitudinalStress,
    normal, contactGrip, slipRatio: slip, slipAngle: angle, limit, utilization:used };
}
