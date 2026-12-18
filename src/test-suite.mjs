export const testPlan=[
 {name:'Acceleration and quarter mile',kind:'accel',mph:0,duration:35},
 ...[60,100].map(mph=>({name:mph+'–0 mph dry braking',kind:'brake',mph,duration:15})),
 ...[40,80,120].flatMap(mph=>[-1,1].map(side=>({name:mph+' mph steering '+(side<0?'left':'right'),kind:'steer',mph,side,duration:2}))),
 {name:'Slalom 40 mph',kind:'slalom',mph:40,duration:8},
 {name:'Emergency lane change 60 mph',kind:'lane',mph:60,duration:4},
 {name:'Combined braking and turning',kind:'combined',mph:80,duration:8},
 {name:'100–0 mph wet braking',kind:'brake',mph:100,wet:1,duration:20},
 {name:'Dry skidpad 35 mph',kind:'skidpad',mph:35,duration:20},
 {name:'Unassisted combined braking and turning',kind:'combined',mph:80,duration:8,unassisted:true},
 {name:'Unassisted steering 80 mph',kind:'steer',mph:80,side:1,duration:3,unassisted:true},
 {name:'Assisted slide recovery',kind:'recovery',mph:50,duration:8},
 {name:'Unassisted slide recovery',kind:'recovery',mph:50,duration:8,unassisted:true},
 {name:'Dry circuit',kind:'circuit',mph:0,duration:180},
 {name:'Wet circuit',kind:'circuit',mph:0,wet:1,duration:180}
];
export function testCommand(test,t,speed){
 const target=test.mph/2.236936;
 const hold={throttle:Math.max(0,Math.min(1,(target-speed)/4)),brake:Math.max(0,Math.min(1,(speed-target)/4)),steer:0,target};
 switch(test.kind){
 case 'accel':return {throttle:1,brake:0,steer:0,target:65};
 case 'brake':return {throttle:0,brake:1,steer:0,target:0};
 case 'steer':return {...hold,steer:t<.65?test.side*.35:0};
 case 'slalom':case 'lane':case 'skidpad':return {...hold,steer:0};
 
 case 'recovery':return {...hold,throttle:t<1?.35:0,brake:0,steer:t<1?.65:0,hand:t>.25&&t<1};
 case 'combined':return {throttle:0,brake:.85,steer:t<1?.3:0,target:0};
 default:return null;
 }
}

// Closed-loop path targets in laboratory coordinates; x is forward at launch.
export function labTarget(test,x,z,origin){const d=x-origin.x;if(test.kind==='slalom')return {x:x+12,z:origin.z+2.8*Math.sin((d+12)*Math.PI/18)};if(test.kind==='lane'){const q=d+15;return {x:x+15,z:origin.z+3.5*Math.max(0,Math.min(1,(q-15)/20,(95-q)/20))};}if(test.kind==='skidpad'){const cx=origin.x,cz=origin.z+40,a=Math.atan2(z-cz,x-cx)+.3;return {x:cx+40*Math.cos(a),z:cz+40*Math.sin(a)};}return null;}
