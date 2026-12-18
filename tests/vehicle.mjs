import assert from 'node:assert/strict';
import {steering,cornering,pilotCommand} from '../src/vehicle.mjs';
assert(steering(0,1,40,1/120)<0);
assert(steering(0,-1,40,1/120)>0);
assert(cornering(40,.4,9.81,true)>cornering(40,.4,9.81,false));
assert.equal(cornering(0,.4,9.81,true),0);
const c=pilotCommand({x:0,z:0,h:0,speed:0,point:{x:0,z:10},direction:{dot:()=>1},future:{},look:10});assert.equal(c.throttle,1);assert.equal(c.brake,0);console.log('Vehicle math checks passed');

import {combinedGrip,predictiveSpeed} from '../src/vehicle.mjs';
const g=combinedGrip(10,14,10);assert(Math.hypot(g.longitudinal,g.lateral)<=10+1e-9);assert.deepEqual(combinedGrip(3,4,10),{longitudinal:3,lateral:4});assert.equal(predictiveSpeed(()=>({d:{dot:()=>1}}),0,1000,9.81),65);

import {steeringSuite} from '../src/diagnostics.mjs';
for(const result of steeringSuite()){assert(result.response90Seconds<.15);assert(result.peakG<=1+1e-9);assert(Math.sign(result.actualAngle)===-Math.sign(result.input));}

import {tireLoads,loadGrip,suspensionAxis} from '../src/vehicle.mjs';
const braking=tireLoads(-1,0),accelerating=tireLoads(1,0);assert(braking.fl+braking.fr>.54);assert(accelerating.rl+accelerating.rr>.46);for(const l of [braking,accelerating,tireLoads(1,2)]){assert(Math.abs(Object.values(l).reduce((a,b)=>a+b,0)-1)<1e-9);assert(Object.values(l).every(n=>n>=0));assert(loadGrip(l)<=1+1e-9)}let p={position:0,velocity:0};for(let i=0;i<240;i++)p=suspensionAxis(p.position,p.velocity,.05,1/120);assert(Math.abs(p.position-.05)<.001);

import {axleBalance} from '../src/vehicle.mjs';
const neutral=axleBalance(tireLoads(0,0),9.81,0,0);assert.equal(neutral.understeer,0);assert.equal(neutral.oversteer,0);const power=axleBalance(tireLoads(.5,0),9.81,8,4);assert(power.rearUse>power.frontUse);assert(power.oversteer>0);const stop=axleBalance(tireLoads(-.5,0),9.81,-9,7);assert(stop.understeer>0);

import {axleForces} from '../src/vehicle.mjs';
import {testPlan,labTarget} from '../src/test-suite.mjs';
import {analyzeRun} from '../src/engineering.mjs';
for(const wet of [0,.3])for(const a of [-15,0,15])for(const b of [-15,0,15]){const f=axleForces(tireLoads(a/15,b/15),9.81*(1-wet),a,b);assert(f.frontDelivered<=1+1e-9);assert(f.rearDelivered<=1+1e-9);assert(Number.isFinite(f.lateral));}
assert.equal(testPlan.length,20);assert.equal(new Set(testPlan.map(t=>t.name)).size,20);assert.equal(axleBalance(tireLoads(0,0),9.81,20,0).oversteer,0);
const goal=labTarget({kind:'skidpad'},0,0,{x:0,z:0});assert(Math.abs(Math.hypot(goal.x,goal.z-40)-40)<1e-9);assert(goal.x>0);
const review=analyzeRun([{test:'Dry skidpad',testTime:.1,frontDelivered:1.1,fps:60}], [{name:'Dry skidpad',duration:2,completed:true,meanRadiusError:3}])[0];assert(review.flags.includes('Delivered axle force exceeds capacity'));assert(review.flags.includes('Incomplete telemetry'));assert(review.flags.includes('Skidpad radius tracking failed'));

import {axleSlip,yawResponse} from '../src/vehicle.mjs';
assert.equal(axleSlip(0,0,0,0).valid,false);assert.equal(axleSlip(20,0,0,0).frontSlip,0);assert(Math.abs(axleSlip(20,2,.3,.1).frontSlip+axleSlip(20,-2,-.3,-.1).frontSlip)<1e-9);assert(yawResponse(0,1,20,0,1/120,false).rate<1);

import {limitVelocity} from '../src/vehicle.mjs';
for(const limit of [4,7,10])for(const dt of [1/120,.1])for(const x of [-40,0,40]){const m=limitVelocity(20,3,x,20,limit,dt);assert(Math.hypot(m.vx-20,m.vz-3)<=limit*dt+1e-9);assert(Math.hypot(m.ax,m.az)<=limit+1e-9);}
const independent=analyzeRun([{test:'motion',testTime:.1,vx:0,vz:0,fps:60},{test:'motion',testTime:.2,vx:2,vz:0,fps:60}],[{name:'motion',duration:.2,completed:true}])[0];assert(independent.peakVelocityG>2);assert(independent.flags.includes('Independent velocity acceleration exceeds threshold'));
