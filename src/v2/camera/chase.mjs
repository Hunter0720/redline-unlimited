import * as T from 'three';

export function chaseCamera() {
  const camera = new T.PerspectiveCamera(55,1,.12,6500);
  const desired = new T.Vector3(), look = new T.Vector3(), target = new T.Vector3();
  let orbit = 0;
  function update(sample,car,dt,snap=false) {
    const reach = Math.min(sample.speed/48,1);
    const heading = sample.heading + (sample.gear < 0 ? Math.PI : 0);
    const delta = Math.atan2(Math.sin(heading-orbit),Math.cos(heading-orbit));
    orbit += snap ? delta : delta*(1-Math.exp(-dt*5));
    const forwardX = -Math.sin(orbit), forwardZ = -Math.cos(orbit);
    const distance = 7+reach*3.2;
    desired.set(car.x-forwardX*distance,3.15+reach,car.z-forwardZ*distance);
    target.set(car.x+forwardX*(4+reach*5),.85,car.z+forwardZ*(4+reach*5));
    camera.position.lerp(desired,snap ? 1 : 1-Math.exp(-dt*7));
    look.lerp(target,snap ? 1 : 1-Math.exp(-dt*10));
    camera.lookAt(look);
  }
  return {camera,update};
}
