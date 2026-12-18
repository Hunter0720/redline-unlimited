import { clamp, stabilityBrake } from '../controls/driver.mjs';
import { drive } from './powertrain.mjs';
import { contact } from './tire.mjs';

export function chassisStep(s, car, command, assists, road, dt) {
  const weight = car.mass*9.80665;
  const transfer = clamp(car.mass*s.filteredX*car.cgHeight/car.wheelbase,
    -weight*(1-car.frontFraction), weight*car.frontFraction);
  const front = weight*car.frontFraction-transfer;
  const sideMoment = car.mass*s.filteredY*car.cgHeight;
  const frontSide = clamp(sideMoment*car.frontRollFraction/car.frontTrack,-front/2,front/2);
  const rear = weight-front;
  const rearSide = clamp(sideMoment*(1-car.frontRollFraction)/car.rearTrack,-rear/2,rear/2);
  s.transfer = { rearward: transfer, frontRightward: frontSide, rearRightward: rearSide };
  const direction = Math.sign(s.gear);
  const spin = Math.max(direction*s.wheels[2].slipRatio,direction*s.wheels[3].slipRatio);
  const rolling = clamp(Math.abs(s.u)/car.tcBlendSpeed,0,1);
  const slipTarget = car.tcLaunchSlip + rolling*(car.tcRollingSlip-car.tcLaunchSlip);
  const cut = assists.tc ? clamp((spin-slipTarget)*car.tcGain,0,.96) : 0;
  s.throttleApplied = command.throttle*(1-cut);
  const torque = drive(s,car,s.throttleApplied,dt,command.throttle);
  const speed = Math.hypot(s.u,s.v);
  const resistance = .5*road.airDensity*car.dragArea*speed +
    car.rollingCoefficient*weight/Math.max(speed,.25);
  let fx = -resistance*s.u, fy = -resistance*s.v, moment = 0;
  for (const w of s.wheels) {
    const steer = w.front ? command.applied : 0;
    const c = Math.cos(steer), sn = Math.sin(steer);
    const vx = s.u-s.yawRate*w.y, vy = s.v+s.yawRate*w.x;
    const u = c*vx+sn*vy, v = -sn*vx+c*vy;
    const normal = (w.front ? front : rear)/2 - Math.sign(w.y)*(w.front ? frontSide : rearSide);
    Object.assign(w,contact(car,w,u,v,normal,road.grip,dt));
    const bodyX = c*w.longitudinalForce-sn*w.lateralForce;
    const bodyY = sn*w.longitudinalForce+c*w.lateralForce;
    fx += bodyX;
    fy += bodyY;
    moment += w.x*bodyY-w.y*bodyX;
    w.stabilityCommand = stabilityBrake(assists.esc,s.yawRate,s.u,command.applied,w,car,command.throttle);
    const pressure = Math.max(command.brake,w.stabilityCommand);
    const locking = -Math.sign(u)*w.slipRatio;
    w.absFactor = assists.abs && Math.abs(u)>1.2 ? clamp(1-(locking-.10)*6,0,1) : 1;
    w.brakePressure = pressure*w.absFactor*car.maxBrakePressure;
    const bias = w.front ? car.frontBrakeFraction : 1-car.frontBrakeFraction;
    const braking = car.brakeTorque*bias*.5*pressure*w.absFactor;
    w.driveTorque = w.front ? 0 : torque/2;
    const free = w.omega + (w.driveTorque-w.longitudinalForce*car.radius)*dt/car.wheelInertia;
    w.omega = Math.sign(free)*Math.max(0,Math.abs(free)-braking*dt/car.wheelInertia);
  }
  s.ax = fx/car.mass;
  s.ay = fy/car.mass;
  const filter = 1-Math.exp(-dt/.055);
  s.filteredX += (s.ax-s.filteredX)*filter;
  s.filteredY += (s.ay-s.filteredY)*filter;
  // Update inertial velocity before rotating it into the new body frame.
  const c = Math.cos(s.heading), sn = Math.sin(s.heading);
  const vx = c*(s.u+s.ax*dt)-sn*(s.v+s.ay*dt);
  const vy = sn*(s.u+s.ax*dt)+c*(s.v+s.ay*dt);
  s.x += vx*dt;
  s.y += vy*dt;
  s.yawRate += moment/car.yawInertia*dt;
  s.heading += s.yawRate*dt;
  s.u = Math.cos(s.heading)*vx+Math.sin(s.heading)*vy;
  s.v = -Math.sin(s.heading)*vx+Math.cos(s.heading)*vy;
}
