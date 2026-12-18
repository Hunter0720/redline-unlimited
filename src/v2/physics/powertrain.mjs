import { rpmToRad } from '../vehicle/mustang-gt.mjs';
import { clamp } from '../controls/driver.mjs';

function torqueAt(curve, speed) {
  for (let i = 1; i < curve.length; i++) {
    const [end, b] = curve[i];
    if (speed <= end) {
      const [start, a] = curve[i-1];
      return a + (b-a) * clamp((speed-start)/(end-start), 0, 1);
    }
  }
  return curve.at(-1)[1];
}

export function drive(s, car, throttle, dt, pedal) {
  const ratio = () => s.gear < 0 ? -car.reverseRatio : car.ratios[s.gear-1];
  const axle = (s.wheels[2].omega + s.wheels[3].omega) / 2;
  const coupled = Math.max(0, axle * car.finalDrive * ratio());
  const target = Math.max((750 + car.launchStallRiseRpm*throttle)*rpmToRad, coupled);
  s.engineSpeed += (target-s.engineSpeed) * (1-Math.exp(-dt/.065));
  s.shiftCooldown = Math.max(0, s.shiftCooldown-dt);
  if (s.gear > 0 && s.shiftCooldown === 0) {
    const roadSpeed = Math.abs(s.u) / car.radius * car.finalDrive;
    const up = (3400+(car.fullThrottleShiftRpm-3400)*pedal)*rpmToRad;
    const shiftSpeed = Math.min(coupled,roadSpeed*car.ratios[s.gear-1]*(1+car.shiftSlipAllowance));
    if (s.gear < car.ratios.length && shiftSpeed > up) s.gear++;
    else if (s.gear > 1 && roadSpeed*car.ratios[s.gear-1] < (1450+1600*throttle)*rpmToRad
             && roadSpeed*car.ratios[s.gear-2] < up*.94) s.gear--;
    else return output();
    s.shiftCooldown = car.shiftTime + .22;
  }
  return output();

  function output() {
    const phase = clamp((s.shiftCooldown-.22)/car.shiftTime, 0, 1);
    const delivery = 1 - car.shiftTorqueDip*Math.sin(Math.PI*phase);
    const limiter = clamp((7700*rpmToRad-s.engineSpeed)/(250*rpmToRad),0,1);
    s.engineTorque = torqueAt(car.torqueCurve,s.engineSpeed)*throttle*limiter;
    return s.engineTorque*delivery*ratio()*car.finalDrive*car.efficiency;
  }
}
