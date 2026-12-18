import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation } from '../core/simulation.mjs';
import { mustangGT } from '../vehicle/mustang-gt.mjs';

function run(sim, ticks, input) {
  return Array.from({length:ticks}, (_,i) => sim.step(input(i)));
}
const fullThrottle = () => ({ throttle:1 });
const braking = () => ({ brake:1 });
const angle = s => Math.atan2(s.velocity.left,s.velocity.forward);

test('tick-indexed replay is identical across frame schedules and direct stepping', () => {
  const input = i => ({ throttle:.8, steer:Math.sin(i/75)*.4, brake:i>300 ? .3 : 0 });
  const direct = run(createSimulation(),480,input);
  for (const frames of [120, 239, 576]) {
    const sim = createSimulation(), replay = [];
    for (let i=0;i<frames;i++) sim.advance(4/frames,input,s => replay.push(s));
    assert.deepEqual(replay,direct);
  }
});

test('standing launch, automatic shifts and quarter mile', t => {
  const samples = run(createSimulation(),2200,fullThrottle);
  const atSpeed = samples.find(s => s.speed>=100/3.6);
  const quarter = samples.find(s => s.position.x>=402.336);
  assert.ok(atSpeed.seconds>3 && atSpeed.seconds<7);
  assert.ok(quarter.seconds<16 && quarter.gear>=4);
  assert.ok(samples.every(s => s.velocity.left===0 && s.tires.slice(0,2).every(w => w.driveTorque===0)));
  assert.ok(samples[100].weightTransfer.rearward>0);
  t.diagnostic(`0-100 km/h ${atSpeed.seconds.toFixed(3)} s; quarter mile ${quarter.seconds.toFixed(3)} s at ${(quarter.speed*3.6).toFixed(1)} km/h`);
});

test('100 km/h emergency stop, forward load transfer, ABS and stationary hold', t => {
  const stop = abs => run(createSimulation({speed:100/3.6,assists:{abs}}),750,braking);
  const on = stop(true), off = stop(false);
  assert.ok(on[0].acceleration.longitudinal < -3);
  assert.ok(on[15].weightTransfer.rearward < 0);
  assert.ok(on.some(s => s.tires.some(w => w.absFactor<.95)));
  assert.ok(off.every(s => s.tires.every(w => w.absFactor===1)));
  assert.ok(off.some(s => s.speed>5 && s.tires.some(w => w.slipRatio<-.9)));
  const end = on.find(s => s.speed<.01);
  assert.ok(end.position.x>29 && end.position.x<45);
  assert.ok(on.at(-1).speed<1e-8 && on.at(-1).position.x<off.at(-1).position.x);
  t.diagnostic(`100-0 km/h ${end.position.x.toFixed(2)} m, ${end.seconds.toFixed(3)} s (threshold 0.01 m/s)`);
});

test('load and combined friction bounds hold through a corner with braking and drive', () => {
  const car = mustangGT();
  const samples = run(createSimulation({vehicle:car,speed:20}),900,i =>
    ({steer:Math.sin(i/100),throttle:i<500?.9:0,brake:i>=500?.65:0}));
  for (const s of samples) {
    assert.ok(Math.abs(s.tires.reduce((sum,w) => sum+w.normal,0)-car.mass*9.80665)<1e-8);
    for (const w of s.tires) {
      assert.ok(w.normal>=0 && Math.hypot(w.longitudinalForce,w.lateralForce)<=w.limit+1e-8);
    }
  }
  assert.ok(samples[100].weightTransfer.frontRightward>0);
});

test('mild steady corner understeers and fast steering has lower gain', () => {
  const corner = speed => run(createSimulation({speed}),180,() => ({steer:.28,throttle:.12})).at(-1);
  const s = corner(16);
  assert.ok(s.controls.applied < corner(5).controls.applied);
  assert.ok(s.yawRate>0 && s.yawRate<s.velocity.forward*Math.tan(s.controls.applied)/mustangGT().wheelbase);
  assert.ok(Math.abs(s.tires[0].slipAngle)>Math.abs(s.tires[2].slipAngle));
});

test('independent TC and stability control, powered slide and countersteer recovery', t => {
  function scenario(tc,esc) {
    return run(createSimulation({speed:16,assists:{abs:false,tc,esc}}),450,i => {
      if (i<120) return {steer:.32,throttle:.18};
      if (i<204) return {steer:.32,throttle:1};
      if (i<284) return {steer:-.85};
      return {};
    });
  }
  const free = scenario(false,false), tc = scenario(true,false), esc = scenario(false,true);
  assert.ok(free.every(s => s.controls.throttleApplied===s.controls.throttle && s.tires.every(w => w.stabilityCommand===0)));
  assert.ok(tc.some(s => s.controls.throttleApplied<s.controls.throttle));
  assert.ok(esc.some(s => s.tires.some(w => w.stabilityCommand>0)));
  assert.ok(Math.abs(angle(free[203]))>.20 && Math.abs(angle(tc[203]))<Math.abs(angle(free[203])));
  assert.ok(Math.abs(angle(free.at(-1)))<.01 && Math.abs(free.at(-1).yawRate)<.01);
  t.diagnostic(`Sideslip at lift ${(Math.abs(angle(free[203]))*180/Math.PI).toFixed(1)} degrees; recovered speed ${free.at(-1).speed.toFixed(2)} m/s`);
});
