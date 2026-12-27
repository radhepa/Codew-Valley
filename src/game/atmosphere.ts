import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { FXAAPass } from "three/examples/jsm/postprocessing/FXAAPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

import { ridgelines, tile } from "./landscape.ts";
import { lanternMap, lanternSpan, lanternStrength } from "./lanterns.ts";

// The sky, terrain and trees use the same day cycle and wind phase.
export const ATMOS = {
  zenith: new THREE.Color("#3F80C4"),
  horizon: new THREE.Color("#D3E2EE"),
  haze: new THREE.Color("#C8D7E1"),
  sunColor: new THREE.Color("#FFD7A3"),
  /** Direction the sunlight comes from (low, warm afternoon sun). */
  sunDir: new THREE.Vector3(0.62, 0.42, 0.66).normalize(),
};

/** Weather values the shaders share (weather.ts writes them every frame). */
export const WEATHER_U = {
  /** Surface water, direct light, night, low sun haze. */
  light: { value: new THREE.Vector4(0, 1, 0, 0) },
  sky: { value: ATMOS.horizon },
  /** Wind phase: runs faster the stronger the wind, so nothing jumps when it changes. */
  windTime: { value: 0 },
  /** 0..1, 0.3 is the gentle default breeze. */
  wind: { value: 0.3 },
  /** Direction the wind blows toward, on the ground plane (x, z). */
  windDir: { value: new THREE.Vector2(1, 0.45).normalize() },
  /** Cloud shadows on the ground: drift offset x, z, coverage 0..1, darkness 0..1. */
  cloud: { value: new THREE.Vector4(0, 0, 0.3, 0.42) },
  /** Rainbow: anti-sun direction xyz, strength. */
  rainbow: { value: new THREE.Vector4(0, -1, 0, 0) },
};

/** Sky extras: rain clouds, lightning, cloud colour, stars. */
export const SKY = {
  overcast: { value: 0 },
  flash: { value: 0 },
  cloudTint: { value: new THREE.Color(1, 0.98, 0.95) },
  stars: { value: 0 },
};

const NOISE_GLSL = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}`;

/** Gradient sky dome with a soft sun glow and slowly drifting clouds. */
export function createSky(scene: THREE.Scene) {
  const uniforms = {
    zenith: { value: ATMOS.zenith },
    horizon: { value: ATMOS.horizon },
    sunDir: { value: ATMOS.sunDir },
    sunColor: { value: ATMOS.sunColor },
    daylight: WEATHER_U.light,
    time: { value: 0 },
    cloudShift: { value: new THREE.Vector2() },
    rainbow: WEATHER_U.rainbow,
    ...SKY,
  };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 zenith, horizon, sunDir, sunColor, cloudTint;
      uniform float time, overcast, flash, stars;
      uniform vec2 cloudShift;
      uniform vec4 rainbow;
      uniform vec4 daylight;
      varying vec3 vDir;
      ${NOISE_GLSL}
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(horizon, zenith, pow(smoothstep(-0.03, 0.72, h), 0.47));
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(sd, 6.0) * 0.19 + pow(sd, 64.0) * 0.46 + smoothstep(.997,.9975,sd) * 1.4) * daylight.y;
        // Peach at the horizon, with the light strongest toward the setting sun.
        col += vec3(1.,.34,.11) * daylight.w * (.07+.26*sd) * (1.-smoothstep(.05,.39,h));
        // a few stars at night, hidden by cloud
        if (stars > 0.0 && d.y > 0.05) {
          vec2 sp = floor(d.xz / (d.y + 0.3) * 160.0);
          float st = step(0.9965, hash(sp)) * (0.5 + 0.5 * sin(time * 1.7 + hash(sp + 3.0) * 40.0));
          col += vec3(0.85, 0.9, 1.0) * st * stars * (1.0 - overcast);
          vec2 moon = floor((d.xy - vec2(.228,.217)) * 430.) / 430.;
          float disc = 1. - smoothstep(.029,.031,length(moon));
          float crescent = disc * smoothstep(.027,.029,length(moon-vec2(-.012,.008)));
          float halo = .17*exp(-length(moon)*12.);
          col += vec3(.72,.85,1.) * (1.7*crescent + halo) * stars * step(d.z,0.) * (1.-overcast);
        }
        // rainbow, in the drops left in the air after rain
        float rb = acos(clamp(dot(d, rainbow.xyz), -1.0, 1.0));
        float band = (rb - 0.705) / 0.04;
        if (rainbow.w > 0.0 && abs(band - 0.5) < 0.8) {
          vec3 spec = clamp(vec3(1.6 - abs(band - 0.95) * 2.6, 1.4 - abs(band - 0.5) * 2.6, 1.3 - abs(band - 0.05) * 2.6), 0.0, 1.0);
          col += spec * rainbow.w * 0.22 * smoothstep(-0.05, 0.1, d.y);
        }
        // clouds on a virtual plane above the valley; rain fills the sky with low grey cloud
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.12) * 1.3 + vec2(time * 0.006, time * 0.002) + cloudShift;
          uv = floor(uv * 86.) / 86.;
          float n = fbm(uv);
          float c = smoothstep(0.49 - overcast * 0.42, 0.65 - overcast * 0.3, n) * smoothstep(0.0, 0.22 - overcast * 0.15, d.y);
          float lit = 0.66 + 0.34 * smoothstep(.47, .66, n) + 0.04 * fbm(uv * 2.0 + 3.0);
          vec3 cloud = mix(vec3(0.93, 0.93, 0.95), vec3(1.0, 0.97, 0.92), sd * (1.0 - overcast)) * lit;
          // rain clouds: grey, darker underneath where they are thick
          cloud = mix(cloud, vec3(0.55, 0.58, 0.62) * (0.75 + 0.35 * lit) * (1.15 - smoothstep(0.4, 0.9, n) * 0.4), overcast);
          col = mix(col, cloud * cloudTint, c * mix(0.85, 0.97, overcast));
        }
        col += vec3(0.75, 0.8, 1.0) * flash * 0.9;
        // haze band at the horizon
        col = mix(col, horizon, (1. - smoothstep(0.0, 0.12, abs(h))) * 0.5);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 16), m);
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  scene.add(dome);
  scene.fog = new THREE.Fog(ATMOS.haze, 34, 240);
  // the dome rides with the camera so it always stays inside the far plane
  return (t: number, camera: THREE.Camera) => {
    uniforms.time.value = t;
    // the sky's clouds drift the same way as their shadows on the ground
    uniforms.cloudShift.value.set(WEATHER_U.cloud.value.x * 0.25, WEATHER_U.cloud.value.y * 0.25);
    dome.position.copy(camera.position);
  };
}

export function createHills(scene: THREE.Scene) {
  ridgelines(scene, seeded(77));
}

/** Shared wind: bends instanced geometry by its height, with gusts rolling across the field. */
function windMaterial(base: THREE.MeshLambertMaterial, strength: number, grass = false) {
  const windStrength = { value: strength };
  base.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = WEATHER_U.windTime;
    shader.uniforms.wind = WEATHER_U.wind;
    shader.uniforms.windDir = WEATHER_U.windDir;
    shader.uniforms.windStrength = windStrength;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
uniform float windTime, wind, windStrength;
uniform vec2 windDir;
${NOISE_GLSL}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        // gusts roll across the field downwind; the breeze sets how far everything leans
        float gust = fbm(wp.xz * 0.045 - windDir * windTime * 0.16);
        float bend = (sin(windTime * 2.6 + wp.x * 0.35 + wp.z * 0.21) * 0.35 + gust * 1.2) * windStrength * (0.35 + wind * 2.2);
        float k = position.y * position.y;
        vec2 windOffset = windDir * bend * k;`,
      )
      // bend in world space (after the instance's own rotation) so the whole field leans one way
      .replace(
        "#include <project_vertex>",
        `vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xz += windOffset;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    if (grass) grassShader(shader);
    weatherShader(shader);
  };
  base.customProgramCacheKey = () => (grass ? "grass+wind+weather" : "wind+weather");
  base.userData.weather = true;
  return base;
}

/**
 * Grass blades: lit from straight above on both faces (three.js would flip the up normal on
 * back faces and leave half the field dark), and a sheen that rolls across the field with the gusts.
 */
function grassShader(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>
varying float vSheen;`)
    .replace("vec2 windOffset = windDir * bend * k;", `vec2 windOffset = windDir * bend * k;
        vSheen = max(0.0, gust - 0.42) * position.y * (0.5 + wind * 1.6);`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>
varying float vSheen;`)
    // Roots share the lawn's value and only the tips stand out, so a tuft reads as
    // a highlight on the turf instead of a dark stain.
    .replace("#include <map_fragment>", `
  vec4 blade = texture2D(map, vMapUv);
  diffuseColor.a *= blade.a;
  diffuseColor.rgb *= mix(.5, 1.18, sqrt(blade.r));`)
    .replace("#include <color_fragment>", `#include <color_fragment>
  diffuseColor.rgb *= (1.0 + vSheen * 0.9) * (gl_FrontFacing ? 1.0 : 0.84);`)
    .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
  normal = normalize(vNormal);`);
}

/** Cloud shadows drifting over the ground and a rainbow in the air: added to every lit material's shader. */
const WEATHER_FRAG = /* glsl */ `
uniform vec4 cloud;
uniform vec4 rainbow;
uniform sampler2D lanternMap;
uniform float lanternStrength;
uniform vec4 valleyLight;
uniform vec3 valleySky;
uniform float weatherTime;
float wxHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wxNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wxHash(i), wxHash(i + vec2(1, 0)), u.x), mix(wxHash(i + vec2(0, 1)), wxHash(i + vec2(1, 1)), u.x), u.y);
}
float cloudShade(vec3 wp) {
  vec2 p = wp.xz * 0.016 + cloud.xy;
  float n = wxNoise(p) * 0.6 + wxNoise(p * 2.3 + 5.1) * 0.28 + wxNoise(p * 5.1 + 9.7) * 0.12;
  float c = smoothstep(1.0 - cloud.z - 0.16, 1.0 - cloud.z + 0.2, n);
  return 1.0 - c * cloud.w;
}`;

function weatherShader(shader: THREE.WebGLProgramParametersWithUniforms, surface = "") {
  shader.uniforms.cloud = WEATHER_U.cloud;
  shader.uniforms.rainbow = WEATHER_U.rainbow;
  shader.uniforms.lanternMap = lanternMap;
  shader.uniforms.lanternStrength = lanternStrength;
  shader.uniforms.valleyLight = WEATHER_U.light;
  shader.uniforms.valleySky = WEATHER_U.sky;
  shader.uniforms.weatherTime = WEATHER_U.windTime;
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>
${WEATHER_FRAG}`)
    .replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      vec3 wxWorld = transpose(mat3(viewMatrix)) * (-vViewPosition) + cameraPosition;
      float wxShade = cloudShade(wxWorld);
      vec3 wxNormal = transpose(mat3(viewMatrix)) * normal;
      vec3 wxView = normalize(cameraPosition - wxWorld);
      float wxEdge = 1. - clamp(dot(wxNormal,wxView),0.,1.);
      // A painted break between light and half-tone, plus a narrow rim on
      // facets facing the key. Keep the sampled texture in the shadows.
      #if NUM_DIR_LIGHTS > 0
        vec3 keyDir = directionalLights[0].direction;
        float facingKey = dot(normal,keyDir);
        float wxRim = smoothstep(.58,.96,wxEdge) * smoothstep(-.1,.55,facingKey);
        reflectedLight.directDiffuse *= (.89 + .22*smoothstep(.15,.46,facingKey)) * wxShade;
        reflectedLight.directDiffuse += (.036 + .06*diffuseColor.rgb) * wxRim *
          directionalLights[0].color * wxShade;
      #endif
      reflectedLight.directSpecular *= wxShade;
      float moon = valleyLight.z;
      reflectedLight.indirectDiffuse *= mix(vec3(.96,1.,1.08),vec3(.84,.96,1.2),moon);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * moon * vec3(.017,.022,.044) * (1.+wxEdge);
      // Warm light reflected off plaster reaches faces after the sun drops
      // behind the roofs and the front of the house is in open shade.
      reflectedLight.indirectDiffuse += valleyLight.w * diffuseColor.rgb *
        vec3(.16,.09,.049) * (1.-.42*abs(wxNormal.y));
      vec2 localUV = wxWorld.xz / ${lanternSpan.toFixed(1)} + .5;
      if (wxWorld.y < 4.) {
        vec2 lightField = texture2D(lanternMap,localUV).rg;
        float occlusion = lightField.g * (1.-smoothstep(.08,1.05,wxWorld.y));
        reflectedLight.indirectDiffuse *= 1. - .48*occlusion;
        reflectedLight.directDiffuse *= 1. - .17*occlusion;
        float falloff = 1. - smoothstep(1.6, 4., wxWorld.y);
        reflectedLight.indirectDiffuse += lightField.r * lanternStrength * falloff *
          (diffuseColor.rgb + .033) * vec3(1.24,.49,.135);
      }
      ${surface === "stone" ? `
        // Broken sky catches along the high edges of wet shingles and wood.
        if (valleyLight.x > .01) {
          float exposed = smoothstep(.25,.9,wxNormal.y) * valleyLight.x;
          reflectedLight.directDiffuse *= 1. - .14*exposed;
          reflectedLight.indirectDiffuse += valleySky * exposed * (.02+.17*wxEdge*wxEdge);
        }` : ""}
      ${["puddle", "path", "terrain", "lake"].includes(surface) ? `
        // Reflect the light field on the water plane. Quantized ripples break
        // each reflection into small horizontal strokes and move with the wind.
        float wet = ${surface === "lake" ? "1." : "valleyLight.x"};
        if (wet > .01) {
          vec2 cell = floor(wxWorld.xz * vec2(6.,16.));
          float ripple = sin(cell.y*6.71 + cell.x*.75 + weatherTime*2.8);
          vec2 reflection = wxWorld.xz - 1.9 * wxView.xz / max(.28,wxView.y);
          reflection += vec2(.19*ripple, .4*sin(cell.y*13.33 + weatherTime*2.14));
          float lamp = texture2D(lanternMap,reflection / ${lanternSpan.toFixed(1)} + .5).r;
          float film = ${surface === "path" || surface === "terrain" ? "smoothstep(.35,.78,wxNoise(wxWorld.xz*1.2)) * .38" : "1."};
          ${surface === "terrain" ? "film *= smoothstep(.28,.75,terrain.z);" : ""}
          float shine = (.06 + wxEdge*wxEdge*.52) * (.87+.13*ripple);
          vec3 gleam = vec3(1.,.46,.12) * lanternStrength * lamp*lamp * (.83+.36*ripple);
          reflectedLight.indirectDiffuse += wet * film * (shine * valleySky + gleam);
        }` : ""}`,
    )
    .replace(
      "#include <fog_fragment>",
      `if (rainbow.w > 0.0) {
        // brighter the more lit drops lie along the view ray
        vec3 wxRay = wxWorld - cameraPosition;
        float wxDist = length(wxRay);
        float wxBand = (acos(clamp(dot(wxRay / wxDist, rainbow.xyz), -1.0, 1.0)) - 0.705) / 0.04;
        vec3 wxSpec = clamp(vec3(1.6 - abs(wxBand - 0.95) * 2.6, 1.4 - abs(wxBand - 0.5) * 2.6, 1.3 - abs(wxBand - 0.05) * 2.6), 0.0, 1.0);
        gl_FragColor.rgb += wxSpec * rainbow.w * 0.07 * (1.0 - exp(-wxDist / 45.0));
      }
      #include <fog_fragment>`,
    );
}

/** Give a lit material cloud shadows and the rainbow (once). */
export function addWeather(m: THREE.Material) {
  if (m.userData.weather || !((m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial)) return;
  m.userData.weather = true;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey();
  const surface = m.userData.surface ?? (/^Valley_(tile|blocks|grain|metal|crag|bark)$/.test(m.name) ? "stone" : "");
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer);
    weatherShader(shader, surface);
  };
  m.customProgramCacheKey = () => prevKey + "+weather:" + surface;
  m.needsUpdate = true;
}

// smooth value noise for the meadow's colour patches (the CPU twin of vnoise/fbm above)
function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise2(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
/** 0..1 noise with three octaves. */
export function fbm2(x: number, z: number) {
  return vnoise2(x, z) * 0.57 + vnoise2(x * 2.03 + 17.1, z * 2.03 + 17.1) * 0.29 + vnoise2(x * 4.1 + 3.7, z * 4.1 + 3.7) * 0.14;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const TIP = { lush: new THREE.Color("#84c84c"), gold: new THREE.Color("#c3d85c"), deep: new THREE.Color("#589f57"), mint: new THREE.Color("#70bd7b") };
function meadowTip(x: number, z: number, out: THREE.Color) {
  const a = fbm2(x * .065, z * .065);
  const b = fbm2(x * .13 + 31, z * .13 - 7);
  out.copy(TIP.lush);
  out.lerp(TIP.gold, smooth(.52, .74, a) * .68);
  out.lerp(TIP.deep, smooth(.46, .27, a) * .97);
  out.lerp(TIP.mint, smooth(.6, .78, b) * .51);
  return out;
}

export interface MeadowOptions {
  radius: number;
  height(x: number, z: number): number;
  /** False where grass shouldn't grow (paths, buildings, water, rocks). */
  clear(x: number, z: number, pad?: number): boolean;
  /** Painted brightness of the turf, so grass under the trees sits in their shade. */
  shade(x: number, z: number): number;
}

/** Crossed cutouts give grass a ragged outline at a fraction of the blade count. */
export function createMeadow(scene: THREE.Scene, o: MeadowOptions) {
  const rnd = seeded(4242);
  const blade = new THREE.BufferGeometry();
  blade.setAttribute("position", new THREE.Float32BufferAttribute([
    -.31,-.035,0, .31,-.035,0, .46,.63,.22, -.46,.63,.19,
    0,-.035,-.31, 0,-.035,.31, -.19,.59,.46, -.23,.59,-.46,
  ],3));
  blade.setAttribute("uv",new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1, 0,0,1,0,1,1,0,1],2));
  blade.setAttribute("normal",new THREE.Float32BufferAttribute(Array.from({length:24},(_,i)=>Number(i%3===1)),3));
  blade.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const grassMat = windMaterial(new THREE.MeshLambertMaterial({
    map: tile("meadow"), alphaTest: .43, side: THREE.DoubleSide,
  }), .35, true);
  const COUNT = Math.round(10800 * ((o.radius + 6) / 52) ** 2);
  const grass = new THREE.InstancedMesh(blade, grassMat, COUNT);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const tint = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < COUNT && tries < COUNT * 5; tries++) {
    // clumps: denser in noisy patches, sparse elsewhere
    const x = (rnd() - 0.5) * 2 * (o.radius + 6);
    const z = (rnd() - 0.5) * 2 * (o.radius + 6);
    const r = Math.hypot(x, z);
    if (r > o.radius + 6 || !o.clear(x, z, -0.7)) continue;
    // short, thinning grass toward paths, plots and the valley rim instead of a hard edge
    const edge = (o.clear(x, z, 0) ? 0.55 : 0) + (o.clear(x, z, 0.9) ? 0.45 : 0);
    const rim = 1 - smooth(o.radius + 2, o.radius + 6, r) * 0.7;
    // distinct drifts of long grass with open, mown-looking lawn between them
    const density = smooth(.43, .6, fbm2(x * .21 + 9, z * .21 - 4));
    if (rnd() > (0.15 + density * 0.85) * (0.45 + edge * 0.55)) continue;
    e.set((rnd() - 0.5) * 0.07, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.07);
    q.setFromEuler(e);
    const s = (0.39 + rnd() * 0.73 * (0.52 + density * 0.66)) * (0.32 + edge * 0.68) * rim;
    const width = (.52 + rnd() * .5) * (.68 + .32*edge);
    m.compose(new THREE.Vector3(x, o.height(x, z) - 0.02, z), q, new THREE.Vector3(width, s, width));
    grass.setMatrixAt(n, m);
    grass.setColorAt(n, meadowTip(x, z, tint).multiplyScalar((.8 + rnd() * .23) * o.shade(x, z)));
    n++;
  }
  grass.count = n;
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  scene.add(grass);

  // Daisy heads face slightly outwards. The same wind displaces the flower and stem.
  const head = new THREE.PlaneGeometry(.24,.24);
  head.rotateX(-.93);
  head.translate(0, .44, 0);
  // The two folded leaves break up the straight stems and anchor the flower.
  const stem = new THREE.BufferGeometry();
  stem.setAttribute("position", new THREE.Float32BufferAttribute([
    -.016,0,0, .016,0,0, .011,.44,0, -.011,.44,0,
    0,0,-.016, 0,0,.016, 0,.44,.011, 0,.44,-.011,
    0,.12,0, -.11,.17,-.066, -.24,.26,0, -.125,.22,.054,
    0,.2,0, .1,.3,-.037, .206,.34,.08, .12,.26,.103,
  ], 3));
  stem.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15]);
  stem.computeVertexNormals();
  const headMat = windMaterial(new THREE.MeshLambertMaterial({map:tile("petal"), side:THREE.DoubleSide,alphaTest:.48}),.16);
  const stemMat = windMaterial(new THREE.MeshLambertMaterial({color:"#599039", side:THREE.DoubleSide}), .16);
  const FLOWERS = Math.round(1900 * (o.radius / 46) ** 2);
  const heads = new THREE.InstancedMesh(head, headMat, FLOWERS);
  const stems = new THREE.InstancedMesh(stem, stemMat, FLOWERS);
  const palette = ["#ff6093", "#fffad9", "#ffcb3a", "#ff975c", "#9685ff", "#f2dcff"];
  let f = 0;
  for (let p = 0; p < Math.round(40 * (o.radius / 30) ** 2) && f < FLOWERS; p++) {
    const a = rnd() * Math.PI * 2;
    const pr = 5 + rnd() * (o.radius - 4);
    const cx = Math.cos(a) * pr;
    const cz = Math.sin(a) * pr;
    const size = 1.5 + rnd() * 3;
    const main = Math.floor(rnd() * palette.length);
    const count = 15 + Math.floor(rnd() * 34);
    for (let i = 0; i < count && f < FLOWERS; i++) {
      const ang = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * size;
      const x = cx + Math.cos(ang) * d;
      const z = cz + Math.sin(ang) * d * 0.7;
      if (Math.hypot(x, z) > o.radius + 2 || !o.clear(x, z, -0.8)) continue;
      const s = .76 + rnd() * .59;
      m.compose(new THREE.Vector3(x, o.height(x, z) - 0.02, z), q.setFromEuler(e.set((rnd() - 0.5) * 0.3, rnd() * 6, (rnd() - 0.5) * 0.3)), new THREE.Vector3(s, s, s));
      heads.setMatrixAt(f, m);
      stems.setMatrixAt(f, m);
      heads.setColorAt(f, tint.set(rnd() < 0.8 ? palette[main] : palette[3 + Math.floor(rnd() * 3)]));
      f++;
    }
  }
  heads.count = stems.count = f;
  for (const im of [heads, stems]) {
    im.frustumCulled = false;
    im.receiveShadow = true;
    scene.add(im);
  }
  // rain darkens the grass a little
  const dry = grassMat.color.clone();
  return (wet: number) => grassMat.color.copy(dry).multiplyScalar(1 - wet * 0.22);
}

/** Render with gentle bloom: only bright emissive things (lanterns, runes) glow. */
export function createComposer(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const composer = new EffectComposer(renderer);
  const view = new RenderPass(scene, camera);
  composer.addPass(view);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .105, .19, 1.12);
  composer.addPass(bloom);
  // AgX protects the bright sky and lamps. Bring back the paint's midtone
  // colour before sRGB conversion, leaving deep night shadows legible.
  const output = new OutputPass();
  output.material.fragmentShader = output.material.fragmentShader.replace(
    "#ifdef SRGB_TRANSFER",
    `vec3 paint = gl_FragColor.rgb;
     float luma = dot(paint, vec3(.2126,.7152,.0722));
     paint = max(mix(vec3(luma), paint, 1.11), 0.);
     gl_FragColor.rgb = mix(paint, min(pow(paint, vec3(1.1)) * 1.1, 1.), smoothstep(.01, .09, luma));
     #ifdef SRGB_TRANSFER`);
  composer.addPass(output);
  // Smooth isolated, high-contrast edges without filtering the painted texels.
  composer.addPass(new FXAAPass());
  return Object.assign(composer, { view });
}

export function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
