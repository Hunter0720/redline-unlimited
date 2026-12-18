export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function controls(input, speed, previous, dt, car) {
  const axis = (v, lo) => clamp(Number.isFinite(v) ? v : 0, lo, 1);
  const requested = axis(input.steer, -1);
  const target = requested * car.steeringLock / (1 + Math.abs(speed) * .072);
  return { requested, target, applied: previous + clamp(target - previous, -2.6*dt, 2.6*dt),
    throttle: axis(input.throttle, 0), brake: axis(input.brake, 0) };
}

export function stabilityBrake(enabled, yaw, speed, steer, wheel, car) {
  if (!enabled || speed < 5) return 0;
  const target = clamp(speed * Math.tan(steer) / car.wheelbase, -10/speed, 10/speed);
  const error = yaw - target;
  // Excess left yaw calls for braking on the right. Use the outer front
  // for oversteer and the inner rear for understeer.
  if (Math.sign(wheel.y) === Math.sign(error) || wheel.front !== (error*yaw > 0)) return 0;
  return clamp((Math.abs(error) - .15) * 1.6, 0, .7);
}
