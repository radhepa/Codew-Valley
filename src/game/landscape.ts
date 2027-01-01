import * as THREE from "three";

// Original, seamlessly repeated pixel tiles. Interpolate between mip levels to
// keep distant details steady while retaining hard texel edges up close.
const textures = new Map<string, THREE.Texture>();
const tiles = ["turf", "trail", "meadow", "petal", "ridge", "lake"] as const;
type Tile = typeof tiles[number];
let loading: Promise<void[]> | undefined;

export function loadLandscape() {
  const loader = new THREE.TextureLoader();
  return loading ??= Promise.all(tiles.map(async (name) => {
    const map = await loader.loadAsync(import.meta.env.BASE_URL + "textures/" + name + ".png");
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    textures.set(name, map);
  }));
}

export function tile(name: Tile) {
  return textures.get(name)!;
}

const trailScale = 5.25;

// Match the survey plot to the lane running up to its steps. Use the same
// world-space texels on both sides of the seam, even on the first build day.
export function dressFooting(root: THREE.Object3D) {
  const footing = root.getObjectByName("stage_01_mesh");
  if (!footing) return;
  footing.updateWorldMatrix(true, true);
  const p = new THREE.Vector3();
  footing.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.name !== "Valley_earth") return;
    const g = mesh.geometry.clone();
    g.computeBoundingBox();
    // Keep the original paint when planters or raised terraces share the mesh.
    if (g.boundingBox!.max.y > .05) return;
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      uv.setXY(i, p.x / trailScale, p.z / trailScale);
    }
    mesh.geometry = g;
    mesh.material = new THREE.MeshStandardMaterial({
      map: tile("trail"), roughness: 1, color: new THREE.Color(.94, .87, .72),
    });
    mesh.material.userData.surface = "path";
    mesh.castShadow = false;
  });
}

// A small contact shadow keeps feet readable in overcast light and at night.
// CircleGeometry starts with the centre, followed by a ring of transparent vertices.
const footprint = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
const ink = new Float32Array(footprint.attributes.position.count * 4);
ink[3] = .64;
footprint.setAttribute("color", new THREE.BufferAttribute(ink, 4));
const shade = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

export function footShadow(actor: THREE.Object3D, radius = .49) {
  const shadow = new THREE.Mesh(footprint, shade);
  shadow.name = "foot shadow";
  shadow.scale.set(radius, 1, radius * .83);
  shadow.position.y = .013;
  shadow.raycast = () => {};
  actor.add(shadow);
}

export function terrainMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  mat.userData.surface = "terrain";
  const grass = tile("turf"), road = tile("trail");
  mat.onBeforeCompile = (program) => {
    program.uniforms.turf = { value: grass };
    program.uniforms.trail = { value: road };
    program.vertexShader = "attribute float wear; varying vec3 terrain;\n" + program.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        terrain = vec3(position.xz, wear);`);
    program.fragmentShader = "uniform sampler2D turf, trail; varying vec3 terrain;\n" + program.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 p = terrain.xy;
        vec3 ground = texture2D(turf, p / 4.4).rgb;
        vec3 high = texture2D(turf, mat2(.6,.8,-.8,.6)*p/11.3).rgb;
        vec3 dust = texture2D(trail, p/${trailScale}).rgb;
        // Worn earth breaks up into gravel flecks and islands of grass.
        float edge = terrain.z + .67 * (ground.g - .43) + .27 * (dust.r - .55);
        // A firm, ragged outline with a shaded turf lip; it widens only as pixels shrink.
        float soft = max(.025, fwidth(terrain.z));
        float blend = smoothstep(.41-soft,.41+soft,edge);
        float lip = smoothstep(.27,.37,edge) * (1.-blend);
        vec3 lawn = (ground*.75 + high*.25) * vec3(.55,.91,.46) * (1. - .46*lip);
        vec3 track = dust * vec3(.95,.87,.72) * mix(.63,1.,smoothstep(.37,.95,edge));
        diffuseColor.rgb *= mix(lawn, track, blend);`);
  };
  mat.customProgramCacheKey = () => "valley-ground";
  return mat;
}

export function pondMaterial(clock: { value: number }) {
  const mat = new THREE.MeshStandardMaterial({
    map: tile("lake"), color: "#d3ffff", roughness: .44, transparent: true, opacity: .91,
  });
  mat.onBeforeCompile = (program) => {
    program.uniforms.riverTime = clock;
    program.fragmentShader = "uniform float riverTime;\n" + program.fragmentShader
      .replace("#include <map_fragment>", `
        vec2 p = vMapUv;
        float time = riverTime;
        float r = length(p-.5) * 2.;
        vec2 drift = vec2(.008 * time,.006 * sin(time * .91));
        vec3 a = texture2D(map,p * 1.58+drift).rgb;
        vec3 b = texture2D(map,p.yx*vec2(1.2,2.)-drift).rgb;
        float rim = smoothstep(.58,1.,r);
        float ripple = a.g + .31*b.g;
        vec3 base = mix(a, b, .26) * mix(vec3(.27,.74,1.13),vec3(1.14,1.82,1.42),rim);
        float light = smoothstep(.77,.85,ripple);
        vec2 cell = floor(p*128.) / 128.;
        float shore = length(cell-.5)*2. + .013 * sin(cell.y*43. + time*1.25) + .019*(b.g-.3);
        float foam = smoothstep(.905,.914,shore) * (1.-smoothstep(.919,.94,shore)) * smoothstep(.18,.39,a.g);
        float sun = sin(cell.y*151.+time*1.63+sin(cell.x*43.+time)) + b.g*1.8;
        float fleck = smoothstep(1.84,1.95,sun) * smoothstep(.21,.43,a.g);
        diffuseColor.rgb *= mix(base,vec3(.85,1.,.92),max(max(.9*light,.68*foam),fleck*.81));
      `);
  };
  mat.userData.surface = "lake";
  mat.customProgramCacheKey = () => "valley-lake";
  return mat;
}

// Several receding ridgelines with a broken, snow-capped silhouette. Each
// ring joins at the last sector, so the skyline also works on cinematic cuts.
export function ridgelines(scene: THREE.Scene, random: () => number) {
  for (const [layer, radius] of [72, 97, 127].entries()) {
    const coords: number[] = [], shades: number[] = [], tris: number[] = [], uvs: number[] = [];
    const count = 104;
    const palettes = [
      ["#1c4a49", "#25634b", "#5d8a3a", "#90b653"],
      ["#263858", "#345872", "#51787a", "#739595"],
      ["#284774", "#52618f", "#798ea7", "#f4f9ff"],
    ];
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count;
      const amp = .54 + .16*Math.sin(a*7+layer) + .21*Math.sin(a*11.0+layer*3) + .23*random();
      const h = (15 + 15.7*layer) * amp;
      const d = radius + random()*6;
      const ridge = i%3 === 0 ? 1.1 : .98;
      for (let j = 0; j < 4; j++) {
        const r = d - (3-j) * (5.1 + layer*1.34 + random());
        const y = j === 0 ? -3 : h * [.0, .5, .75 + random()*.17, 1][j];
        coords.push(Math.sin(a)*r, y, Math.cos(a)*r);
        tint.set(palettes[layer][layer === 2 && j === 3 && h < 28 ? 2 : j]).multiplyScalar(ridge);
        shades.push(tint.r,tint.g,tint.b);
        uvs.push(i*.57,y*.066);
        if (j < 3) {
          const k = i*4+j, l = ((i+1)%count)*4+j;
          tris.push(k,k+1,l,l,k+1,l+1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(shades,3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs,2));
    geo.setIndex(tris);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({vertexColors:true, map:tile("ridge"), flatShading:true, side:THREE.DoubleSide});
    // Keep the painted skyline legible in daylight. Heavy weather still
    // swallows the peaks as the global fog range contracts.
    // The green foothills stay hazier than the trees standing in front of them.
    const clarity = ["1.0", ".72", ".58"][layer];
    mat.onBeforeCompile = (program) => {
      program.vertexShader = program.vertexShader.replace("#include <fog_vertex>",
        `#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth *= ${clarity};\n#endif`);
    };
    mat.customProgramCacheKey = () => "ridge" + clarity;
    const mesh = new THREE.Mesh(geo,mat);
    mesh.name = "mountains_" + layer;
    scene.add(mesh);
  }
}

// Broken courses of paving at the larger crossroads. Along quieter stretches
// just a few cobbles show through where the verge has worn away.
export function trailStones(scene: THREE.Scene, paths: [number, number][][],
                            height: (x:number, z:number) => number, random: () => number) {
  const stone = new THREE.CylinderGeometry(.82, 1.12, 1, 7);
  // A worn, light crown and a dark bevel separate the pavers from the soil.
  const { position, normal } = stone.attributes;
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const chip = 1 + .085 * Math.sin(Math.atan2(x, z) * 3);
    position.setXYZ(i, x * chip, position.getY(i), z * chip);
    const value = normal.getY(i) > .95 ? 1 - .075 * z : .48;
    colors.setXYZ(i, value, value, value);
  }
  stone.setAttribute("color", colors);
  const mat = new THREE.MeshStandardMaterial({ map: tile("ridge"), roughness: 1, flatShading: true, vertexColors: true });
  const cobbles = new THREE.InstancedMesh(stone, mat, 1800);
  const obj = new THREE.Object3D(), tint = new THREE.Color();
  const shades = ["#c9b391", "#ddc49c", "#b69e86", "#e4cda7", "#b9aca1"];
  let count = 0;
  function lay(x: number, z: number, w: number, d: number, turn: number) {
    if (height(x,z) < -.01 || count >= cobbles.instanceMatrix.count) return;
    obj.position.set(x, -.012 + random()*.009, z);
    obj.rotation.set(.025*random(), turn, .02*random());
    obj.scale.set(w,.064,d);
    obj.updateMatrix();
    cobbles.setMatrixAt(count, obj.matrix);
    cobbles.setColorAt(count++, tint.set(shades[Math.floor(random()*shades.length)]));
  }
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [x,z] = path[i-1], dx = path[i][0]-x, dz = path[i][1]-z;
      const len = Math.hypot(dx,dz);
      for (let s = .4; s < len-.25; s += 1.25 + random()*2.1) {
        const side = random() < .5 ? -1 : 1;
        for (let j = 0; j < 4; j++) {
          const u = (s + .19*j) / len, v = (.67+random()*.48)*side/len;
          const r = .05 + random()**2*.11;
          lay(x + dx*u + dz*v, z + dz*u - dx*v, r, r*.77, random()*6);
        }
      }
    }
  }
  for (const [x,z,rows] of [[0,1.1,7],[.22,7.87,4],[0,13.67,5],[5.1,-.1,3],
                            [-9,-12.3,3],[-29,-9.1,4],[13,-18.38,4],[0,-30.6,4],
                            [0,31.9,5],[-16.2,28.2,3],[13.4,28.6,3],[29,16.7,3]]) {
    for (let i = 0; i < rows; i++) {
      for (let j = -2; j <= 2; j++) {
        if (random() < (Math.abs(j) === 2 ? .71 : .22)) continue;
        lay(x + j*.45 + (i%2-.5)*.19, z+i*.345+(random()-.5)*.087,
            .19+random()*.091, .15+random()*.045, random()*.38-.19);
      }
    }
  }
  cobbles.count = count;
  cobbles.receiveShadow = true;
  scene.add(cobbles);
}

// Leave both fishing targets and the full width of the pier unobstructed.
export function waterLilies(scene: THREE.Scene, pond: {x:number;z:number}, random: () => number) {
  const mat = new THREE.MeshStandardMaterial({roughness:.74,flatShading:true});
  const pads = new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,.034,11,1,false,.23,5.83),mat,12);
  const petals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.10),mat,52);
  const obj = new THREE.Object3D(), color = new THREE.Color();
  let n = 0;
  for (const [dx,dz] of [[-2.5,-1.3],[-2.93,.68],[-1.94,2.1],[1.92,-2.46]]) {
    const x = pond.x+dx, z = pond.z+dz;
    for (let j=0; j<3; j++) {
      const a = j*2.4 + dx, r = j===0 ? .36 : .23 - .04*j;
      const offset = j ? .61 : 0;
      obj.position.set(x+offset*Math.sin(a),-.157,z+offset*Math.cos(a));
      obj.rotation.set(0,a,0);
      obj.scale.set(r,1,r*.91);
      obj.updateMatrix();
      pads.setMatrixAt(n,obj.matrix);
      pads.setColorAt(n++,color.set(["#81ba52","#52a057","#a7c944"][j]));
    }
    for (let j=0; j<13; j++) {
      const a = j*Math.PI/3+(j<6?0:.52), inner = j>=6;
      const r = j===12 ? 0 : inner ? .066 : .124;
      obj.position.set(x+r*Math.sin(a), inner?-.04:-.08,z+r*Math.cos(a));
      obj.rotation.set(inner ? .56 : 1.19,a,0,"YXZ");
      obj.scale.set(.74, j===12 ? .76 : 1.42+random()*.22, .62);
      obj.updateMatrix();
      const i = (n/3-1)*13+j;
      petals.setMatrixAt(i,obj.matrix);
      petals.setColorAt(i,color.set(j===12?"#ffb126":inner?"#ffecda":"#ff95ac"));
    }
  }
  pads.receiveShadow = petals.receiveShadow = true;
  scene.add(pads,petals);
}

// Reeds and cobbles follow the shore, leaving the pier and fishing spot clear.
export function shoreline(scene: THREE.Scene, pond: {x:number;z:number;r:number}, random: () => number) {
  const cobbles = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({map:tile("ridge"), flatShading:true, roughness:1}), 170);
  const rushes = new THREE.InstancedMesh(
    new THREE.ConeGeometry(.052,1,4),
    new THREE.MeshLambertMaterial({flatShading:true}), 650);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let n=0,m=0;
  for (let i=0; i<170; i++) {
    const a=i*2.4;
    if (Math.sin(a)<-.62 || (Math.cos(a)>.87 && Math.sin(a)<0) ||
        (Math.sin(a)>0 && Math.abs(Math.cos(a))<.49)) continue;
    const r=pond.r + random()*.46;
    const x=pond.x + Math.cos(a)*r, z=pond.z+Math.sin(a)*r;
    const s=.12+random()**2*.31;
    dummy.position.set(x,-.21+(r-pond.r)*.28,z);
    dummy.rotation.set(random()*.2,a,random()*.2);
    dummy.scale.set(s*1.4,s*.84,s);
    dummy.updateMatrix();
    cobbles.setMatrixAt(n,dummy.matrix);
    cobbles.setColorAt(n++,tint.set(i%4===0?"#92ac50":i%2?"#ad9c82":"#7e8388"));
    if (Math.sin(a*6.0)<.1) continue;
    for(let j=0;j<10;j++){
      const h=.27+random()*.53;
      dummy.position.set(x-.16+random()*.32,h*.5-.21,z-.14+random()*.28);
      dummy.scale.set(1,h,1);
      dummy.rotation.set(random()*.65-.33,a,random()*.65-.33);
      dummy.updateMatrix();
      rushes.setMatrixAt(m,dummy.matrix);
      rushes.setColorAt(m++,tint.set(["#4b8d54","#97bd48","#6caa46","#cbcd64"][j%4]));
    }
  }
  cobbles.count=n;
  rushes.count=m;
  cobbles.receiveShadow=rushes.receiveShadow=true;
  scene.add(cobbles,rushes);
}
