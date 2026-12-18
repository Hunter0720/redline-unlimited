import * as T from 'three';
import { createSimulation } from './simulation.mjs';
import { mustangGT } from '../vehicle/mustang-gt.mjs';
import { drivingInput, pedals } from '../controls/input.mjs';
import { chaseCamera } from '../camera/chase.mjs';
import { vehicleModel } from '../rendering/vehicle.mjs';
import { provingGround } from '../world/proving-ground.mjs';
import { motorAudio } from '../audio/motor.mjs';

const el=id=>document.getElementById(id);
const profile=mustangGT();
const renderer=new T.WebGLRenderer({canvas:el('road'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xfff8e6,0x777c86,2));
const sun=new T.DirectionalLight(0xffedd0,2.5);
sun.position.set(-150,220,90);scene.add(sun);
provingGround(scene);
const car=vehicleModel(profile), chase=chaseCamera(), audio=motorAudio();
scene.add(car.root);
let sim,sample,lastTime,refresh=0;
function reset() {
  sim=createSimulation({vehicle:profile,assists:sim?.assists});
  sample=sim.step();
  car.pose(sample,0);chase.update(sample,car.root.position,0,true);
  refresh=0;
}
reset();
const readInput=drivingInput(reset);
el('reset').onclick=reset;
el('sound').onclick=async event=>{
  const button=event.currentTarget;
  button.disabled=true;
  try {button.setAttribute('aria-pressed',String(await audio.toggle()));}
  catch {el('status').textContent='Browser audio unavailable.';}
  finally {button.disabled=false;}
};
document.querySelectorAll('[data-assist]').forEach(button=>{
  const name=button.dataset.assist;
  button.onclick=()=>{
    sim.assists[name]=!sim.assists[name];
    button.setAttribute('aria-pressed',String(sim.assists[name]));
  };
});
function resize() {
  const canvas=renderer.domElement;
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  chase.camera.aspect=canvas.clientWidth/canvas.clientHeight;
  chase.camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
document.addEventListener('visibilitychange',()=>{lastTime=undefined;});
const fixed=(v,n=1)=>v.toFixed(n);
function instruments(input) {
  el('speed').textContent=Math.round(sample.speed*3.6);
  el('gear').textContent=sample.gear<0?'R':sample.gear;
  el('rpm').textContent=Math.round(sample.rpm);
  el('needle').style.transform='scaleX('+Math.min(sample.rpm/7700,1)+')';
  el('device').textContent=input.pad?'Controller':'Keyboard';
  el('bindings').innerText=input.pad?'RT / LT drive · L stick steer\nA brake · Y reset':'W / S or ↑ / ↓ drive · A / D or ← / → steer\nSpace brake · R reset';
  if(!document.querySelector('details').open) return;
  const s=sample;
  el('telemetry').textContent=[
    'Tick '+s.tick+'   •   120 Hz',
    'X / Y       '+fixed(s.position.x)+' / '+fixed(s.position.y)+' m',
    'Accel X / Y '+fixed(s.acceleration.longitudinal)+' / '+fixed(s.acceleration.lateral)+' m/s²',
    'Yaw rate    '+fixed(s.yawRate,2)+' rad/s',
    'Steer       '+fixed(s.controls.applied,3)+' rad',
    'Torque      '+fixed(s.engineTorque,0)+' N·m',
    'Pedals      '+fixed(s.controls.throttle*100,0)+'% / '+fixed(s.controls.brake*100,0)+'%',
    '', 'Wheel   Load N    Slip    Grip %',
    ...s.tires.map(w=>w.id+'      '+fixed(w.normal,0).padStart(4)+'    '+fixed(w.slipRatio,2).padStart(5)+'    '+fixed(w.utilization*100,0).padStart(3))
  ].join('\n');
}
// Engineering readers receive a copy of the latest authoritative physics sample.
export const readTelemetry=()=>structuredClone(sample);
el('status').textContent='';
renderer.setAnimationLoop(time=>{
  const dt=lastTime===undefined?0:Math.min(.1,(time-lastTime)/1000);
  lastTime=time;
  const input=readInput();
  sim.advance(dt,()=>pedals(input,sample),s=>{sample=s;car.pose(s,1/120);});
  chase.update(sample,car.root.position,dt);audio.update(sample);
  if(time>=refresh){instruments(input);refresh=time+75;}
  renderer.render(scene,chase.camera);
});
