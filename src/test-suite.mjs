export const testPlan=[
 {name:'Acceleration and quarter mile',kind:'accel',mph:0,duration:35},
 ...[60,100].map(mph=>({name:mph+'–0 mph dry braking',kind:'brake',mph,duration:15})),
 ...[40,80,120].flatMap(mph=>[-1,1].map(side=>({name:mph+' mph steering '+(side<0?'left':'right'),kind:'steer',mph,side,duration:2}))),
 {name:'Slalom 40 mph',kind:'slalom',mph:40,duration:8},
 {name:'Emergency lane change 60 mph',kind:'lane',mph:60,duration:4},
 {name:'Combined braking and turning',kind:'combined',mph:80,duration:8},
 {name:'100–0 mph wet braking',kind:'brake',mph:100,wet:1,duration:20},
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
 case 'slalom':return {...hold,steer:.25*Math.sin(t*Math.PI)};
 case 'lane':return {...hold,steer:t<.6?.3:t<1.2?-.3:t<1.8?-.3:t<2.4?.3:0};
 case 'combined':return {throttle:0,brake:.85,steer:t<1?.3:0,target:0};
 default:return null;
 }
}
