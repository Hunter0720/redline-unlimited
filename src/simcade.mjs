import {clamp,combinedGrip} from './vehicle.mjs';
// Original simcade control layer; not Forza source or measured parameters.
export function raceSteering(current,input,speed,dt,assisted=true){
 const v=Math.abs(speed), shaped=Math.sign(input)*Math.pow(Math.abs(input),assisted?1.25:1);
 const target=-shaped*.60/(1+v*.018);
 return current+(target-current)*(1-Math.exp(-dt*(Math.abs(input)>.01?18:26)));
}
export function raceForces({forward,lateral,steer,accel,brake,limit,hand,assisted}){
 const v=Math.abs(forward), direction=Math.sign(forward)||1;
 const yaw=forward*Math.tan(steer)/2.72;
 const longitudinal=clamp(accel,-limit*(assisted?.94:.88),limit);
 const available=Math.sqrt(Math.max(0,limit*limit-longitudinal*longitudinal));
 const demand=yaw*forward-lateral*(hand?1.2:assisted?5:2.8);
 const side=clamp(demand,-available,available);
 const targetYaw=clamp(yaw,-limit/Math.max(3,v),limit/Math.max(3,v))*(hand?1.18:1);
 return {longitudinal,lateral:side,targetYaw:targetYaw*(brake>.05?1-.22*brake:1),direction};
}
