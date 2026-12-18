import * as T from 'three';

export function provingGround(scene) {
  scene.background = new T.Color(0xbad9df);
  scene.fog = new T.FogExp2(0xd2d6c8,.00072);
  const floor = new T.Mesh(new T.PlaneGeometry(8000,8000),new T.MeshLambertMaterial({color:0xb0a38b}));
  floor.rotation.x = -Math.PI/2;
  scene.add(floor);
  const grid = new T.GridHelper(4400,220,0x938c79,0x938c79);
  grid.position.y=.008;
  scene.add(grid);

  const nodes = [[0,140],[0,-140],[60,-290],[240,-370],[420,-290],[475,-100],
    [370,55],[410,220],[265,365],[80,340],[10,245]];
  const curve = new T.CatmullRomCurve3(nodes.map(([x,z])=>new T.Vector3(x,0,z)),true);
  const count = 640;
  function ribbon(inner,outer,height,color,alternate=false) {
    const coords=[], indices=[], colors=[];
    const tones=[new T.Color(color),new T.Color(0xeee5d3)];
    for (let i=0;i<count;i++) {
      const base=coords.length/3;
      for (const j of [i,i+1]) {
        const u=(j%count)/count, p=curve.getPointAt(u), t=curve.getTangentAt(u);
        for (const offset of [inner,outer]) {
          coords.push(p.x-t.z*offset,height,p.z+t.x*offset);
          tones[alternate ? Math.floor(i/2)%2 : 0].toArray(colors,colors.length);
        }
      }
      indices.push(base,base+1,base+2,base+1,base+3,base+2);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  }
  ribbon(-10,10,.03,0x414a50);
  for (const side of [-1,1]) {
    ribbon(side*9.65,side*9.88,.046,0xf2e9ce);
    ribbon(side*10,side*10.85,.039,0xbb6349,true);
  }
  const stripe=new T.PlaneGeometry(1.22,.9);
  for (let i=0;i<16;i++) {
    const tile=new T.Mesh(stripe,new T.MeshBasicMaterial({color:i%2?0xe4dfcf:0x20282a}));
    tile.position.set((i-7.5)*1.22,.055,-8);
    tile.rotation.x=-Math.PI/2;
    scene.add(tile);
  }
  // Distant silhouettes provide orientation without introducing road obstacles.
  for(let i=0;i<40;i++) {
    const a=i*2.39996, r=2650+200*Math.sin(i*3.1);
    const hill=new T.Mesh(new T.ConeGeometry(420+100*Math.sin(i),220+105*Math.cos(i*1.8),7),
      new T.MeshLambertMaterial({color:i%2 ? 0x917c69 : 0x9d8975,flatShading:true}));
    hill.position.set(Math.sin(a)*r,40,Math.cos(a)*r);
    scene.add(hill);
  }
}
