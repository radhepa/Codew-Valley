import * as T from "three";
import { Sculpture, type Joint, type Point } from "../combat/sculpt.ts";
import { dice } from "../wilds/land.ts";

const {cos,sin,PI}=Math;
const tau=PI*2;
const gilt=0xd79539,amber=0xffcf63,verdigris=0x187b79,blue=0x314168,cream=0xe5ca9a;
const ash=0xaa9078,dark=0x493044,leaf=0x529044;
const V=(x:number,y:number,z:number):Point=>[x,y,z];
const at=(a:number,r:number,h:number,x=0,z=0):Point=>[x+r*sin(a),h,z+r*cos(a)];

// Wedges have a single common pivot. A thin shadow gap separates adjacent
// tiles and the inlaid band stays flush with the deck.
function wedge(j:Joint,c:number,a:number,b:number,r:number,s:number,y:number,depth:number,x=0,z=0) {
  const layer=(h:number)=>[at(b,r,h,x,z),at(a,r,h,x,z),at(a,s,h,x,z),at(b,s,h,x,z)]
    .map(p=>new T.Vector3(...p));
  j.loft(c,[layer(y-depth),layer(y)],"rock");
}

function disc(j:Joint,c:number,x:number,z:number,r:number,h:number,n=24) {
  j.rings(c,[[h-24,r,r,z,x],[h-7,r,r,z,x],[h,r-8,r-8,z,x]],"steel",n);
}
function ring(j:Joint,c:number,x:number,z:number,r:number,h:number,thick:number,n=24){
  for(let i=0;i<n;i++){
    j.rod(c,at(i*tau/n,r,h,x,z),at((i+1)*tau/n,r,h,x,z),thick,thick,"steel",5);
  }
}

function mosaic(j:Joint){
  j.rings(dark,[[-680,5110,5110],[-181,5270,5270],[-129,5360,5360],[-37,5360,5360]],"rock",40);
  j.rings(0x3e3857,[[-70,5310,5310],[-19,5310,5310]],"rock",40);
  const random=dice(2912);
  const field=[0xcfb698,0xbaa286,0xbca58a,0xc7ad90,0xb39988,0xceb28c];
  for(let i=0;i<40;i++) {
    const a=i*tau/40,b=a+tau/40;
    for(const [lo,hi] of [[797,1340],[1347,1911],[1920,2462],[2473,2934],[3641,4328],[4336,4840]]) {
      const f=lo%2===0?0:tau/80;
      wedge(j,field[Math.floor(random()*field.length)],a+f+.001,b+f-.001,lo,hi,-6,20);
    }
    wedge(j,i%2?0x235e64:0x296369,a,b,2942,3620,-6,20);
    wedge(j,i%2?0x555477:blue,a,b,4850,5299,-6,20);
    j.tuft(i%2?gilt:cream,at((a+b)*.5,3058,-3),at((a+b)*.5,3502,-2),98,5,"steel");
    j.oval(i%3?0xcc8a2f:amber,at(a,5038,-8),70,13,61,"steel",5);
  }
  for(const r of [781,2951,3593,4840,5281])ring(j,gilt,0,0,r,-8,22,40);
  disc(j,0x234e5a,0,0,798,0);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    j.tuft(i%2?gilt:amber,at(a,70,5),at(a,i%2?551:731,7),121,7,"steel");
  }
  disc(j,amber,0,0,222,15,12);
  disc(j,0x258883,0,0,166,25,12);
  for(const x of [-1660,1660]){
    disc(j,0x70483d,x,0,862,6);
    disc(j,0xe7c484,x,0,812,16);
    disc(j,0x6c5672,x,0,730,23);
    disc(j,0xcb9d79,x,0,589,31);
    ring(j,amber,x,0,660,24,12,12);
    for(let k=0;k<12;k++)j.oval(0xffd25c,at(k*tau/12,660,26,x),41,13,41,"steel",4);
  }
}

function column(j:Joint,x:number,z:number) {
  const band=(c:number,h:number,w:number,t:number,d=w)=>j.rings(c,
    [[h,w-13,d-13,z,x],[h+14,w,d,z,x],[h+t-14,w,d,z,x],[h+t,w-20,d-20,z,x]],"rock",8);
  band(0x866854,-42,435,320);
  band(cream,257,406,542);
  band(dark,763,417,108);
  band(gilt,854,396,61);
  band(ash,914,339,208);
  band(blue,1094,307,2123);
  band(verdigris,1155,319,178);
  band(verdigris,3028,315,190);
  band(gilt,1092,340,83);
  band(gilt,1326,325,47);
  band(gilt,3014,324,54);
  band(gilt,3197,358,85);
  band(cream,3270,396,254);
  band(ash,3503,445,171);
  band(cream,3657,464,2500);
  for(let k=0;k<8;k++) {
    const a=(k+.5)*tau/8;
    j.rod(0xb68045,at(a,310,1340,x,z),at(a,310,3025,x,z),20,19,"steel",5);
    j.rod(gilt,at(a,398,340,x,z),at(a,398,800,x,z),14,24,"steel",4);
  }
}

function standard(j:Joint,x:number,z:number,c:number) {
  const y=1590;
  const stripe=(colour:number,front:number,w:number,bottom:number)=>{
    j.rings(colour,[[y+bottom,1,13,z+front,x],[y+bottom+266,w,15,z+front,x],
      [y+1640,w,18,z+front,x]],"wrap",4);
  };
  stripe(gilt,0,581,0);
  stripe(c,16,508,92);
  j.rod(gilt,V(x-547,y+1648,z),V(x+547,y+1648,z),43,43,"steel");
  for(const side of [-1,1]){
    j.oval(amber,V(x+side*552,y+1648,z),71,71,71,"steel");
    j.rod(gilt,V(x+side*285,y+1648,z),V(x+side*285,y+2186,z),15,15,"steel",4);
  }
  // Diamond-tipped golden S embroidered into the pennant.
  const points=[[117,1170],[39,1248],[-74,1240],[-146,1140],[-89,1025],[102,896],[131,776],[61,690],[-88,669],[-157,741]];
  const knot=(i:number)=>V(x+points[i][0],y+points[i][1],z+76);
  for(let i=1;i<points.length;i++)j.rod(gilt,knot(i-1),knot(i),45-i,41-i*2,"steel",6);
  j.oval(amber,knot(0),62,71,61,"steel",6);
  j.oval(0x35c5be,V(x+129,y+1184,z+133),12,12,11,"steel");
  j.tuft(amber,V(x,y+282,z+71),V(x,y+541,z+71),74,30,"steel");
}

function flowers(j:Joint,x:number,z:number,colour:number) {
  const random=dice(Math.abs(x)+881);
  j.rings(0x845039,[[-48,319,327,z,x],[361,406,424,z,x]],"rock",10);
  j.rings(gilt,[[310,454,454,z,x],[390,448,448,z,x]],"steel",10);
  j.rings(0x1d635a,[[385,435,434,z,x],[456,458,458,z,x]],"rock",10);
  for(let i=0;i<21;i++){
    const a=i*2.4,r=410*random(),h=510+random()*283;
    const X=x+r*sin(a),Z=z+r*cos(a);
    j.oval(i%3?leaf:0x8eb83b,V(X,h-91,Z),141,183,115,"leaf",6);
    j.tuft(i%2?0x88b940:0x336539,V(X,h-120,Z),V(X+183*sin(a),h+123,Z+207*cos(a)),73,37,"leaf");
    if(i%3!==1){
      const k=i%3?colour:0xffba63;
      for(let q=0;q<5;q++)j.oval(k,V(X+46*sin(q*tau/5),h+83+47*cos(q*tau/5),Z+15),43,57,42,"leaf",5);
      j.oval(0xffcf56,V(X,h+85,Z+41),29,28,36,"steel",5);
    }
  }
}

function bridge(j:Joint) {
  // The near half of the balustrade stays open to the lens.
  for(let i=5;i<27;i++) {
    const a=i*tau/32,b=(i+1)*tau/32;
    wedge(j,i%3===1?0xaf9176:0xc6ab85,a,b,4770,5233,381,412);
    wedge(j,dark,a,b,4730,5260,443,62);
    wedge(j,gilt,a,b,4738,5251,468,25);
    if(i%2===0){
      const [, ,z]=at(a,4990,0);
      const x=sin(a)*4990;
      j.rings(ash,[[460,165,165,z,x],[719,153,153,z,x],[780,202,202,z,x]],"rock",8);
      j.rings(cream,[[756,206,206,z,x],[798,217,214,z,x],[827,190,190,z,x]],"rock",8);
      j.oval(gilt,[x,913,z],78,136,77,"steel");
    }
  }
  for(const side of [-1,1]){
    const x=side*2810,z=-3720;
    column(j,x,z);
    column(j,side*4580,-1480);
    standard(j,side*2014,z+36,0x145c62);
    for(let n=0;n<6;n++) {
      const a=n/6*PI*.5;
      const b=(n+1)/6*PI*.5;
      for(const [radius,w,c] of [[2760,298,ash],[2561,109,cream],[2430,26,gilt]]){
        const p=(theta:number)=>V(side*radius*cos(theta),3490+2710*sin(theta),z);
        j.rod(c,p(a),p(b),w,w,"rock",6);
      }
    }
    j.rod(0x904321,[side*1250,3904,z],[side*4012,3904,z],122,104,"bark");
    flowers(j,side*2750,-2930,0xda4173);
    flowers(j,side*3730,-862,0xa766de);
  }
}


/** The same green slate, white infill, red half-timber and little gold
 * weathercocks as the occupied roofs you see from the village paths. */
function lanternTower(j:Joint,x:number,y:number,z:number,roof:number){
  const oak=0x773c30;
  j.rings(cream,[[-2200,721,721,z,x],[y+1460,642,642,z,x]],"rock",8);
  for(const base of [y+100,y+1055,y+1376]){
    j.rings(oak,[[base,710,710,z,x],[base+91,692,692,z,x]],"bark",8);
  }
  for(let k=-2;k<=2;k++){
    const a=k*PI/4;
    j.rod(oak,at(a+PI/8,672,y+128,x,z),at(a+PI/8,648,y+1426,x,z),49,56,"bark",5);
    const atWindow=(u:number,v:number)=>at(a,642+v,y+u,x,z);
    j.rod(0x43304c,atWindow(350,0),atWindow(825,0),141,158,"rock",6);
    j.rod(0xffcb5b,atWindow(391,58),atWindow(796,58),110,107,"steel",6);
    j.oval(0xffdc76,atWindow(802,53),106,108,106,"steel",6);
  }
  j.rings(oak,[[y+1380,932,932,z,x],[y+1470,918,918,z,x]],"bark",8);
  j.rings(roof,[[y+1450,955,955,z,x],[y+1554,937,937,z,x],
    [y+1810,673,673,z,x],[y+2520,267,267,z,x],[y+3020,79,79,z,x]],"wrap",8);
  for (const [h,w] of [[1840,701],[2230,456],[2600,249]]){
    j.rings(roof,[[y+h,w,w,z,x],[y+h+58,w-38,w-38,z,x]],"wrap",8);
  }
  j.rod(gilt,[x,y+2810,z],[x,y+3500,z],43,33,"steel");
  j.oval(amber,[x,y+3360,z],121,147,121,"steel");
  j.tuft(0xb42c37,[x,y+3264,z],[x+877,y+3033,z+31],131,39,"wrap");
  j.tuft(0xe05036,[x,y+3170,z],[x+697,y+2841,z+72],97,37,"wrap");
}

/** The mill's four trailing canvas sails are one rotating draw call. */
function distantMill(j:Joint) {
  const x=4358,y=1983,z=-12055,oak=0x783833;
  j.rings(cream,[[-2154,963,953,z,x],[y+164,661,661,z,x]],"rock",10);
  j.rings(oak,[[y-944,958,942,z,x],[y-926,1022,1022,z,x],[y-805,1019,1019,z,x]],"bark",10);
  j.rings(oak,[[y-105,812,812,z,x],[y+246,837,837,z,x]],"bark",10);
  j.rings(0xac4330,[[y+203,1078,1078,z,x],[y+339,1057,1057,z,x],
    [y+664,730,730,z,x],[y+1112,113,114,z,x]],"wrap",10);
  j.rod(gilt,[x,y+880,z],[x,y+1380,z],44,38,"steel");
  j.oval(amber,[x,y+1320,z],108,137,108,"steel",7);
  for(let k=-2;k<=2;k++){
    const a=k*PI/5;
    j.rod(oak,at(a,822,y-825,x,z),at(a,656,y+107,x,z),65,54,"bark",5);
    j.rod(blue,at(a+.3,735,y-690,x,z),at(a+.3,709,y-382,x,z),110,137,"rock",5);
  }
  j.rod(oak,[x,y,z+490],[x,y,z+1389],175,145,"bark",8);
  const hub=z+1390;
  const wheel=j.joint("distant_sails",[x,y,hub]);
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    const point=(r:number,s:number,t=0)=>V(x+r*cos(a)-s*sin(a),y+r*sin(a)+s*cos(a),hub+t);
    wheel.rod(oak,point(0,0,62),point(1984,0,62),61,41,"bark",5);
    wheel.rod(oak,point(704,-221),point(1985,-286),203,259,"bark",4);
    wheel.rod(0xffe0a3,point(720,-212,84),point(1950,-281,84),177,236,"wrap",4);
    for(let k=0;k<4;k++){
      const r=752+k*400;
      wheel.rod(oak,point(r,12,181),point(r,-376-k*37,180),24,25,"bark",4);
    }
  }
  wheel.oval(gilt,[x,y,hub+166],208,208,202,"steel",8);
  return wheel;
}

/** Beyond the gallery the valley drops away to three layers of mountain,
 * each drawn with the same broad, flat planes as the village's skyline. */
function hills(j:Joint) {
  const d=dice(301);
  for(let k=2;k>=0;k--){
    for(let i=-11;i<=11;i++){
      const x=i*(2900+1130*k)+d()*800,z=-(13020+8550*k+d()*2600);
      const h=(d()+.13)*(1542+2230*k),w=2642+2011*d()+611*k;
      const c=[0x477e82,0x626899,0x7b7ba1][k];
      const dx=x+(d()-.5)*2300;
      j.rings(c,[[-11300,w*1.52,w*.77,z,x],[-930,w*.91,w*.58,z,x],
        [h*.49,w*.76,w*.36,z,dx],[h*.96,w*.15,w*.21,z,dx],[h,w*.07,w*.08,z,dx]],"rock",6);
      if(k===2 && h>3450){
        j.rings(0xfbdad0,[[h*.77,w*.46,w*.32,z,dx],[h,w*.165,w*.22,z,dx],[h+260,44,67,z,dx]],"rock",6);
      }
    }
  }
  // Terraces carry the trees below the parapet. The final tracking
  // shot looks down into the ravine, including the trees' bases.
  for(let row=0;row<3;row++){
    for(let i=-7;i<=7;i++){
      const x=i*2750+d()*1500,z=-13800+row*2270-d()*370;
      const y=170+450*cos(i*1.47+row)+d()*380-row*1170;
      const color=[0x457473,0x25666b,0x184457][row];
      j.rings(color,[[-11900,4030,4350,z,x],[y-1950,3120,3080,z,x],
        [y-612,2530,2040,z,x+384],[y,1124,918,z,x+504]],"rock",8);
      for(let k=-2;k<=2;k++){
        const tx=x+k*620+267*d(),tz=z-95+d()*949,top=y-622+d()*1475,w=386+520*d();
        j.rod(0x544252,[tx,top-3530,tz],[tx,top,tz],108,59,"bark",6);
        const green=(row? [0x165661,0x458657,0x24604f]:[0x719450,0x397869,0x438576])[Math.floor(d()*3)];
        if(d()<.5){
          for(let n=0;n<3;n++){
            const a=top+n*557,h=w*(1.11-n*.22);
            const hue=n===2?(row?0x3f8656:0x809f51):green;
            j.rings(hue,[[a-910,h,h,tz,tx],[a-674,h*.72,h*.72,tz,tx],
              [a+303,h*.046,h*.046,tz,tx-27]],"leaf",7);
          }
        }else{
          const fruit=(i*5+k*3+row)%11===0;
          j.oval(fruit?0xb35432:green,[tx,top-542,tz],w,883,w,"leaf",7);
          j.oval(fruit?0xe98a34:green,[tx+419,top-579,tz+219],w*.79,614,w*.83,"leaf",6);
          j.oval(fruit?0xf4b042:row?0x518f46:0x87a452,
            [tx-182,top+37,tz-19],w*.86,w*.8,w*.89,"leaf",6);
        }
      }
    }
  }
  lanternTower(j,-8480,1200,-15310,0x245276);
  lanternTower(j,-5960,812,-14121,0x176870);
  lanternTower(j,7510,576,-14443,0x246570);
  lanternTower(j,9570,1590,-16384,0x354674);
  return distantMill(j);
}
function firmament(){
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{dawn:{value:0}},
    vertexShader:`varying vec3 local;
    void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 local;
    uniform float dawn;
    void main(){
      vec3 p=normalize(local);
      float a=smoothstep(-.16,.31,p.y);
      vec3 color=mix(vec3(1.,.515,.269),vec3(.105,.317,.506),a);
      color=mix(color,vec3(.043,.082,.221),smoothstep(.12,.62,p.y));
      color+=.38*pow(max(dot(p,normalize(vec3(.24,.19,-1.))),0.),38.)*vec3(1.,.72,.35);
      float sun=distance(p,normalize(vec3(-.18,.048+dawn*.115,-1.)));
      color+=dawn*(.49*exp(-4.*sun)+.42*exp(-19.*sun))*vec3(1.,.62,.13);
      color=mix(color,vec3(1.,.96,.69),dawn*(1.-smoothstep(.044,.047,sun)));
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const sky=new T.Mesh(new T.SphereGeometry(68,32,16),mat);
  sky.renderOrder=-10;
  return sky;
}
export function observatory(){
  const hall=new T.Group();
  const g=new Sculpture(),vista=new Sculpture();
  mosaic(g.body);
  bridge(g.body);
  const wheel=hills(vista.body);
  const sky=firmament();
  hall.add(sky,g.finish(),vista.finish());
  vista.position.z=-4.87;
  vista.body.castShadow=vista.body.receiveShadow=false;
  wheel.castShadow=wheel.receiveShadow=false;
  return {root:hall,deck:g,dawn:sky.material.uniforms.dawn,wheel};
}
