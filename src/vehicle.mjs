// Pure vehicle math; no DOM or renderer dependencies.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function steering(current,input,speed,dt){
  const target=-input*.58/(1+Math.abs(speed)*.012);
  return current+(target-current)*(1-Math.exp(-dt*(Math.abs(input)>.01?22:24)));
}
export function cornering(speed,steer,limit,assist){
  const cap=limit*(assist?1.55:1.25)/Math.max(2,Math.abs(speed));
  return clamp(speed*Math.tan(steer)/2.72,-cap,cap);
}
export function pilotCommand({x,z,h,speed,point,direction,future,look}){
  const angle=Math.atan2(point.x-x,point.z-z);
  const err=Math.atan2(Math.sin(angle-h),Math.cos(angle-h));
  const bend=Math.acos(clamp(direction.dot(future),-1,1));
  const target=Math.min(65,Math.sqrt(9.81*look/Math.max(.035,bend)));
  return {steer:clamp(-err*2.5,-1,1),throttle:clamp((target-speed)/8,0,1),brake:clamp((speed-target)/6,0,1),target};
}

export function combinedGrip(longitudinal,lateral,limit){
  const magnitude=Math.hypot(longitudinal,lateral);
  const scale=magnitude>limit?limit/magnitude:1;
  return {longitudinal:longitudinal*scale,lateral:lateral*scale};
}
export function predictiveSpeed(sample,u,length,grip){
  const spacing=5, braking=Math.max(2,grip*.65), lateral=Math.max(2,grip*.8);
  let target=65;
  for(let distance=0;distance<=180;distance+=spacing){
    const a=sample(u+distance/length).d,b=sample(u+(distance+spacing)/length).d;
    const curvature=Math.acos(clamp(a.dot(b),-1,1))/spacing;
    const corner=Math.min(65,Math.sqrt(lateral/Math.max(.0001,curvature)));
    target=Math.min(target,Math.sqrt(corner*corner+2*braking*distance));
  }
  return target;
}
