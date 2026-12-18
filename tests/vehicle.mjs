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
