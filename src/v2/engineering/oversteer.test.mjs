import test from 'node:test';
import assert from 'node:assert/strict';
import { cases,maneuver,metrics } from './oversteer.mjs';

const traces = Object.fromEntries(cases.map(name=>[name,maneuver(name)]));
test('power oversteer loads the rear tires with assists disabled',()=>{
  const entry=traces.power[203];
  assert.ok(entry.sideslip < -10 && entry.yaw > 35);
  for(const rows of Object.values(traces)) for(const s of rows) {
    assert.equal(s.throttle,s.pedal);
    for(const w of s.tires) {
      assert.ok(Math.hypot(w.fx,w.fy)<=w.limit+1e-7);
      assert.equal(w.abs,1);
      assert.equal(w.esc,0);
      assert.equal(w.brake,0);
    }
  }
});
test('opposite lock catches a slide earlier than a straight-wheel lift',()=>{
  const catchResult=metrics(traces.counter), lift=metrics(traces.lift);
  assert.equal(traces.counter[230].steer,-.85);
  assert.ok(traces.counter[230].applied<0);
  assert.ok(catchResult.recovery>0 && catchResult.recovery<1.5);
  assert.ok(lift.recovery>catchResult.recovery && lift.recovery<3.6);
  assert.ok(catchResult.peakSlip<lift.peakSlip);
});
test('throttle modulation rescues a maneuver that spins under full power',()=>{
  const mod=metrics(traces.modulate), power=metrics(traces.power);
  assert.equal(traces.modulate[250].steer,traces.power[250].steer);
  assert.equal(traces.modulate[250].throttle,.28);
  assert.ok(mod.recovery>0 && mod.peakSlip<45);
  assert.ok(power.peakSlip>90 && power.recovery===null);
});
test('driver can sustain and exit a powered drift',()=>{
  const hold=traces.sustain.slice(204,444);
  assert.ok(hold.filter(s=>s.sideslip < -8 && s.sideslip > -35 && s.speed>8).length>=216);
  assert.ok(hold.some(s=>s.throttle>.25) && hold.some(s=>s.applied<0));
  const exit=metrics(traces.sustain,444);
  assert.ok(exit.recovery>0 && exit.recovery<1.5);
});
test('developing spin can be caught while poor inputs continue rotating',()=>{
  const caught=metrics(traces.lateCatch,228);
  assert.ok(caught.atIntervention.sideslip < -18);
  assert.ok(caught.peakSlip<35 && caught.recovery>0 && caught.recovery<1.8);
  assert.ok(metrics(traces.spin).peakSlip>100);
});
test('sudden traction recovery builds tire force progressively',()=>{
  const m=metrics(traces.gripStep);
  assert.ok(m.forceStep>10 && m.forceStep<500);
  assert.ok(traces.gripStep[216].tires[3].limit>traces.gripStep[203].tires[3].limit);
});
