import * as T from "three";
import { Wick, Aravel } from "./creatures.ts";
import { banks, carve, clearing, SEASONS, TILE, dice } from "./land.ts";
import { DELTA, firstFrame, readTiles, type Field, type Footprint } from "./model.ts";

const { sin, cos, PI, min, max, abs } = Math;
const ease = (u: number) => u * u * (3 - 2 * u);
const mix = T.MathUtils.lerp;
const clamp = (v:number) => max(0,min(1,v));
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x,y,z);

/** Only for resources owned by this theatre. No meshes from the shared
 * village GLB cache should be parented to this scene. */
function release(root:T.Object3D) {
  const materials=new Set<T.Material>();
  const maps=new Set<T.Texture>();
  root.traverse(o=>{
    if(o instanceof T.Mesh || o instanceof T.Points) {
      o.geometry.dispose();
      if(o instanceof T.InstancedMesh) o.dispose();
      for(const m of [o.material].flat()) {
        materials.add(m);
        if(m.map) maps.add(m.map);
      }
    }
  });
  for (const m of materials) m.dispose();
  for (const t of maps) t.dispose();
  root.removeFromParent();
}

function pond() {
  const mat=new T.ShaderMaterial({
    uniforms:{t:{value:0},colour:{value:new T.Color()},glint:{value:new T.Color()}},
    vertexShader:`varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 p;
      uniform vec3 colour;
      uniform vec3 glint;
      uniform float t;
      float h(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*7837.5);}
      float n(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
      }
      void main(){
        vec2 q=floor(p.xz*38.)/38.;
        float a=n(q*vec2(1.1,3.6)-t*vec2(.23,.14));
        float b=n(q*vec2(2.1,9.)+t*vec2(.12,.47));
        float c=.45*a+.55*b;
        float shine=smoothstep(.755,.775,c);
        vec3 col=mix(colour*(.80+.3*floor(4.*a)/4.),glint,.032+shine*.52+step(.67,c)*.115);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m=new T.Mesh(new T.PlaneGeometry(94,94),mat);
  m.rotation.x=-PI/2;
  m.position.y=-.411;
  return m;
}

function shadow(size:number,alpha:number) {
  const g=new T.Mesh(new T.CircleGeometry(size,18),
    new T.MeshBasicMaterial({color:0x3e2740, transparent:true,opacity:alpha,depthWrite:false}));
  g.rotation.x=-PI/2;
  g.scale.y=.74;
  return g;
}

function compassPoint(){
  // Double outline for contrast against both petals and sand.
  const g=new T.Group();
  const arrow=new T.Shape();
  arrow.moveTo(0,.17);
  arrow.lineTo(.173,-.093);
  arrow.lineTo(0,-.014);
  arrow.lineTo(-.173,-.093);
  arrow.closePath();
  const mesh=new T.ShapeGeometry(arrow);
  for (let i=0;i<2;i++){
    const m=new T.Mesh(mesh,new T.MeshBasicMaterial({color:i?0xfffdea:0x2b293d,side:T.DoubleSide}));
    m.position.set(0,.172+.006*i,.611);
    m.rotation.x=PI/2;
    m.scale.setScalar(i?1:1.48);
    g.add(m);
  }
  return g;
}

function paintCursor(){
  const group=new T.Group();
  // One dark keyline outside the cream bevel reads on all five landscapes.
  const loop=(r:number)=>[
    [r-.13,r],[-r+.13,r],[-r,r-.13],[-r,-r+.13],
    [-r+.13,-r],[r-.13,-r],[r,-r+.13],[r,r-.13],
  ].map(([x,y])=>new T.Vector2(x,y));
  for(let i=0;i<2;i++) {
    const shape=new T.Shape(loop(i?.712:.743));
    shape.holes.push(new T.Path(loop(i?.654:.626).reverse()));
    const ring=new T.Mesh(new T.ShapeGeometry(shape),
      new T.MeshBasicMaterial({color:i?0xffeb83:0x503236,depthTest:false,depthWrite:false,transparent:true}));
    ring.rotation.x=-PI/2;
    ring.renderOrder=10+i;
    group.add(ring);
  }
  group.visible=false;
  return group;
}

function dust(){
  const g=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(new Float32Array(3*90),3);
  g.setAttribute("position",pos);
  const m=new T.PointsMaterial({
    color:0xffee8a,size:2.1,sizeAttenuation:false,transparent:true,opacity:.82,depthWrite:false,
  });
  const swarm=new T.Points(g,m);
  swarm.frustumCulled=false;
  return swarm;
}

/** A single reusable stage for an entire visit. Python returns a timeline.
 * Everything that can move is derived from the playhead, so dragging back
 * through an unlocked door really does put its key back. */
export class Theatre {
  private scene=new T.Scene();
  private camera=new T.OrthographicCamera(-1,1,1,-1,.1,85);
  private sun=new T.DirectionalLight(0xffecd0,2.04);
  private sky=new T.HemisphereLight(0xfff6f4,0xb4a7ad,2.05);
  private rim=new T.DirectionalLight(0xffe590,1.35);
  private water=pond();
  private fireflies=dust();
  private wick=new Wick();
  private ground=shadow(.44,.29);
  private arrow=compassPoint();
  private map?:ReturnType<typeof carve>;
  private shore?:T.Group;
  private focus=paintCursor();
  private board?: Field;
  private season=-1;
  private wide=0;
  private deep=0;
  private aravel?:Aravel;
  private stage?:T.Group;
  private renderer:T.WebGLRenderer;
  private resize:ResizeObserver;
  private tick=0;
  private then=0;
  private time=0;
  private frames:Footprint[]=[];
  private cursor=0;
  private stars:T.Mesh[]=[];
  private pointer=new T.Raycaster();
  private center=v3();
  private probe=v3();
  private bearing=v3();
  private lastWidth=0;
  private lastHeight=0;
  private celebration=false;
  private story=-1;
  private bloom=0;
  private destroyed=false;
  private dirty=true;
  private reduced=matchMedia("(prefers-reduced-motion: reduce)");
  /** Advance the external clock before a draw. */
  advance?:(dt:number)=>void;

  constructor(private mount:HTMLElement) {
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(1024,1024);
    this.sun.shadow.bias=-.0005;
    this.sun.shadow.normalBias=.022;
    this.rim.position.set(-3,4,-7);
    this.renderer.domElement.setAttribute("aria-hidden","true");
    mount.append(this.renderer.domElement);
    this.scene.add(this.water,this.sun,this.sun.target,this.rim,this.sky,this.fireflies,this.ground,this.arrow,this.wick.root,this.focus);
    this.resize=new ResizeObserver(()=>this.fit());
    this.resize.observe(mount);
    const seed=dice(52);
    for(let i=0;i<15;i++){
      const m=new T.Mesh(new T.OctahedronGeometry(.052),
        new T.MeshBasicMaterial({color:i%3===0?0xffad33:0xfff47c}));
      m.userData.angle=seed()*2*PI;
      m.userData.radius=seed();
      this.scene.add(m);
      this.stars.push(m);
    }
    this.tick=requestAnimationFrame(this.render);
  }
  get canvas(){return this.renderer.domElement;}
  setBoard(board:Field,season:number) {
    this.story=-1;
    this.camera.zoom=1;
    if(this.stage) this.stage.visible=false;
    this.arrow.visible=true;
    if (this.board!==board || season!==this.season || !this.map?.group.visible) {
      if(this.map) release(this.map.group);
      const w=board.rows[0].length,h=board.rows.length;
      if(!this.shore?.visible || this.wide!==(w-1)*TILE || this.deep!==(h-1)*TILE || season!==this.season) {
        if(this.shore) release(this.shore);
        this.shore=banks(w,h,SEASONS[season]);
        this.scene.add(this.shore);
      }
      this.board=board;
      this.season=season;
      this.map=carve(board,SEASONS[season]);
      this.scene.add(this.map.group);
      this.wide=(board.rows[0].length-1)*TILE;
      this.deep=(board.rows.length-1)*TILE;
      this.light();
    }
    this.map!.group.visible=true;
    this.show([firstFrame(board)],0,false);
    this.fit();
  }
  show(frames:Footprint[], position:number, celebration=false) {
    this.frames=frames;
    this.cursor=Math.min(Math.max(0,position),frames.length-1);
    this.celebration=celebration;
    this.dirty=true;
  }
  highlight(x?:number,z?:number) {
    const before=this.focus.visible;
    this.focus.visible=x!==undefined && z!==undefined;
    if(x!==undefined && z!==undefined) {
      const water=this.board?.rows[z]?.[x]==="~";
      this.focus.position.set(x*TILE,water?-.365:.059,z*TILE);
    }
    if(before!==this.focus.visible)this.fit();
    this.dirty=true;
  }
  square(x:number,y:number) {
    if(this.story>=0 || !this.board) return;
    const box=this.canvas.getBoundingClientRect();
    this.pointer.setFromCamera(new T.Vector2(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height),this.camera);
    const at=this.pointer.ray.intersectPlane(new T.Plane(v3(0,1,0)),this.probe);
    if(!at) return;
    const c=Math.round(at.x/TILE),r=Math.round(at.z/TILE);
    // The lake lies below the paving. Its near and far edges have a
    // different screen position, especially on the one-row islands.
    if(!this.board.rows[r]?.[c] || this.board.rows[r][c]==="~"){
      const lake=this.pointer.ray.intersectPlane(new T.Plane(v3(0,1,0),.411),this.probe);
      if(lake) {
        const a=Math.round(lake.x/TILE),b=Math.round(lake.z/TILE);
        if(this.board.rows[b]?.[a]==="~")return {x:a,z:b};
      }
      if(!this.board.rows[r]?.[c]) return;
    }
    return {x:c,z:r};
  }
  private light() {
    const s=SEASONS[this.season];
    this.water.material.uniforms.colour.value.set(s.lake);
    this.water.material.uniforms.glint.value.set(s.foam);
    this.sky.color.set(s.night?0xc4ceff:0xfffff4);
    this.sky.groundColor.set(s.night?0x8270ac:0xc3aab2);
    this.sun.color.set(s.night?0xffe1bd:0xffebcd);
    this.sun.intensity=s.night?1.82:2.3;
    this.rim.color.set(s.night?0x6de6ed:0xffecad);
    this.rim.intensity=s.night?2.63:1.11;
    this.scene.background=new T.Color(s.air);
  }
  private fit(){
    if(this.destroyed || this.season<0) return;
    const w=this.mount.clientWidth,h=this.mount.clientHeight;
    if(!w||!h) return;
    this.dirty=true;
    const resized=w!==this.lastWidth || h!==this.lastHeight;
    if(resized) {
      this.renderer.setPixelRatio(min(devicePixelRatio,1.75,Math.sqrt(1344000/(w*h))));
      this.renderer.setSize(w,h,false);
      this.lastWidth=w;
      this.lastHeight=h;
    }
    const story=this.story>=0;
    const wide=story?6:this.wide, deep=story?6:this.deep;
    const yaw=story?.29:this.focus.visible?0:(deep? .067 : .16);
    const pitch=story?.31:this.focus.visible?1.17:(deep===0?.615:deep<=3?.93:1.057);
    const aspect=w/h;
    this.center.set(wide/2,story?2.81:.28,deep/2);
    this.bearing.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    this.camera.position.copy(this.center).addScaledVector(this.bearing,27);
    this.camera.lookAt(this.center);
    const horizontal=story?9.2:wide+2.76+(deep+1.3)*sin(yaw);
    const vertical=story?8.65:(deep+2.05+wide*sin(yaw))*sin(pitch)+2.35*cos(pitch)+.62;
    const d=max(vertical,horizontal/aspect,story?8:3.84)/2;
    this.camera.left=-d*aspect;
    this.camera.right=d*aspect;
    this.camera.top=d;
    this.camera.bottom=-d;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.scene.fog=new T.Fog(SEASONS[this.season].air,27+d*.38,story?44:31+d*1.6);
    const a=max(5.2,wide*.61+deep*.47+2,story?9:0);
    this.sun.position.set(wide/2-6,13,deep/2+4);
    this.sun.target.position.set(wide/2,0,deep/2);
    Object.assign(this.sun.shadow.camera,{left:-a,right:a,top:a,bottom:-a,near:.3,far:42});
    this.sun.shadow.camera.updateProjectionMatrix();
    // Resizing clears the canvas after this frame has already drawn.
    if(resized)this.paint(0);
  }

  /** Progress is measured from the fox approaching to the keeper waking.
   * The finale can be skipped or replayed without altering progress. */
  sunCourt(progress:number) {
    if(!this.stage){
      this.stage=clearing();
      this.aravel=new Aravel();
      this.stage.add(this.aravel.root,shadow(1.44,.26));
      this.stage.children.at(-1)!.position.set(3,-.005,2.2);
      this.aravel.root.position.set(3,0,2);
      this.aravel.root.rotation.y=-.25;
      this.scene.add(this.stage);
    }
    const opening=this.story<0;
    this.story=clamp(progress);
    if(opening) {
      if(this.map) this.map.group.visible=false;
      if(this.shore) this.shore.visible=false;
      this.stage.visible=true;
      this.season=4;
      this.light();
      this.fit();
    }
    this.dirty=true;
  }
  private court(t:number) {
    const p=this.story;
    const approach=ease(clamp(p*3.35)), wake=ease(clamp((p-.31)/.46));
    const spin=ease(clamp((p-.72)*6));
    const stride=sin(approach*PI)*.86+sin(spin*PI)*.4;
    this.aravel!.update(t,wake);
    this.wick.root.position.set(4.44-approach*.49,.02,5.86-approach*.86);
    this.wick.root.rotation.y=-2.62+spin*1.89;
    this.wick.update(t,stride,0,sin(PI*clamp((p-.19)*3)),0,spin?
      {at:spin*3,last:3,length:0,turn:.63}:{at:approach*4,last:4,length:247,turn:0});
    this.arrow.visible=false;
    this.ground.position.copy(this.wick.root.position);
    this.ground.position.y=.007;
    this.ground.material.opacity=.3;
    this.shower(3,4.15,3.22,.94*wake,t,3.35);
    // Rise with the antlers. The lens looks just over Wick's shoulder at
    // first and settles into a wide, unbroken two-shot.
    const open=ease(clamp((p-.18)/.64));
    this.camera.zoom=mix(1.73,1,open);
    this.camera.updateProjectionMatrix();
    this.center.set(3.12,mix(1.43,2.83,open),mix(4.15,3,open));
    const a=mix(.94,.29,ease(p));
    this.camera.position.set(sin(a)*25.7,8.23,cos(a)*25.7).add(this.center);
    this.camera.lookAt(this.center);
  }
  private shower(x:number,y:number,z:number,u:number,t:number,spread=1){
    for(let i=0;i<this.stars.length;i++){
      const star=this.stars[i];
      star.visible=u>0;
      if(!star.visible) continue;
      const a=star.userData.angle+t*.53;
      const r=star.userData.radius;
      const d=(.33+r*.62)*u*spread;
      star.position.set(x+sin(a)*d,y+(r+sin(t*2+i)*.27)*u*spread,z+cos(a)*d);
      star.scale.setScalar((.57+.48*sin(6*t+i))*u*min(1.8,spread));
      star.scale.y*=1.58;
    }
  }
  private walk(t:number,dt:number) {
    const i=Math.floor(this.cursor), a=this.frames[i], b=this.frames[i+1]??a;
    const u=this.cursor-i, e=ease(u);
    const turn=b.action==="left"?-1:b.action==="right"?1:0;
    const yaw=PI-(a.dir+e*turn)*PI/2;
    const stride=abs(a.x-b.x)+abs(a.z-b.z);
    const jump=b.action==="hop"?4*u*(1-u):0;
    const reach=b.action==="light"?sin(PI*u):0;
    const wall=b.action==="blocked"?sin(PI*u)*.23:0;
    const x=mix(a.x,b.x,e)*TILE+DELTA[a.dir][0]*wall;
    const z=mix(a.z,b.z,e)*TILE+DELTA[a.dir][1]*wall;
    const atEnd=i===this.frames.length-1;
    const cheer=this.celebration && atEnd;
    this.bloom=!cheer?0:this.reduced.matches?1:clamp(this.bloom+dt*3.3);
    this.wick.root.position.set(x,.011+jump*.96+.23*sin(PI*this.bloom),z);
    this.wick.root.rotation.y=yaw;
    const steps=b.action==="step"?4:turn?2:b.action==="blocked"?1:0;
    this.wick.update(t,min(1,sin(PI*u)*(stride*2.2+abs(turn)*.37)),jump,reach,0,{
      at:b.action==="blocked"?wall/.23:e*steps,last:steps,
      length:b.action==="step"?TILE*250:b.action==="blocked"?230:0,turn:-turn*PI/4});
    this.ground.position.set(x,.008,z);
    this.ground.material.opacity=.33-jump*.32;
    this.arrow.rotation.y=yaw;
    this.arrow.visible=!cheer;
    this.arrow.position.set(x,.012+jump*.86+(this.reduced.matches?0:.03*sin(t*4)),z);
    const tiles=readTiles(this.board!,this.frames,i);
    for(const item of this.map!.items){
      const {type,at,solid,glow}=item;
      const changed=tiles[at]!==type;
      const aboutToChange=b.change && b.z*this.board!.rows[0].length+b.x===at;
      const amount=changed?1:aboutToChange?ease(clamp((u-.35)*2)):0;
      if (glow) {
        solid.visible=amount<.5;
        glow.visible=!solid.visible;
        glow.scale.setScalar(.66+.14*amount);
        const opened=changed && a.change==="+" && at===a.z*this.board!.rows[0].length+a.x;
        glow.position.y=opened?.02+.03*sin(t*4):.002;
      } else {
        solid.visible=amount<1;
        if (type==="k") {
          solid.position.y=.48+.064*sin(t*3+at)+amount*.52;
          solid.rotation.y=.41*sin(t*1.9+at)+amount*2;
          solid.scale.setScalar(1-amount);
        } else solid.position.y=-amount;
      }
    }
    const lit=a.change==="+"?1-u:b.change==="+"?u:0;
    this.shower(x,.59,z,max(this.bloom,reach*.68,lit*.53),t);
  }
  private drawDust(t:number) {
    const g=this.fireflies.geometry.attributes.position;
    const story=this.story>=0;
    const w=(story?6:this.wide)+5, h=(story?6:this.deep)+5;
    for(let i=0;i<g.count;i++) {
      const lift=(t*.156+i*.2387)%1;
      const x=(((i*.61803)%1)*w-2.5)+.23*sin(i+t);
      const z=(((i*.41791)%1)*h-2.5)+.31*cos(i*.43+t);
      const edge=story || min(x,z,w-5-x,h-5-z)<-.47;
      g.setXYZ(i,x,edge?-.48+lift*(story?6:2.32):-1,z);
    }
    g.needsUpdate=true;
  }
  private render=(now:number)=>{
    if (this.destroyed) return;
    this.tick=requestAnimationFrame(this.render);
    const delta=now-this.then;
    if(document.hidden || !this.lastWidth || delta<16) return;
    const dt=min(.1,delta*.001);
    this.then=now;
    this.advance?.(dt);
    if(this.reduced.matches && !this.dirty) return;
    if(!this.reduced.matches) this.time+=dt;
    this.paint(dt);
    this.dirty=false;
  };
  private paint(dt:number) {
    if(this.story>=0) this.court(this.time);
    else if(this.frames.length) this.walk(this.time,dt);
    this.water.material.uniforms.t.value=this.time;
    this.drawDust(this.time);
    this.renderer.render(this.scene,this.camera);
  }
  destroy() {
    if(this.destroyed) return;
    this.destroyed=true;
    this.resize.disconnect();
    cancelAnimationFrame(this.tick);
    this.sun.shadow.dispose();
    release(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
