export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function controls(input, speed, previous, dt, car) {
  const axis = (v, lo) => clamp(Number.isFinite(v) ? v : 0, lo, 1);
  const requested = axis(input.steer, -1);
  const gain = 1 + car.steeringGain / (1 + (speed/car.steeringFadeSpeed)**4);
  const target = clamp(requested * gain / (1 + Math.abs(speed) * .072),-1,1) * car.steeringLock;
  return { requested, target, applied: previous + clamp(target - previous, -car.steeringSlew*dt, car.steeringSlew*dt),
    throttle: axis(input.throttle, 0), brake: axis(input.brake, 0) };
}

export function stabilityBrake(enabled, yaw, speed, steer, wheel, car, throttle) {
  if (!enabled || speed < 5) return 0;
  const target = clamp(speed * Math.tan(steer) / car.wheelbase, -10/speed, 10/speed);
  const error = yaw - target;
  // Excess left yaw calls for braking on the right. Use the outer front
  // for oversteer and the inner rear for understeer.
  if (Math.sign(wheel.y) === Math.sign(error) || wheel.front !== (error*yaw > 0)) return 0;
  // Blend the correction as the driver unwinds or countersteers.
  const counter = clamp(-Math.sign(yaw)*steer/car.recoverySteerBand,0,1);
  const unwind = clamp(1-throttle/car.recoveryThrottleBand,0,1) *
    clamp(1-Math.abs(steer)/car.recoverySteerBand,0,1);
  const weight = Math.max(counter,unwind);
  const gain = car.stabilityGain + weight*(car.recoveryBrakeGain-car.stabilityGain);
  const deadband = car.stabilityYawDeadband + weight*(car.recoveryYawDeadband-car.stabilityYawDeadband);
  const limit = car.stabilityBrakeLimit + weight*(car.recoveryBrakeLimit-car.stabilityBrakeLimit);
  return clamp((Math.abs(error) - deadband) * gain, 0, limit);
}
