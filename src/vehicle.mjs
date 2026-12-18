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

 // Quasi-static load transfer. Values are fractions of total vehicle weight.
export function tireLoads(longG,latG,front=.54,cg=.55,wheelbase=2.72,track=1.62){
 const f=clamp(front-longG*cg/wheelbase,.08,.92),r=1-f;
 const shift=latG*cg/track;
 const fs=clamp(shift*f,-f/2,f/2),rs=clamp(shift*r,-r/2,r/2);
 return {fl:f/2+fs,fr:f/2-fs,rl:r/2+rs,rr:r/2-rs};
}
export function loadGrip(loads){
 return Object.values(loads).reduce((sum,n)=>sum+.25*Math.pow(Math.max(0,n)*4,.9),0);
}
export function suspensionAxis(position,velocity,target,dt){
 const omega=12,damping=.82;
 velocity+=(omega*omega*(target-position)-2*damping*omega*velocity)*dt;
 return {position:position+velocity*dt,velocity};
}

export function axleBalance(loads,limit,longitudinal,lateral,awd=false,hand=false){
 const front=loads.fl+loads.fr,rear=loads.rl+loads.rr;
 const capacity=(a,b)=>limit*.25*(Math.pow(4*a,.9)+Math.pow(4*b,.9));
 const frontLong=longitudinal<0?longitudinal*.68:awd?longitudinal*.45:0;
 const rearLong=longitudinal-frontLong;
 const frontUse=Math.hypot(frontLong,lateral*.54)/Math.max(.01,capacity(loads.fl,loads.fr));
 const rearUse=Math.hypot(rearLong,lateral*.46)/Math.max(.01,capacity(loads.rl,loads.rr)*(hand?.55:1));
 const turning=clamp(Math.abs(lateral)/2,0,1);
 return {frontUse,rearUse,understeer:turning*clamp((frontUse-.85)*.7,0,.45),oversteer:turning*clamp((rearUse-.85)*.65,0,.5)};
}

export function axleForces(loads,limit,longitudinal,lateral,awd=false,hand=false){const cap=(a,b)=>limit*.25*(Math.pow(4*a,.9)+Math.pow(4*b,.9));const fl=longitudinal*(longitudinal<0?.68:awd?.45:0);const front=combinedGrip(fl,lateral*.54,cap(loads.fl,loads.fr));const rear=combinedGrip(longitudinal-fl,lateral*.46,cap(loads.rl,loads.rr)*(hand?.55:1));return {longitudinal:front.longitudinal+rear.longitudinal,lateral:front.lateral+rear.lateral,frontDelivered:Math.hypot(front.longitudinal,front.lateral)/Math.max(.01,cap(loads.fl,loads.fr)),rearDelivered:Math.hypot(rear.longitudinal,rear.lateral)/Math.max(.01,cap(loads.rl,loads.rr)*(hand?.55:1)),frontLong:front.longitudinal,frontLat:front.lateral,rearLong:rear.longitudinal,rearLat:rear.lateral};}

// First-order yaw inertia and bounded stability correction; not a full tire solver.
export function yawResponse(current,target,speed,slip,dt,stability){const correction=stability?clamp(slip*2.2,-.35,.35):0;const desired=target+correction;const tau=.075+Math.min(.09,Math.abs(speed)*.0015);return {rate:current+(desired-current)*(1-Math.exp(-dt/tau)),correction};}

// Bicycle-model slip estimates, in radians, using body-frame velocity and yaw.
export function axleSlip(forward,lateral,yaw,steer){if(forward<2)return {frontSlip:0,rearSlip:0,valid:false};return {frontSlip:steer-Math.atan2(lateral+1.25*yaw,forward),rearSlip:-Math.atan2(lateral-1.47*yaw,forward),valid:true};}

// Bound the world-space velocity change, including heading rotation and slip correction.
export function limitVelocity(vx,vz,targetX,targetZ,limit,dt){const dx=targetX-vx,dz=targetZ-vz;const g=combinedGrip(dx/dt,dz/dt,limit);return {vx:vx+g.longitudinal*dt,vz:vz+g.lateral*dt,ax:g.longitudinal,az:g.lateral,requestedG:Math.hypot(dx,dz)/dt/9.81};}
