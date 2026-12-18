import * as T from 'three';

// Adapter contract: local -Z is the nose, +Y is up, origin is at ground
// level below the centre of mass. Keep one steer pivot per rolling wheel.
export function vehicleModel(car) {
  const root = new T.Group(), body = new T.Group();
  root.add(body);
  const material = color => new T.MeshStandardMaterial({color,roughness:.38,metalness:.23});
  const paint=material(0xf16b3e), glass=material(0x263c47), dark=material(0x242828);
  function shell(sections,mat) {
    const points=[],indices=[];
    for(const [z,width,bottom,top,roofWidth] of sections)
      points.push(-width,bottom,z,width,bottom,z,roofWidth,top,z,-roofWidth,top,z);
    for(let i=0;i<sections.length-1;i++) for(let j=0;j<4;j++) {
      const a=i*4+j,b=i*4+(j+1)%4;
      indices.push(a,a+4,b,b,a+4,b+4);
    }
    const last=points.length/3-4;
    indices.push(0,1,2,0,2,3,last,last+2,last+1,last,last+3,last+2);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);
    geo.computeVertexNormals();
    mat.side=T.DoubleSide;
    body.add(new T.Mesh(geo,mat));
  }
  shell([[-2.27,.78,.36,.62,.78],[-1.65,.92,.31,.79,.88],
    [.75,.93,.31,.88,.87],[2.18,.88,.38,.83,.84]],paint);
  shell([[-.83,.82,.77,.80,.79],[-.16,.82,.80,1.32,.67],
    [.63,.81,.82,1.35,.68],[1.39,.80,.84,.86,.77]],glass);
  function box(w,h,d,x,y,z,mat) {
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);body.add(m);
  }
  box(1.32,.035,.75,0,1.35,.24,paint);
  box(1.79,.085,.22,0,.92,2.01,dark);
  box(1.58,.15,.04,0,.63,2.19,dark);
  for(const side of [-1,1]) {
    for(let i=0;i<3;i++) box(.064,.12,.055,side*(.53+i*.095),.68,2.22,material(0xff3427));
    box(.43,.065,.04,side*.54,.59,-2.28,material(0xfff2bc));
  }
  const wheels=[];
  for(let i=0;i<4;i++) {
    const front=i<2, side=i%2 ? 1 : -1;
    const pivot=new T.Group(), roll=new T.Group();
    pivot.position.set(side*(front?car.frontTrack:car.rearTrack)/2,car.radius,
      -(front?1-car.frontFraction:-car.frontFraction)*car.wheelbase);
    root.add(pivot);pivot.add(roll);
    const tire=new T.Mesh(new T.CylinderGeometry(car.radius,car.radius,.25,24),dark);
    tire.rotation.z=Math.PI/2;
    roll.add(tire);
    const hub=new T.Mesh(new T.CylinderGeometry(.21,.21,.26,12),material(0x9ea5a6));
    hub.rotation.z=Math.PI/2;roll.add(hub);
    const spoke=new T.Mesh(new T.BoxGeometry(.265,.065,.38),dark);roll.add(spoke);
    wheels.push({pivot,roll});
  }
  const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x20282b,transparent:true,opacity:.35,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.12,2.4,1);shadow.position.y=.07;root.add(shadow);
  function pose(s,dt) {
    root.position.set(-s.position.y,0,-s.position.x);
    root.rotation.y=s.heading;
    wheels.forEach(({pivot,roll},i)=>{
      pivot.rotation.y=i<2?s.controls.applied:0;
      roll.rotation.x-=s.tires[i].omega*dt;
    });
  }
  return {root,pose};
}
