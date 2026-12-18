// Controlled steering actuator tests, independent of rendering.
import {steering,cornering,combinedGrip} from './vehicle.mjs';
export function steeringResponse(mph,input=.35,grip=9.81){
 const speed=mph/2.236936,dt=1/120;let angle=0,heading=0,peakG=0,response=null;
 const target=-input*.58/(1+speed*.012);
 for(let i=1;i<=120;i++){
  angle=steering(angle,input,speed,dt);
  if(response===null&&Math.abs(angle)>=Math.abs(target)*.9)response=i*dt;
  const force=combinedGrip(0,cornering(speed,angle,grip,true)*speed,grip);
  heading+=force.lateral/speed*dt;peakG=Math.max(peakG,Math.abs(force.lateral)/9.81);
 }
 return {mph,input,targetAngle:target,actualAngle:angle,response90Seconds:response,headingChangeRadians:heading,peakG};
}
export function steeringSuite(){return [40,80,120].flatMap(mph=>[-.35,.35].map(input=>steeringResponse(mph,input)))}
