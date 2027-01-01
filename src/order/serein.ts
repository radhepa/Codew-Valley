import * as T from "three";
import { Sculpture, type Joint, type Point } from "../combat/sculpt.ts";
import { COUNCIL } from "./council.ts";

const {sin,cos,PI,min,max}=Math;
const {smoothstep,lerp}=T.MathUtils;
const sea=0x109985,deep=0x17465c,jade=0x40c9ab,pearl=0xffe6ac;
const brass=0xd38525,gold=0xffbc40,honey=0xffdf77,ink=0x242036;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

function sweep(j:Joint,p:Point[],w:number[],c:number) {
  for(let i=0;i<p.length-1;i++)j.rod(c,p[i],p[i+1],w[i],w[i+1],"steel",7);
}
/** A heron’s crown, a fish’s fins, and seven water drops set in beaten gold. */
function head(){
  const g=new Sculpture(),j=g.body;
  j.oval(deep,[0,-82,-266],839,735,907,"rock",12);
  j.oval(sea,[0,48,-77],867,713,865,"leaf",12);
  j.oval(jade,[0,103,203],701,583,690,"leaf",10);
  // Curved upper jaw and a cream throat, with an ink seam between them.
  j.oval(pearl,[0,-436,208],702,375,818,"husk",12);
  j.oval(ink,[0,-327,428],712,242,693,"plain",12);
  j.oval(sea,[0,-176,413],756,357,762,"leaf",12);
  j.oval(jade,[0,-111,553],719,275,653,"leaf",12);
  j.tuft(gold,[0,-141,1198],[0,562,565],166,65,"steel");
  j.tuft(pearl,[0,-178,1227],[0,115,1133],71,26,"steel");
  const eyes=[];
  for(const s of [-1,1]){
    const p=(x:number,y:number,z:number):Point=>[s*x,y,z];
    // Dark lip, cheek bar, gold rim, amber iris, inky pupil and a sun glint.
    j.oval(deep,p(578,79,484),295,331,330,"plain",10);
    j.oval(gold,p(560,117,595),270,283,308,"steel",10);
    const eye=j.joint("eye"+s,p(554,96,681));
    eye.oval(ink,p(564,110,662),236,257,262,"plain",12);
    eye.oval(0xff8c23,p(554,92,706),202,217,245,"steel",12);
    eye.oval(honey,p(521,52,743),174,152,223,"steel",12);
    eye.oval(0x302034,p(533,124,825),110,174,166,"plain",10);
    eye.oval(0xfffced,p(490,206,954),42,54,57,"plain",6);
    eyes.push(eye);
    j.oval(deep,p(239,-86,1112),81,52,67,"plain",6);
    j.oval(ink,p(236,-93,1138),44,31,47,"plain",6);
    j.tuft(gold,p(237,317,772),p(1011,656,141),132,84,"steel");
    j.tuft(honey,p(300,354,769),p(976,686,191),44,55,"steel");
    j.tuft(sea,p(655,-21,273),p(1242,537,-939),374,163,"leaf");
    for(let k=0;k<5;k++){
      const y=478-226*k;
      j.tuft(k%2?deep:sea,p(549,y*.43,-56),p(1247+160*sin(k*.9),y*1.68,-827),253,113,"leaf");
      j.tuft(k%2?0x2db2a1:jade,p(705,y*.37,42),p(1250+160*sin(k*.9),y*1.68,-819),133,99,"leaf");
      j.rod(k%2?brass:gold,p(763,y*.46,51),p(1256+160*sin(k*.9),y*1.66,-795),32,10,"steel",6);
    }
    // Tall swept horns, banded at the base.
    sweep(j,[p(419,421,-193),p(664,833,-332),p(601,1172,-591),p(358,1484,-783)],[216,174,115,10],brass);
    sweep(j,[p(412,489,-68),p(644,832,-206),p(579,1178,-508),p(349,1486,-786)],[143,80,55,6],gold);
    j.rod(deep,p(447,484,-207),p(498,585,-259),226,220,"steel",9);
    j.rod(gold,p(489,570,-249),p(511,623,-266),224,220,"steel",9);
    j.oval(gold,p(696,-221,462),99,102,139,"steel",7);
    j.oval(0xfc7165,p(709,-216,521),66,73,97,"steel",7);
    for(let k=0;k<6;k++)
      j.oval(k===0?honey:pearl,p(234+52*k,-205+13*k,1141-33*k),33-k*2,29-k,25,"steel",5);
    sweep(j,[p(603,-245,811),p(1024,-188,872),p(1434,32,792),p(1636,216,688),p(1640,375,580)],
      [39,31,28,19,3],gold);
  }
  j.tuft(brass,[0,206,830],[0,1146,-22],281,123,"steel");
  j.tuft(honey,[0,214,854],[0,1123,38],236,130,"steel");
  j.tuft(deep,[0,346,779],[0,997,187],151,102,"steel");
  j.tuft(0x6fffc7,[0,402,780],[0,900,307],115,106,"steel");
  j.oval(honey,[0,1173,-38],74,79,73,"steel");
  g.villageDyes().finish();
  return {root:g,eyes};
}
function vertebra(kind:number) {
  const g=new Sculpture(),j=g.body;
  j.tuft(jade,[0,542,398],[0,668,-515],329,102,"leaf");
  j.tuft(0xf4ce97,[0,-517,207],[0,-677,-618],314,88,"husk");
  for(const s of [-1,1]){
    j.tuft(kind?brass:0x39b994,[s*501,238,382],[s*606,198,-505],213,106,"leaf");
    if(kind){
      j.oval(gold,[s*617,12,0],110,219,210,"steel",8);
      j.tuft(gold,[s*531,211,-58],[s*791,345,-599],129,54,"steel");
    }else{
      j.tuft(0x167c74,[s*545,54,209],[s*676,-12,-501],145,64,"leaf");
      j.tuft(jade,[s*601,124,171],[s*679,5,-390],66,61,"leaf");
    }
  }
  j.tuft(kind?gold:0x226574,[0,466,208],[0,kind?965:761,-492],145,117,"steel");
  return g.villageDyes().finish();
}

/** The clock comes alive one escapement at a time. Its seven jewels use
 * the exact enamel colours on the teachers' pins and the tower steps. */
function dial(){
  const g=new Sculpture(),j=g.body;
  const arc=(r:number,a:number):Point=>[r*sin(a),r*cos(a),0];
  for(let i=0;i<84;i++){
    const a=i*PI/42,b=(i+1)*PI/42;
    j.rod(gold,arc(4120,a),arc(4120,b),26,26,"steel",6);
    j.rod(honey,arc(3980,a),arc(3980,b),9,9,"steel",5);
    if(i%7===0){
      j.tuft(gold,arc(3920,a),arc(3420,a),100,29,"steel");
      j.tuft(honey,arc(4075,a),arc(i%21===0?4630:4420,a),86,23,"steel");
    }else j.rod(gold,arc(3990,a),arc(3880,a),20,16,"steel",5);
  }
  const group=g.finish();
  group.material.emissive.setHex(0xd37709);
  group.material.emissiveIntensity=.85;
  for(let i=0;i<7;i++){
    const stone=new T.Mesh(new T.OctahedronGeometry(.155,0),new T.MeshBasicMaterial({color:COUNCIL[i].light}));
    stone.position.fromArray(arc(4120,(i-3)*PI*2/7)).multiplyScalar(.001);
    stone.position.z=.067;
    stone.scale.set(1,1.68,1);
    stone.rotation.z=-(i-3)*PI*2/7;
    group.add(stone);
  }
  group.position.set(0,3.79,-10.86);
  return group;
}

const links=48;

/** A rotation from the resting axis keeps each scale banked to the path
 * even on the vertical turns. The whole tail should never roll with a nod. */
const sides=16,ringSize=sides+1;

/** A wrap of overlapping scales down the back. Offset alternating rows by
 * half a scale. The belly has broad scutes following the animated rings. */
function scaleMap(){
  const w=96,h=64;
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const belly=x>=36&&x<60;
    const u=(x+(y&8?6:0))%12;
    const edge=min(u,11-u)>>1;
    const row=(y%8)-edge;
    const ridge=(row+8)%8;
    const glint=ridge===1&&u>2&&u<8;
    let value=ridge===0?148:glint?255:ridge===7?177:ridge===1?237:213;
    if(belly)value=y%8===7?163:y%8===0?250:228;
    const p=(x+w*y)*4;
    data[p]=value;
    data[p+1]=min(255,value+(belly?0:5));
    data[p+2]=min(255,value+(belly?0:13));
    data[p+3]=255;
  }
  const map=new T.DataTexture(data,w,h);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.NearestFilter;
  map.minFilter=T.NearestMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
class Mantle {
  private position=new T.BufferAttribute(new Float32Array((links+1)*ringSize*3),3).setUsage(T.DynamicDrawUsage);
  private normal=v(0,1,0);
  private side=v(1,0,0);
  private heading=v();
  private readonly forward=v(0,0,1);
  private readonly bank=new T.Quaternion();
  private tip=v();
  private frame=new T.Matrix4();
  private axes=Array.from({length:sides},(_,k)=>v(sin(k*PI/8),cos(k*PI/8),0));
  readonly skin:T.Mesh;
  readonly jewels:T.InstancedMesh;
  constructor(){
    const g=new T.BufferGeometry();
    const index:number[]=[],color:number[]=[],uv:number[]=[];
    const tone=new T.Color();
    const palette=[jade,sea,0x27a989,0x14857c,deep,0x216273,0xffc356,pearl,0xfff2c5];
    for(let k=0;k<=links;k++){
      // The duplicated seam has u=1. Reusing u=0 would mirror an entire
      // row of scales along one thin facet of the spine.
      for(let i=0;i<=sides;i++){
        const f=k*ringSize+i,n=f+1;
        tone.setHex(palette[min(i,sides-i)]).multiplyScalar(k%2?1.22:1.35);
        color.push(tone.r,tone.g,tone.b);
        uv.push(i/sides,k*.25);
        if(k<links&&i<sides)index.push(f,n,f+ringSize,f+ringSize,n,n+ringSize);
      }
    }
    g.setIndex(index);
    g.setAttribute("position",this.position);
    g.setAttribute("color",new T.Float32BufferAttribute(color,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    this.skin=new T.Mesh(g,new T.MeshStandardMaterial({map:scaleMap(),vertexColors:true,flatShading:true,roughness:.81}));
    this.skin.frustumCulled=false;
    this.jewels=new T.InstancedMesh(new T.OctahedronGeometry(.133),new T.MeshBasicMaterial(),14);
    this.jewels.frustumCulled=false;
    for(let i=0;i<14;i++)this.jewels.setColorAt(i,tone.setHex(COUNCIL[i>>1].light));
  }
  start(skull:T.Group){
    this.ring(0,skull.position,1.078,this.heading.copy(this.forward).applyQuaternion(skull.quaternion));
  }
  segment(k:number,at:T.Vector3,forward:T.Vector3,bone:T.Object3D){
    const w=lerp(1.068,.012,smoothstep(k,14,links));
    this.heading.subVectors(forward,at).normalize();
    if(!this.heading.lengthSq())this.heading.set(0,0,1);
    this.ring(k,at,w,this.heading);
    bone.position.copy(at);
    bone.scale.set(w,w,w);
    this.frame.makeBasis(this.side,this.normal,this.heading);
    bone.quaternion.setFromRotationMatrix(this.frame);
    bone.updateMatrix();
    if(k%6===1&&k>1){
      const idx=(k-7)/3;
      for(const side of [-1,1]){
        this.tip.copy(at).addScaledVector(this.side,.697*w*side).addScaledVector(this.normal,.012*w);
        this.frame.copy(bone.matrix).setPosition(this.tip);
        this.jewels.setMatrixAt(idx+(side>0?1:0),this.frame);
      }
    }
    if(k===links){
      this.position.needsUpdate=true;
      this.jewels.instanceMatrix.needsUpdate=true;
    }
  }
  private ring(k:number,center:T.Vector3,w:number,dir:T.Vector3){
    this.bank.setFromUnitVectors(this.forward,dir);
    this.side.set(1,0,0).applyQuaternion(this.bank);
    this.normal.set(0,1,0).applyQuaternion(this.bank);
    for(let i=0;i<=sides;i++){
      const axis=this.axes[i%sides],p=this.tip.copy(center);
      p.addScaledVector(this.side,axis.x*w*.62).addScaledVector(this.normal,axis.y*w*.631);
      p.addScaledVector(dir,i%2?-.092*w:.026*w);
      this.position.setXYZ(k*ringSize+i,p.x,p.y,p.z);
    }
  }
}

export class Serein {
  readonly root=new T.Group();
  private mask=head();
  private mantle=new Mantle();
  private circle=dial();
  private spine:T.InstancedMesh[];
  private path=new T.CatmullRomCurve3([
    v(-23,-6,-10),v(-10,-2.9,-11),v(-7.3,2.23,-11.23),v(-3.3,5.54,-10.76),
    v(1.22,6.32,-10.73),v(5.27,4.35,-10.04),v(5.33,2.33,-9.05),
    v(3.45,1.22,-8.46),v(-2.26,1.78,-8.07),v(-4.29,3.07,-7.51),
    v(-4.06,5.22,-6.85),v(-1.63,5.66,-6.19),v(.68,4.55,-5.73),v(.88,3.84,-4.36)
  ]);
  private distance=this.path.getLength();
  private here=v();
  private prev=v();
  private bone=new T.Object3D();

  constructor(){
    const a=vertebra(0),b=vertebra(1);
    this.spine=[a,b].map((model,i)=>{
      const mesh=new T.InstancedMesh(model.body.geometry,model.material,i?7:41);
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      return mesh;
    });
    this.root.add(this.mantle.skin,this.mantle.jewels,...this.spine,this.mask.root,this.circle);
  }
  private point(s:number,t:number,p:T.Vector3){
    this.path.getPointAt(max(0,s)/this.distance,p);
    p.y+=.092*sin(1.84*t+s*.61);
    p.x+=.118*cos(1.22*t+s*.54);
    return p;
  }

  update(u:number,time:number,camera:T.PerspectiveCamera){
    const meet=smoothstep(u,.57,.87);
    const aim=smoothstep(u,.57,.909);
    const bell=smoothstep(u,.09,.86);
    const t=time+5*u;
    // A long arcing entrance, then a pause at eye level. Individual
    // vertebrae sample distance along the same path, never frame history.
    const s=this.distance*(.244+.756*smoothstep(u,0,.867));
    const skull=this.mask.root;
    this.point(s,t,skull.position);
    this.point(s-.54,t,this.prev);
    this.prev.sub(skull.position).negate().normalize();
    this.prev.lerp(this.here.set(-.295+.038*sin(t),-.068+.024*cos(1.2*t),1),meet).normalize();
    // Bank like the mantle. lookAt() flips over where the neck climbs straight up.
    skull.quaternion.setFromUnitVectors(this.here.set(0,0,1),this.prev);
    skull.rotateZ(.137*sin(t*.91)+.102*meet);
    const blink=1-.962*sin(PI*smoothstep(u,.713,.739));
    for(const eye of this.mask.eyes)eye.scale.y=blink;
    const count=[0,0];
    this.prev.copy(skull.position);
    this.mantle.start(skull);
    for(let k=0;k<links;k++){
      const bone=this.bone,i=k%6===0&&k>0?1:0;
      const at=s-.688*(k+1);
      this.point(at,t,this.here);
      this.mantle.segment(k+1,this.here,this.prev,bone);
      this.spine[i].setMatrixAt(count[i]++,bone.matrix);
      this.prev.copy(bone.position);
    }
    for(let i=0;i<2;i++)this.spine[i].instanceMatrix.needsUpdate=true;
    this.circle.rotation.z=(1-bell)*-1.57;
    this.circle.position.y=-4.19+8.03*bell;
    this.circle.scale.setScalar(.43+.57*bell);
    const adjust=max(0,1.52/camera.aspect-1);
    const sweep=sin(PI*smoothstep(u,.07,.871));
    camera.position.set(-1.6+1.74*aim,3.07+1.23*aim,7.03-3.39*aim+adjust*2.67);
    camera.fov=35.8+6.85*sin(PI*aim)+min(17,adjust*12);
    camera.lookAt(-1.11+.88*aim,2.84+1.17*sweep+.735*aim,-7.16+1.95*aim);
    camera.updateProjectionMatrix();
  }
}
