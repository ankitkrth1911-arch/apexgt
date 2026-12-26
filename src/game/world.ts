import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  WEATHER_PRESETS, createLivingSky, buildTrackLife, buildForestShowcase, buildCityShowcase,
  BirdFlocks, AmbientDrifters, RainSystem,
  type LivingSky, type TrackLife, type ForestExtras, type CityExtras,
} from './realism';

/* ============================== data ============================== */

export type CarId = 'sports' | 'muscle' | 'truck' | 'formula';
export type EnvId = 'city' | 'desert' | 'mountain';

export interface CarSpec {
  id: CarId; name: string; desc: string; defaultColor: number;
  maxSpeed: number; accel: number; brake: number; grip: number; turnRate: number;
  driftGripMul: number; offroadDrag: number; offroadTop: number;
  unlockLevel: number; // completed level required (0 = available)
  statSpeed: number; statAccel: number; statHandling: number; statDrift: number; // 0..100 display
  wheelbase: number; frontZ: number; rearZ: number; trackX: number;
  wheelFr: number; wheelFw: number; wheelRr: number; wheelRw: number;
  heatGen?: number; coolRate?: number; // engine-builder heat model (player builds)
}

export const CARS: Record<CarId, CarSpec> = {
  sports: {
    id: 'sports', name: 'Apex M4 Comp · Coupe', desc: 'Twin-turbo track coupe. Balanced grip, sharp turn-in, strong all-round pace.',
    defaultColor: 0xb30f1d, maxSpeed: 60, accel: 19.5, brake: 38, grip: 9.8, turnRate: 1.58,
    driftGripMul: 0.34, offroadDrag: 1.0, offroadTop: 20, unlockLevel: 0,
    statSpeed: 78, statAccel: 76, statHandling: 86, statDrift: 62,
    wheelbase: 2.86, frontZ: 1.43, rearZ: -1.43, trackX: 0.89, wheelFr: 0.34, wheelFw: 0.32, wheelRr: 0.36, wheelRw: 0.35,
  },
  muscle: {
    id: 'muscle', name: 'Classic M3 E36 · Street', desc: 'Lightweight 90s inline-6 icon. Playful balance and rewarding drifts through corners.',
    defaultColor: 0x1446a0, maxSpeed: 57, accel: 18.8, brake: 34, grip: 8.4, turnRate: 1.48,
    driftGripMul: 0.28, offroadDrag: 1.05, offroadTop: 19, unlockLevel: 2,
    statSpeed: 74, statAccel: 72, statHandling: 78, statDrift: 88,
    wheelbase: 2.7, frontZ: 1.38, rearZ: -1.32, trackX: 0.86, wheelFr: 0.33, wheelFw: 0.31, wheelRr: 0.34, wheelRw: 0.33,
  },
  truck: {
    id: 'truck', name: 'Apex i4 M50 · AWD', desc: 'Dual-motor all-wheel-drive tourer. Huge instant torque and rock-solid off-road stability.',
    defaultColor: 0x5c6670, maxSpeed: 62, accel: 22.5, brake: 36, grip: 9.6, turnRate: 1.4,
    driftGripMul: 0.44, offroadDrag: 0.48, offroadTop: 28, unlockLevel: 4,
    statSpeed: 80, statAccel: 90, statHandling: 76, statDrift: 45,
    wheelbase: 2.85, frontZ: 1.44, rearZ: -1.41, trackX: 0.9, wheelFr: 0.35, wheelFw: 0.33, wheelRr: 0.36, wheelRw: 0.35,
  },
  formula: {
    id: 'formula', name: 'Apex M4 GT3 EVO · Race', desc: 'Full-aero GT3 endurance racer. Enormous downforce, braking, and lap-time pace.',
    defaultColor: 0xe8e9eb, maxSpeed: 71, accel: 27, brake: 50, grip: 12.5, turnRate: 1.9,
    driftGripMul: 0.42, offroadDrag: 1.5, offroadTop: 14, unlockLevel: 6,
    statSpeed: 98, statAccel: 96, statHandling: 98, statDrift: 48,
    wheelbase: 2.92, frontZ: 1.48, rearZ: -1.44, trackX: 0.94, wheelFr: 0.35, wheelFw: 0.38, wheelRr: 0.36, wheelRw: 0.42,
  },
};
export const CAR_ORDER: CarId[] = ['sports', 'muscle', 'truck', 'formula'];
export const PAINTS: { name: string; color: number }[] = [
  { name: 'Crimson', color: 0xb30f1d }, { name: 'Racing Blue', color: 0x1446a0 },
  { name: 'British Green', color: 0x0f5b3a }, { name: 'Solar Yellow', color: 0xd9910d },
  { name: 'Sunset Orange', color: 0xc7510f }, { name: 'Violet', color: 0x4b1d8f },
  { name: 'Midnight', color: 0x14171d }, { name: 'Pearl White', color: 0xd9dde2 },
  { name: 'Gunmetal', color: 0x4a5158 }, { name: 'Teal', color: 0x0e6b6e },
];

export interface EnvDef { id: EnvId; name: string; ground: string; skyTop: number; skyBot: number; fog: number; fogNear: number; fogFar: number; exposure: number; sunDir: THREE.Vector3; sunColor: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; headlight: number; }
export const ENVS: Record<EnvId, EnvDef> = {
  city: { id: 'city', name: 'Neon City · Night', ground: 'concrete', skyTop: 0x050914, skyBot: 0x16233f, fog: 0x0b1224, fogNear: 55, fogFar: 430, exposure: 1.18, sunDir: new THREE.Vector3(-0.45, 0.75, -0.3).normalize(), sunColor: 0xa9c2ff, sunI: 1.15, hemiSky: 0x3a4f7d, hemiGround: 0x0c0e12, hemiI: 0.65, headlight: 420 },
  desert: { id: 'desert', name: 'Dune Highway · Sunset', ground: 'sand', skyTop: 0x3a5a8c, skyBot: 0xf2a65e, fog: 0xe9b57e, fogNear: 90, fogFar: 720, exposure: 1.02, sunDir: new THREE.Vector3(-0.74, 0.22, -0.42).normalize(), sunColor: 0xff9e4f, sunI: 3.2, hemiSky: 0x7fa8d8, hemiGround: 0x9a6a3c, hemiI: 0.55, headlight: 0 },
  mountain: { id: 'mountain', name: 'Alpine Pass · Day', ground: 'grass', skyTop: 0x4d84bd, skyBot: 0xc9dde8, fog: 0xb4cbda, fogNear: 110, fogFar: 760, exposure: 1.02, sunDir: new THREE.Vector3(0.45, 0.78, 0.25).normalize(), sunColor: 0xfff1d6, sunI: 2.9, hemiSky: 0xbcd9ff, hemiGround: 0x45523e, hemiI: 0.7, headlight: 0 },
};

/* ============================== utils ============================== */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wrapAngle = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const smoothstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true, srgb = true): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!; draw(ctx, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}
/** Deterministic value-noise fBm used for terrain, rocks and detail maps. */
export function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function vnoise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = hash2(xi + seed * 101, yi - seed * 57), b = hash2(xi + 1 + seed * 101, yi - seed * 57);
  const c = hash2(xi + seed * 101, yi + 1 - seed * 57), d = hash2(xi + 1 + seed * 101, yi + 1 - seed * 57);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm2(x: number, y: number, seed = 0, octaves = 4): number {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { sum += amp * vnoise(x * f, y * f, seed + i * 7); norm += amp; amp *= 0.5; f *= 2.03; }
  return sum / norm; // 0..1
}
/** Normal map derived from a procedural height/noise field (linear texture). */
export function makeNoiseNormalTexture(size: number, heightFn: (x: number, y: number) => number, strength = 1, srgb = false): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const hAt = (x: number, y: number) => heightFn(((x % size) + size) % size, ((y % size) + size) % size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (hAt(x + 1, y) - hAt(x - 1, y)) * strength;
    const dy = (hAt(x, y + 1) - hAt(x, y - 1)) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1);
    const i = (y * size + x) * 4;
    img.data[i] = clamp((-dx * inv * 0.5 + 0.5) * 255, 0, 255);
    img.data[i + 1] = clamp((dy * inv * 0.5 + 0.5) * 255, 0, 255);
    img.data[i + 2] = clamp(inv * 255, 0, 255);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Real (downloaded, licensed) assets loaded at startup. Empty = procedural fallback. See docs/ASSETS_TO_DOWNLOAD.md. */
export interface RealTextureSet { color?: THREE.Texture; normal?: THREE.Texture; roughness?: THREE.Texture }
export const realTextures: {
  forestGround: RealTextureSet; asphalt: RealTextureSet; bark: RealTextureSet; gravel: RealTextureSet;
  concrete: RealTextureSet; forestDirt: RealTextureSet; cliff: RealTextureSet; facade: RealTextureSet;
} = {
  forestGround: {}, asphalt: {}, bark: {}, gravel: {},
  concrete: {}, forestDirt: {}, cliff: {}, facade: {},
};
export const realRockTemplates: { rock07: THREE.Object3D | null; stone01: THREE.Object3D | null } = { rock07: null, stone01: null };
/** Optional decimated scanned pine template (/assets/models/pine-tree.glb). Null = cone placeholders. */
export const realTreeTemplate: { scene: THREE.Object3D | null } = { scene: null };
export const realBushTemplate: { scene: THREE.Object3D | null } = { scene: null };
export const realFernTemplate: { scene: THREE.Object3D | null } = { scene: null };

let blobTexCache: THREE.CanvasTexture | null = null;
export function getBlobTexture(): THREE.CanvasTexture {
  if (blobTexCache) return blobTexCache;
  blobTexCache = canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.38, 'rgba(0,0,0,0.5)'); g.addColorStop(0.72, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, false);
  return blobTexCache;
}
let paintRoughCache: THREE.CanvasTexture | null = null;
export function getPaintRoughTexture(): THREE.CanvasTexture {
  if (paintRoughCache) return paintRoughCache;
  const rnd = mulberry32(2024);
  paintRoughCache = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d7d7d7'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const v = 185 + Math.floor(rnd() * 60);
      c.fillStyle = `rgba(${v},${v},${v},0.5)`;
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.4, 1 + rnd() * 2.4);
    }
  }, true, false);
  return paintRoughCache;
}
let rockBumpCache: THREE.CanvasTexture | null = null;
export function getRockBumpTexture(): THREE.CanvasTexture {
  if (rockBumpCache) return rockBumpCache;
  const rnd = mulberry32(555);
  rockBumpCache = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { // cracks: dark random walks
      c.strokeStyle = `rgba(38,38,38,${0.5 + rnd() * 0.4})`; c.lineWidth = 1 + rnd() * 1.8;
      c.beginPath();
      let x = rnd() * w, y = rnd() * h; c.moveTo(x, y);
      const steps = 5 + Math.floor(rnd() * 9);
      for (let s = 0; s < steps; s++) { x += (rnd() - 0.5) * 52; y += (rnd() - 0.5) * 52; c.lineTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 2400; i++) { const v = 90 + Math.floor(rnd() * 90); c.fillStyle = `rgba(${v},${v},${v},0.35)`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
  }, true, false);
  return rockBumpCache;
}
/** Subtle Fresnel rim added to a standard material so hazards read at a distance. */
export function addFresnelRim(mat: THREE.MeshStandardMaterial, color: number, strength: number): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(color) };
    shader.uniforms.uRimStrength = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor; uniform float uRimStrength;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 rimV = normalize( vViewPosition ); float rimF = pow( 1.0 - clamp( dot( normal, rimV ), 0.0, 1.0 ), 3.0 ); totalEmissiveRadiance += uRimColor * rimF * uRimStrength; }`);
  };
  return mat;
}
/** Lower-body dirt/grime tint driven by object-space height, so it stays glued to the car. */
export function addDirtShader(mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 dirtCell = floor(vLocalPos.xz * 34.0) + floor(vLocalPos.yy * 34.0);
        float dirtN = fract(sin(dot(dirtCell, vec2(12.9898, 78.233))) * 43758.5453);
        float dirtF = smoothstep(0.5, 0.1, vLocalPos.y) * smoothstep(0.35, 0.8, dirtN);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.11, 0.06), dirtF * 0.34); }`);
  };
  return mat;
}
/** Tiny gradient-sky + ground + sun scene used to bake a PMREM environment per setting. */
export function buildEnvironmentScene(env: EnvDef): THREE.Scene {
  const s = new THREE.Scene();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(env.skyTop) }, bot: { value: new THREE.Color(env.skyBot) } },
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bot; void main(){ float h=clamp(normalize(vP).y*2.0+0.06,0.0,1.0); gl_FragColor=vec4(mix(bot,top,pow(h,0.6)),1.0); }`,
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 14), skyMat));
  const groundCol = env.id === 'desert' ? 0xb98a58 : env.id === 'mountain' ? 0x5c6e4a : 0x23262b;
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(55, 24), new THREE.MeshBasicMaterial({ color: groundCol }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; s.add(gnd);
  const sunCol = new THREE.Color(env.sunColor).multiplyScalar(env.id === 'city' ? 2.2 : 7);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: sunCol }));
  sunBall.position.copy(env.sunDir).multiplyScalar(48); s.add(sunBall);
  return s;
}
function noiseOver(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, rnd: () => number, alpha: number, light = true) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(rnd() * 90);
    ctx.fillStyle = light && rnd() > 0.5 ? `rgba(${170 + v},${170 + v},${170 + v},${alpha})` : `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
  }
}

/* ============================== particles ============================== */

interface SpawnOpts { pos: THREE.Vector3; vel: THREE.Vector3; life: number; size: number; sizeEnd: number; color: THREE.Color; alpha: number; gravity?: number; drag?: number; }
export class ParticleSystem {
  points: THREE.Points; geo: THREE.BufferGeometry;
  private max: number; private head = 0;
  private pos: Float32Array; private col: Float32Array; private siz: Float32Array; private alp: Float32Array;
  private vel: Float32Array; private life: Float32Array; private total: Float32Array;
  private s0: Float32Array; private s1: Float32Array; private a0: Float32Array; private grav: Float32Array; private drag: Float32Array; private phase: Float32Array;
  private mat: THREE.ShaderMaterial;
  constructor(max = 900, additive = false) {
    this.max = max;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.siz = new Float32Array(max); this.alp = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.total = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.a0 = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.phase = new Float32Array(max);
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -999;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.siz, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alp, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: 700 } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale;
        void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = clamp(aSize*uScale/max(1.0,-mv.z), 0.0, 340.0); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 uv=gl_PointCoord-0.5; float d=length(uv); float a=smoothstep(0.5,0.06,d)*vA; if(a<0.003) discard; gl_FragColor=vec4(vC,a); }`,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = additive ? 11 : 10;
  }
  setScale(s: number) { this.mat.uniforms.uScale.value = s; }
  spawn(o: SpawnOpts) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    this.pos[i * 3] = o.pos.x; this.pos[i * 3 + 1] = o.pos.y; this.pos[i * 3 + 2] = o.pos.z;
    this.vel[i * 3] = o.vel.x; this.vel[i * 3 + 1] = o.vel.y; this.vel[i * 3 + 2] = o.vel.z;
    this.life[i] = this.total[i] = o.life; this.s0[i] = o.size; this.s1[i] = o.sizeEnd; this.a0[i] = o.alpha;
    this.grav[i] = o.gravity ?? 0; this.drag[i] = o.drag ?? 0; this.phase[i] = Math.random() * 6.283;
    this.col[i * 3] = o.color.r; this.col[i * 3 + 1] = o.color.g; this.col[i * 3 + 2] = o.color.b;
    this.siz[i] = o.size; this.alp[i] = o.alpha;
  }
  update(dt: number) {
    if (dt <= 0) return;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) { this.alp[i] = 0; this.pos[i3 + 1] = -999; continue; }
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= dr; this.vel[i3 + 2] *= dr;
      this.vel[i3 + 1] = this.vel[i3 + 1] * dr + this.grav[i] * dt;
      // gentle curl/turbulence so smoke billows instead of travelling in straight lines
      const el = this.total[i] - this.life[i];
      this.vel[i3] += Math.sin(el * 2.1 + this.phase[i]) * dt * 0.55;
      this.vel[i3 + 2] += Math.cos(el * 1.7 + this.phase[i] * 1.3) * dt * 0.55;
      this.vel[i3 + 1] += Math.sin(el * 1.3 + this.phase[i] * 2.1) * dt * 0.3;
      this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const t = 1 - this.life[i] / this.total[i]; // 0 born -> 1 dead
      this.siz[i] = lerp(this.s0[i], this.s1[i], t);
      this.alp[i] = this.a0[i] * Math.sin(Math.PI * clamp(t, 0, 1)) * (t < 0.12 ? t / 0.12 : 1);
    }
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aColor') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aSize') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aAlpha') as THREE.BufferAttribute).needsUpdate = true;
  }
}

/* ============================== track ============================== */

export interface TrackData {
  curve: THREE.CatmullRomCurve3; pts: THREE.Vector3[]; tan: THREE.Vector3[]; nor: THREE.Vector3[];
  heading: number[]; curvature: number[]; raceOffset: number[];
  count: number; spacing: number; length: number; halfWidth: number;
  minX: number; maxX: number; minZ: number; maxZ: number;
  groundHeightAt(x: number, z: number): number;
  sampleAt(fIndex: number, outPos: THREE.Vector3, outTan: THREE.Vector3, outNor: THREE.Vector3): void;
  nearestIndex(pos: THREE.Vector3, last: number): number;
  pool?: { x: number; z: number; floorY: number; waterY: number; r: number };
  ramp?: { x: number; z: number; y: number; yaw: number };
  groundMesh?: THREE.Mesh; groundMatAO?: THREE.Material; groundMatPlain?: THREE.Material;
  roadMat?: THREE.MeshStandardMaterial;
  roadWetUniform?: { value: number };
}

export interface WaterInfo {
  group: THREE.Group;
  reflector: THREE.Mesh | null;
  fallback: THREE.Mesh;
  rippleTex: THREE.Texture;
  causticTexs: THREE.Texture[];
  timeUniform: { value: number } | null;
}

const TRACK_CONFIGS: Record<EnvId, { rx: number; rz: number; scales: number[]; heights: number[] }> = {
  city: { rx: 190, rz: 132, scales: [1.0, 0.9, 1.06, 0.8, 1.04, 0.94, 1.08, 0.9, 1.0, 0.86, 1.05, 0.95], heights: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  desert: { rx: 255, rz: 120, scales: [0.92, 1.14, 1.0, 1.24, 0.86, 1.08, 0.96, 1.2, 1.0, 0.9, 1.06, 1.0], heights: [0, 1, 2.4, 1.4, 0.4, 1.8, 3.2, 2.0, 0.8, 0.2, 1.2, 0.6] },
  mountain: { rx: 205, rz: 150, scales: [1.0, 0.72, 1.05, 0.82, 0.74, 1.1, 0.95, 0.78, 1.08, 0.85, 0.96, 1.12, 0.8, 1.0, 0.9], heights: [0, 3.5, 7, 4, 9, 12, 6, 10, 5, 8, 3, 6.5, 2.5, 4.5, 1.5] },
};

function buildTrackData(env: EnvDef, scene: THREE.Scene): TrackData {
  const cfg = TRACK_CONFIGS[env.id];
  const n = cfg.scales.length;
  const cps: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    cps.push(new THREE.Vector3(Math.cos(a) * cfg.rx * cfg.scales[i], cfg.heights[i], Math.sin(a) * cfg.rz * cfg.scales[i]));
  }
  const curve = new THREE.CatmullRomCurve3(cps, true, 'catmullrom', 0.55);
  const COUNT = 900;
  const pts = curve.getSpacedPoints(COUNT);
  const length = curve.getLength();
  const spacing = length / COUNT;
  const tan: THREE.Vector3[] = []; const nor: THREE.Vector3[] = []; const heading: number[] = [];
  for (let i = 0; i < COUNT; i++) {
    const p = pts[i], q = pts[(i + 1) % COUNT], o = pts[(i - 1 + COUNT) % COUNT];
    const t = new THREE.Vector3(q.x - o.x, 0, q.z - o.z).normalize();
    tan.push(t); nor.push(new THREE.Vector3(t.z, 0, -t.x)); heading.push(Math.atan2(t.x, t.z));
  }
  // curvature (signed, + = left turn), smoothed
  const rawCurv: number[] = new Array(COUNT).fill(0);
  for (let i = 0; i < COUNT; i++) {
    const a = heading[(i - 4 + COUNT) % COUNT], b = heading[(i + 4) % COUNT];
    rawCurv[i] = wrapAngle(b - a) / (8 * spacing);
  }
  const curvature: number[] = new Array(COUNT).fill(0);
  const smoothArr = (src: number[], win: number) => {
    const out = new Array(COUNT).fill(0); let s = 0;
    for (let i = -win; i <= win; i++) s += src[(i + COUNT) % COUNT];
    for (let i = 0; i < COUNT; i++) { out[i] = s / (win * 2 + 1); s -= src[(i - win + COUNT * 2) % COUNT]; s += src[(i + win + 1) % COUNT]; }
    return out;
  };
  const curvS = smoothArr(rawCurv, 7);
  for (let i = 0; i < COUNT; i++) curvature[i] = curvS[i];
  // racing line lateral offset (positive = left / inside of a left turn), smoothed generously
  const rawOff = curvature.map(c => clamp(c * 300, -5.4, 5.4));
  const raceOffset = smoothArr(rawOff, 34);
  for (let i = 0; i < COUNT; i++) raceOffset[i] = clamp(raceOffset[i], -5.4, 5.4);

  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }

  // ---- ground heightfield (mesh + query share the same grid) ----
  const GSIZE = 920, GSEG = 140;
  const heights = new Float32Array((GSEG + 1) * (GSEG + 1));
  const coarse: THREE.Vector3[] = [];
  for (let i = 0; i < COUNT; i += 4) coarse.push(pts[i]);
  const nearestCoarse = (x: number, z: number) => {
    let best = 1e12, by = 0;
    for (const p of coarse) { const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < best) { best = d; by = p.y; } }
    return { d: Math.sqrt(best), y: by };
  };
  const baseHill = (x: number, z: number) => {
    if (env.id === 'city') return -0.12 + Math.sin(x * 0.05) * Math.cos(z * 0.045) * 0.05;
    if (env.id === 'desert') {
      const d = Math.hypot(x, z);
      const large = (fbm2(x * 0.0038, z * 0.0038, 11, 4) - 0.5) * 15;
      const med = (fbm2(x * 0.018, z * 0.018, 23, 3) - 0.5) * 2.6;
      const ripple = (fbm2(x * 0.07, z * 0.07, 37, 2) - 0.5) * 0.5;
      let h = large + med + ripple;
      if (d > 270) h += (d - 270) * 0.13 + (fbm2(Math.cos(Math.atan2(z, x)) * 2.7 + 9, d * 0.012, 41, 3) - 0.5) * 12;
      return h - 0.12;
    }
    const d = Math.hypot(x, z);
    let h = (fbm2(x * 0.008, z * 0.008, 7, 4) - 0.5) * 17 + (fbm2(x * 0.035, z * 0.035, 19, 3) - 0.5) * 2.4;
    if (d > 250) h += (d - 250) * 0.2;
    return h;
  };
  // desert oasis pool depression (kept clear of the track corridor)
  let poolX = 0, poolZ = 0, poolFloorY = 0;
  const POOL_IDX = 330, POOL_OFF = 24, POOL_R = 13;
  if (env.id === 'desert') {
    const pc = pts[POOL_IDX], pn = nor[POOL_IDX];
    poolX = pc.x + pn.x * POOL_OFF; poolZ = pc.z + pn.z * POOL_OFF; poolFloorY = pc.y - 1.35;
  }
  for (let iz = 0; iz <= GSEG; iz++) {
    for (let ix = 0; ix <= GSEG; ix++) {
      const x = -GSIZE / 2 + (ix / GSEG) * GSIZE, z = -GSIZE / 2 + (iz / GSEG) * GSIZE;
      const near = nearestCoarse(x, z);
      const t = smoothstep(17, 56, near.d);
      let hgt = lerp(near.y - 0.14, baseHill(x, z), t);
      if (env.id === 'desert') {
        const pd = Math.hypot(x - poolX, z - poolZ);
        if (pd < 36) {
          // flat landing shelf beyond the pool, then the pool depression itself
          const landY = pts[POOL_IDX].y - 0.18;
          hgt = lerp(landY, hgt, smoothstep(20, 36, pd) * smoothstep(12, 17, near.d) + (1 - smoothstep(12, 17, near.d)) * 1) ;
          if (pd < 22) {
            const corridor = smoothstep(13, 20, near.d);
            hgt = lerp(hgt, poolFloorY, smoothstep(9, 20, pd) * corridor);
          }
        }
      }
      heights[iz * (GSEG + 1) + ix] = hgt;
    }
  }
  const groundHeightAt = (x: number, z: number) => {
    const gx = clamp((x + GSIZE / 2) / GSIZE, 0, 1) * GSEG, gz = clamp((z + GSIZE / 2) / GSIZE, 0, 1) * GSEG;
    const x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
    const x1 = Math.min(x0 + 1, GSEG), z1 = Math.min(z0 + 1, GSEG);
    const idx = (a: number, b: number) => heights[b * (GSEG + 1) + a];
    return lerp(lerp(idx(x0, z0), idx(x1, z0), fx), lerp(idx(x0, z1), idx(x1, z1), fx), fz);
  };

  // ---- ground mesh: luminance detail + normal/roughness maps, vertex-colour tinting (AO in hollows) ----
  let groundMeshRef: THREE.Mesh | null = null;
  let groundMatAORef: THREE.Material | null = null;
  let groundMatPlainRef: THREE.Material | null = null;
  {
    const rnd = mulberry32(77);
    const gt = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = env.id === 'city' ? '#8b9096' : '#d3d3d3'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 430; i++) {
        const v = 175 + Math.floor(rnd() * 60);
        c.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.09})`;
        c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 5 + rnd() * 30, 3 + rnd() * 15, rnd() * 3, 0, 7); c.fill();
      }
      if (env.id === 'desert') {
        for (let i = 0; i < 170; i++) { // wind streaks
          const v = 150 + Math.floor(rnd() * 95);
          c.fillStyle = `rgba(${v},${v},${v},${0.07 + rnd() * 0.1})`;
          c.save(); c.translate(rnd() * w, rnd() * h); c.rotate(0.42); c.fillRect(-30 - rnd() * 40, -2, 60 + rnd() * 80, 3 + rnd() * 4); c.restore();
        }
      }
      if (env.id === 'city') {
        c.strokeStyle = 'rgba(36,38,44,0.6)'; c.lineWidth = 3;
        for (let i = 0; i <= w; i += 128) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
      }
      noiseOver(c, w, h, 7000, rnd, 0.17);
      for (let i = 0; i < 300; i++) { // pebble grain with a light offset edge
        const x = rnd() * w, y = rnd() * h, v = 120 + Math.floor(rnd() * 60);
        c.fillStyle = `rgba(${v},${v},${v},0.4)`; c.fillRect(x, y, 2, 2);
        c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x + 1, y - 1, 2, 1);
      }
    });
    const gNormal = makeNoiseNormalTexture(256, (x, y) => env.id === 'desert'
      ? fbm2(x * 0.045, y * 0.045, 51, 4) + 0.22 * Math.sin(y * 0.38 + x * 0.06)
      : fbm2(x * 0.06, y * 0.06, 51, 4), env.id === 'desert' ? 1.7 : 1.1);
    const gRough = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) { const v = 170 + Math.floor(rnd() * 70); c.fillStyle = `rgba(${v},${v},${v},${0.12 + rnd() * 0.15})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 5 + rnd() * 24, 3 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); }
      noiseOver(c, w, h, 1800, rnd, 0.12);
    }, true, false);
    const ROW = GSEG + 1, CELL = GSIZE / GSEG;
    const hIdx = (ix: number, iz: number) => heights[clamp(iz, 0, GSEG) * ROW + clamp(ix, 0, GSEG)];
    const cDeep = new THREE.Color(0x9a6836), cPale = new THREE.Color(0xe6c586), cHollow = new THREE.Color(0x6b4423), cSlopeD = new THREE.Color(0x8a5a36);
    const cGrass = new THREE.Color(0x4a6335), cDry = new THREE.Color(0x7a7a4e), cRocky = new THREE.Color(0x74766e);
    const tmpC = new THREE.Color();
    const posArr = new Float32Array((GSEG + 1) * (GSEG + 1) * 3);
    const uvArr = new Float32Array((GSEG + 1) * (GSEG + 1) * 2);
    const colArr = new Float32Array((GSEG + 1) * (GSEG + 1) * 3);
    let vi = 0;
    for (let iz = 0; iz <= GSEG; iz++) for (let ix = 0; ix <= GSEG; ix++) {
      const x = -GSIZE / 2 + (ix / GSEG) * GSIZE, z = -GSIZE / 2 + (iz / GSEG) * GSIZE;
      const hgt = heights[iz * ROW + ix];
      posArr[vi * 3] = x; posArr[vi * 3 + 1] = hgt; posArr[vi * 3 + 2] = z;
      uvArr[vi * 2] = x / 9.5; uvArr[vi * 2 + 1] = z / 9.5;
      const hE = hIdx(ix + 1, iz), hW = hIdx(ix - 1, iz), hN = hIdx(ix, iz + 1), hS = hIdx(ix, iz - 1);
      const slope = Math.hypot((hE - hW) / (2 * CELL), (hN - hS) / (2 * CELL));
      const hollow = clamp(((hE + hW + hN + hS) / 4 - hgt) * 0.4, 0, 1);
      const hn = clamp((hgt + 2) / 15, 0, 1);
      if (env.id === 'desert') {
        tmpC.copy(cDeep).lerp(cPale, clamp(hn * 0.75 + (1 - hollow) * 0.35, 0, 1));
        tmpC.lerp(cHollow, hollow * 0.6);
        tmpC.lerp(cSlopeD, smoothstep(0.3, 0.75, slope) * 0.45);
      } else if (env.id === 'mountain') {
        if (realTextures.forestGround.color) {
          const gv = 0.94 + (vnoise(x * 0.03, z * 0.03, 5) - 0.5) * 0.24;
          tmpC.setRGB(gv, gv, gv * 0.93);
          tmpC.multiplyScalar(1 - hollow * 0.28);
          tmpC.lerp(cRocky, smoothstep(0.35, 0.85, slope) * 0.45);
        } else {
          tmpC.copy(cGrass).lerp(cDry, hn * 0.6);
          tmpC.lerp(cRocky, smoothstep(0.35, 0.85, slope) * 0.65);
          tmpC.multiplyScalar(1 - hollow * 0.3);
        }
      } else {
        const g = clamp(0.52 - hollow * 0.16 + (vnoise(x * 0.05, z * 0.05, 3) - 0.5) * 0.16, 0.34, 0.64);
        tmpC.setRGB(g * (0.96), g, g * 1.07);
      }
      colArr[vi * 3] = tmpC.r; colArr[vi * 3 + 1] = tmpC.g; colArr[vi * 3 + 2] = tmpC.b;
      vi++;
    }
    const idxArr: number[] = [];
    for (let iz = 0; iz < GSEG; iz++) for (let ix = 0; ix < GSEG; ix++) {
      const a = iz * ROW + ix, b = a + 1, d = a + ROW, e = d + 1;
      idxArr.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    g.setIndex(idxArr); g.computeVertexNormals();
    const nScale = env.id === 'desert' ? 0.55 : env.id === 'mountain' ? 0.4 : 0.22;
    const photoGround = env.id === 'mountain' ? realTextures.forestGround : env.id === 'city' ? realTextures.concrete : {};
    const usePhotoGround = !!photoGround.color;
    const matAO = usePhotoGround
      ? new THREE.MeshStandardMaterial({ map: photoGround.color, normalMap: photoGround.normal ?? gNormal, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: photoGround.roughness ?? gRough, roughness: 1, metalness: 0, vertexColors: true })
      : new THREE.MeshStandardMaterial({ map: gt, normalMap: gNormal, normalScale: new THREE.Vector2(nScale, nScale), roughnessMap: gRough, roughness: 1, metalness: 0, vertexColors: true });
    const plainCol = env.id === 'desert' ? 0xd8b47f : env.id === 'mountain' ? 0x7d8f63 : 0x5a6068;
    const matPlain = usePhotoGround
      ? new THREE.MeshStandardMaterial({ map: photoGround.color, roughnessMap: photoGround.roughness ?? gRough, roughness: 1, metalness: 0, color: 0xb9c4a8 })
      : new THREE.MeshStandardMaterial({ map: gt, roughnessMap: gRough, roughness: 1, metalness: 0, color: plainCol });
    const m = new THREE.Mesh(g, matAO);
    m.receiveShadow = true; scene.add(m);
    groundMeshRef = m; groundMatAORef = matAO; groundMatPlainRef = matPlain;
  }

  const halfWidth = 7.6;
  const ribbon = (hw: number, yOff: number, mat: THREE.Material, type: 'road' | 'shoulder') => {
    const rows = COUNT + 1;
    const pos = new Float32Array(rows * 2 * 3); const uv = new Float32Array(rows * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i <= COUNT; i++) {
      const s = i % COUNT; const p = pts[s], nv = nor[s];
      const dist = i * spacing;
      pos.set([p.x - nv.x * hw, p.y + yOff, p.z - nv.z * hw, p.x + nv.x * hw, p.y + yOff, p.z + nv.z * hw], i * 6);
      const v = type === 'road' ? dist / 9 : dist / 5;
      uv.set([0, v, 1, v], i * 4);
      if (i < COUNT) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; scene.add(mesh);
    return mesh;
  };

  // shoulder (gravel / pavement verge)
  {
    const rnd = mulberry32(env.id === 'desert' ? 5 : env.id === 'mountain' ? 9 : 3);
    const base = env.id === 'desert' ? '#b98955' : env.id === 'mountain' ? '#5d5a4e' : '#2c2f34';
    const st = canvasTex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); noiseOver(c, w, h, 2200, rnd, 0.22); });
    const gravelPhoto = env.id === 'mountain' ? realTextures.gravel.color?.clone() : undefined;
    if (gravelPhoto) { gravelPhoto.repeat.set(4, 2); gravelPhoto.wrapS = gravelPhoto.wrapT = THREE.RepeatWrapping; gravelPhoto.needsUpdate = true; }
    ribbon(halfWidth + 9.4, -0.05, new THREE.MeshStandardMaterial({ map: gravelPhoto ?? st, bumpMap: gravelPhoto ?? st, bumpScale: 0.6, roughness: 1 }), 'shoulder');
  }
  let roadMatRef: THREE.MeshStandardMaterial | null = null;
  const roadWetUniform = { value: 0.0 };
  // asphalt road with painted lines baked into the texture
  {
    const rnd = mulberry32(41);
    const baseC = env.id === 'desert' ? '#3f3b36' : '#33373c';
    const roadTex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = baseC; c.fillRect(0, 0, w, h);
      noiseOver(c, w, h, 5200, rnd, 0.055);
      // subtle tyre-polished dark racing-line grooves + asphalt wear patches
      c.fillStyle = 'rgba(0,0,0,0.14)';
      c.fillRect(w * 0.16, 0, w * 0.18, h); c.fillRect(w * 0.66, 0, w * 0.18, h);
      c.fillStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 6; i++) {
        c.fillRect(rnd() * w * 0.85, rnd() * h, 26 + rnd() * 54, 4 + rnd() * 14);
      }
      // crisp shoulder edge lines + inner rumble border
      c.fillStyle = env.id === 'city' ? '#d7dde6' : '#e8e4da';
      c.fillRect(14, 0, 8, h); c.fillRect(w - 22, 0, 8, h);
      // subtle centre dashed line
      c.fillStyle = env.id === 'desert' ? '#f2c14e' : '#e8ecf2';
      c.fillRect(w / 2 - 4, 8, 8, h * 0.34);
    });
    let roadNormal: THREE.Texture = makeNoiseNormalTexture(256, (x, y) => fbm2(x * 0.06, y * 0.06, 31, 4), 1.4);
    let roadRough: THREE.Texture = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(205,205,205,${0.06 + rnd() * 0.1})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 26, 4 + rnd() * 14, rnd() * 3, 0, 7); c.fill(); }
      noiseOver(c, w, h, 1600, rnd, 0.06);
    }, true, false);
    if (realTextures.asphalt.normal) { const cl = realTextures.asphalt.normal.clone(); cl.repeat.set(2, 2); cl.wrapS = cl.wrapT = THREE.RepeatWrapping; cl.needsUpdate = true; roadNormal = cl; }
    if (realTextures.asphalt.roughness) { const cl = realTextures.asphalt.roughness.clone(); cl.repeat.set(2, 2); cl.wrapS = cl.wrapT = THREE.RepeatWrapping; cl.needsUpdate = true; roadRough = cl; }
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, normalMap: roadNormal, normalScale: new THREE.Vector2(0.18, 0.18), roughnessMap: roadRough, roughness: 1, metalness: 0, envMapIntensity: 0.35 });
    // Procedural world-space puddle mask: zero extra render pass, crisp dry -> damp -> wet puddle blending!
    roadMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = roadWetUniform;
      shader.vertexShader = 'varying vec3 vRoadWPos;\n' + shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  vRoadWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
      shader.fragmentShader = 'uniform float uWetness;\nvarying vec3 vRoadWPos;\n' + shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         if (uWetness > 0.02) {
           float pN = sin(vRoadWPos.x * 0.19) * cos(vRoadWPos.z * 0.17) + 0.5 * sin((vRoadWPos.x + vRoadWPos.z) * 0.34);
           float puddle = smoothstep(0.15, 0.72, pN * 0.5 + 0.5) * uWetness;
           roughnessFactor = mix(roughnessFactor, 0.06, puddle);
         }`,
      ).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uWetness > 0.02) {
           diffuseColor.rgb *= mix(1.0, 0.74, uWetness * 0.65);
         }`,
      );
    };
    roadMatRef = roadMat;
    ribbon(halfWidth, 0, roadMat, 'road');
  }
  // kerbs (red/white) both edges
  {
    const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    for (const side of [-1, 1]) {
      const rows = COUNT + 1;
      const pos = new Float32Array(rows * 2 * 3); const col = new Float32Array(rows * 2 * 3);
      const idx: number[] = [];
      const cRed = new THREE.Color(0xb3242a), cWhite = new THREE.Color(0xdfe3e8);
      for (let i = 0; i <= COUNT; i++) {
        const s = i % COUNT; const p = pts[s], nv = nor[s];
        const a = halfWidth - 0.05, b = halfWidth + 0.95;
        pos.set([p.x + nv.x * a * side, p.y + 0.02, p.z + nv.z * a * side, p.x + nv.x * b * side, p.y + 0.02, p.z + nv.z * b * side], i * 6);
        const c = Math.floor(i / 3) % 2 === 0 ? cRed : cWhite;
        col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
        if (i < COUNT) { const al = i * 2; idx.push(al, al + 2, al + 1, al + 1, al + 2, al + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, kerbMat); m.receiveShadow = true; scene.add(m);
    }
  }
  // start line + gantry
  {
    const chk = canvasTex(256, 64, (c, w, h) => { const s = 32; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) { c.fillStyle = (x + y) % 2 ? '#111' : '#eee'; c.fillRect(x * s, y * s, s, s); } }, false);
    const p0 = pts[0], t0 = tan[0];
    const line = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2, 3.4), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.9 }));
    line.rotation.order = 'YXZ'; line.rotation.y = heading[0]; line.rotation.x = -Math.PI / 2;
    line.position.set(p0.x, p0.y + 0.025, p0.z); line.receiveShadow = true; scene.add(line);
    const gantry = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x8b939c, metalness: 0.85, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.4, roughness: 0.6 });
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 7.2, 10), metal);
      pillar.position.set(s * (halfWidth + 1.6), 3.6, 0); pillar.castShadow = true; gantry.add(pillar);
    }
    const bannerTex = canvasTex(1024, 128, (c, w, h) => {
      c.fillStyle = '#0b0d12'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff6a26'; c.fillRect(0, h - 14, w, 14);
      c.font = '700 74px Rajdhani, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
      c.fillText('A P E X   G P', w / 2, 86);
      const s = 32; for (let x = 0; x < w / s; x++) { c.fillStyle = x % 2 ? '#111' : '#eee'; c.fillRect(x * s, 0, s, 12); }
    }, false);
    const banner = new THREE.Mesh(new THREE.BoxGeometry((halfWidth + 1.6) * 2 + 1, 1.5, 0.5), new THREE.MeshStandardMaterial({ map: bannerTex, emissive: 0xffffff, emissiveMap: bannerTex, emissiveIntensity: env.id === 'city' ? 0.9 : 0.25, roughness: 0.6 }));
    banner.position.y = 6.6; banner.castShadow = true; gantry.add(banner);
    const truss = new THREE.Mesh(new THREE.BoxGeometry((halfWidth + 1.6) * 2, 0.35, 0.35), dark);
    truss.position.y = 7.55; gantry.add(truss);
    gantry.position.set(p0.x, p0.y, p0.z);
    // pillars sit along local X; rotate so local X aligns with the track normal (across the road)
    gantry.rotation.y = heading[0];
    scene.add(gantry);
    void t0;
  }

  const td: TrackData = {
    curve, pts, tan, nor, heading, curvature, raceOffset,
    count: COUNT, spacing, length, halfWidth, minX, maxX, minZ, maxZ, groundHeightAt,
    sampleAt(fIndex, outPos, outTan, outNor) {
      const i0 = Math.floor(fIndex), f = fIndex - i0;
      const a = ((i0 % COUNT) + COUNT) % COUNT, b = (a + 1) % COUNT;
      outPos.lerpVectors(pts[a], pts[b], f);
      outTan.lerpVectors(tan[a], tan[b], f).normalize();
      outNor.lerpVectors(nor[a], nor[b], f).normalize();
    },
    nearestIndex(pos, last) {
      let best = last, bd = Infinity;
      for (let k = -38; k <= 38; k++) {
        const i = (((last + k) % COUNT) + COUNT) % COUNT;
        const dx = pts[i].x - pos.x, dz = pts[i].z - pos.z, d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    },
  };
  td.groundMesh = groundMeshRef ?? undefined;
  td.groundMatAO = groundMatAORef ?? undefined;
  td.groundMatPlain = groundMatPlainRef ?? undefined;
  td.roadMat = roadMatRef ?? undefined;
  td.roadWetUniform = roadWetUniform;
  if (env.id === 'desert') td.pool = { x: poolX, z: poolZ, floorY: poolFloorY, waterY: poolFloorY + 0.55, r: POOL_R };
  if (env.id === 'desert') {
    const rp = pts[315], rn = nor[315];
    const bx = rp.x - rn.x * 1.0, bz = rp.z - rn.z * 1.0;
    const lx = poolX + nor[POOL_IDX].x * 17, lz = poolZ + nor[POOL_IDX].z * 17;
    const yaw = Math.atan2(lx - bx, lz - bz);
    // stored position is the wedge lip (launch point), 6.5 m along the ramp direction from its base
    td.ramp = { x: bx + Math.sin(yaw) * 6.5, z: bz + Math.cos(yaw) * 6.5, y: rp.y, yaw };
  }
  return td;
}

/* ============================== rocks ============================== */

/** Irregular displaced rock with height-based vertex colours (dark, rough base). */
export function makeRockGeometry(seed = 1, detail = 1, palette: 'desert' | 'mountain' = 'desert', strata = false): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const cDark = new THREE.Color(palette === 'desert' ? 0x6e4f30 : 0x4c4f4c);
  const cLight = new THREE.Color(palette === 'desert' ? 0xa87f52 : 0x8d9189);
  const cBand = new THREE.Color(palette === 'desert' ? 0x8c4f2d : 0x6d6a61);
  const d = new THREE.Vector3(), v = new THREE.Vector3(), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    d.copy(v).normalize();
    const n = 0.20 * Math.sin(d.x * 5.1 + seed) + 0.17 * Math.sin(d.y * 6.3 + seed * 1.7)
      + 0.19 * Math.sin(d.z * 4.4 - seed * 0.9) + 0.13 * Math.sin((d.x + d.y) * 9.1 + seed * 2.3)
      + 0.09 * Math.sin((d.z - d.x) * 13.7 - seed);
    const r = 1 + n * 0.62;
    v.copy(d).multiplyScalar(r);
    v.y *= 0.8;
    if (v.y < -0.6) v.y = -0.6 + (v.y + 0.6) * 0.25;
    pos.setXYZ(i, v.x, v.y, v.z);
    tmp.copy(cDark).lerp(cLight, smoothstep(-0.75, 0.95, v.y));
    const varn = 0.84 + hash2(Math.round(d.x * 40) + seed * 7, Math.round(d.y * 40) - seed * 3) * 0.32;
    tmp.multiplyScalar(varn);
    if (strata) {
      const band = 0.5 + 0.5 * Math.sin(v.y * 6.5 + seed + d.x * 1.5);
      tmp.lerp(cBand, band * 0.38);
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
export const rockMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, flatShading: true, bumpMap: getRockBumpTexture(), bumpScale: 0.6 });

/** Fading tyre-track decals left by the player car (instanced soft strips). */
export class TyreTracks {
  mesh: THREE.InstancedMesh;
  private items: { x: number; y: number; z: number; yaw: number; age: number; life: number; tr: number; tg: number; tb: number; active: boolean }[] = [];
  private head = 0;
  private dummy = new THREE.Object3D();
  private scratch = new THREE.Color();
  private geo: THREE.BufferGeometry;
  private mat: THREE.MeshBasicMaterial;
  constructor(max = 900) {
    const tex = canvasTex(64, 128, (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ax = Math.pow(Math.sin(Math.PI * (x + 0.5) / w), 0.55);
        const ay = Math.min(1, Math.sin(Math.PI * (y + 0.5) / h) * 3.2);
        const i = (y * w + x) * 4;
        img.data[i] = 36; img.data[i + 1] = 28; img.data[i + 2] = 20;
        img.data[i + 3] = Math.round(ax * ay * 210);
      }
      c.putImageData(img, 0, 0);
    }, false);
    this.geo = new THREE.PlaneGeometry(0.34, 1.05); this.geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
    this.dummy.scale.set(0, 0, 0); this.dummy.updateMatrix();
    for (let i = 0; i < max; i++) {
      this.items.push({ x: 0, y: -50, z: 0, yaw: 0, age: 1e9, life: 1, tr: 0, tg: 0, tb: 0, active: false });
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.scratch.setRGB(1, 1, 1));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  }
  spawn(x: number, y: number, z: number, yaw: number, onRoad: boolean) {
    const idx = this.head;
    const it = this.items[idx];
    this.head = (idx + 1) % this.items.length;
    it.x = x; it.y = y; it.z = z; it.yaw = yaw; it.age = 0; it.life = 10 + Math.random() * 5; it.active = true;
    if (onRoad) { it.tr = 0.22; it.tg = 0.22; it.tb = 0.24; } else { it.tr = 2.7; it.tg = 2.0; it.tb = 1.25; }
    this.dummy.position.set(x, y, z); this.dummy.rotation.set(0, yaw, 0); this.dummy.scale.set(1, 1, 1); this.dummy.updateMatrix();
    this.mesh.setMatrixAt(idx, this.dummy.matrix);
    this.mesh.setColorAt(idx, this.scratch.setRGB(1, 1, 1));
    if (this.mesh.instanceMatrix) this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt: number) {
    let any = false;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (!it.active) continue;
      any = true;
      it.age += dt;
      const k = clamp(it.age / it.life, 0, 1);
      if (k >= 1) {
        it.active = false;
        this.dummy.position.set(it.x, -50, it.z); this.dummy.scale.set(0, 0, 0); this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const e = k * k * (3 - 2 * k);
      this.mesh.setColorAt(i, this.scratch.setRGB(lerp(1, it.tr, e), lerp(1, it.tg, e), lerp(1, it.tb, e)));
      this.dummy.position.set(it.x, it.y, it.z); this.dummy.rotation.set(0, it.yaw, 0);
      const wdt = 1 - 0.35 * e;
      this.dummy.scale.set(wdt, 1, 1); this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    this.mesh.dispose();
    this.geo.dispose();
    this.mat.map?.dispose();
    this.mat.dispose();
  }
}

/* ============================== scenery ============================== */

interface SceneryExtras {
  flagMat: THREE.ShaderMaterial | null;
  hazeGroup: THREE.Group | null;
  hazeTex: THREE.Texture | null;
  water: WaterInfo | null;
  sunShafts: THREE.Group | null;
  life: TrackLife | null;
  birds: BirdFlocks | null;
  drifters: AmbientDrifters | null;
  forestExtras: ForestExtras | null;
  cityExtras: CityExtras | null;
}

function buildScenery(env: EnvDef, td: TrackData, scene: THREE.Scene, aoDecals: THREE.Object3D[], waterRes: number): SceneryExtras {
  const extra: SceneryExtras = { flagMat: null, hazeGroup: null, hazeTex: null, water: null, sunShafts: null, life: null, birds: null, drifters: null, forestExtras: null, cityExtras: null };
  const rnd = mulberry32(env.id === 'city' ? 1234 : env.id === 'desert' ? 777 : 4242);
  const dummy = new THREE.Object3D();
  const coarsePts: THREE.Vector3[] = [];
  for (let i = 0; i < td.count; i += 4) coarsePts.push(td.pts[i]);
  const distToTrack = (x: number, z: number) => { let b = 1e12; for (const p of coarsePts) { const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < b) b = d; } return Math.sqrt(b); };

  if (env.id === 'city') {
    // --- distant skyline blocks pushed back behind the detailed hero city street ---
    const winTex = canvasTex(256, 512, (c, w, h) => {
      c.fillStyle = '#11151d'; c.fillRect(0, 0, w, h);
      const r = mulberry32(9);
      for (let y = 8; y < h - 10; y += 17) for (let x = 8; x < w - 10; x += 15) {
        const lit = r();
        c.fillStyle = lit > 0.74 ? '#ffd98a' : lit > 0.62 ? '#9fd0ff' : lit > 0.47 ? '#46536a' : '#1b2330';
        c.fillRect(x, y, 9, 10);
      }
    });
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
    const bMat = new THREE.MeshStandardMaterial({ map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.65, roughness: 0.85, color: 0x6b7788 });
    const COUNTB = 110;
    const buildings = new THREE.InstancedMesh(bGeo, bMat, COUNTB);
    let placed = 0, guard = 0;
    while (placed < COUNTB && guard++ < 4000) {
      const a = rnd() * Math.PI * 2, rad = 58 + rnd() * 290;
      const x = Math.cos(a) * rad * 1.15, z = Math.sin(a) * rad;
      if (distToTrack(x, z) < 48) continue;
      const hgt = 18 + rnd() * rnd() * 76, wid = 12 + rnd() * 16;
      dummy.position.set(x, -0.1, z); dummy.rotation.set(0, rnd() * Math.PI, 0); dummy.scale.set(wid, hgt, wid * (0.7 + rnd() * 0.6));
      dummy.updateMatrix(); buildings.setMatrixAt(placed++, dummy.matrix);
    }
    buildings.count = placed; scene.add(buildings);
    // --- Detailed hero city street (multi-part buildings, shopfronts, balconies, rooftops, bridge, traffic lights, benches, parked cars) ---
    extra.cityExtras = buildCityShowcase(td.pts, td.nor, td.heading, td.halfWidth, td.groundHeightAt, distToTrack, realTextures.concrete.color ?? null, rnd);
    extra.cityExtras.nightMats.push(bMat);
    scene.add(extra.cityExtras.group);
    // --- cobra-head street lamps along the track (no sphere heads) ---
    const spots: number[] = [];
    for (let i = 16; i < td.count; i += Math.round(30 / td.spacing)) spots.push(i);
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.6, 6); poleGeo.translate(0, 3.3, 0);
    const armGeo = new THREE.BoxGeometry(1.7, 0.1, 0.12); armGeo.translate(0.78, 6.55, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3c434c, metalness: 0.72, roughness: 0.45 });
    const poles = new THREE.InstancedMesh(mergeGeometries([poleGeo, armGeo])!, poleMat, spots.length);
    const lampGeo = new THREE.BoxGeometry(0.72, 0.1, 0.34);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffc882, emissiveIntensity: 3.4 });
    const lamps = new THREE.InstancedMesh(lampGeo, lampMat, spots.length);
    extra.cityExtras.nightMats.push(lampMat);
    const poolGeo = new THREE.CircleGeometry(5.6, 20); poolGeo.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
    const pools = new THREE.InstancedMesh(poolGeo, poolMat, spots.length);
    spots.forEach((si, k) => {
      const side = k % 2 === 0 ? 1 : -1;
      const p = td.pts[si], nv = td.nor[si];
      const x = p.x + nv.x * side * (td.halfWidth + 2.6), z = p.z + nv.z * side * (td.halfWidth + 2.6);
      const gy = td.groundHeightAt(x, z);
      const inYaw = td.heading[si] + (side > 0 ? Math.PI : 0);
      dummy.position.set(x, gy, z); dummy.rotation.set(0, inYaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      poles.setMatrixAt(k, dummy.matrix);
      const ix = -nv.x * side, iz = -nv.z * side;
      dummy.position.set(x + ix * 1.4, p.y + 6.46, z + iz * 1.4); dummy.rotation.set(0, inYaw, 0); dummy.updateMatrix(); lamps.setMatrixAt(k, dummy.matrix);
      dummy.position.set(p.x + nv.x * side * (td.halfWidth - 1.2), p.y + 0.06, p.z + nv.z * side * (td.halfWidth - 1.2)); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); pools.setMatrixAt(k, dummy.matrix);
    });
    poles.castShadow = true;
    scene.add(poles, lamps, pools);
    // billboards
    const words = ['APEX GP', 'NITRO-X', 'TURBO', 'VELOCITY', 'DRIFT KING', 'OCTANE'];
    const cols = ['#ff6a26', '#37d5ff', '#ffd24d', '#ff3b81', '#2ee66b', '#c792ff'];
    for (let i = 0; i < 7; i++) {
      const si = Math.floor((i + 0.5) * td.count / 7) % td.count;
      const side = i % 2 ? 1 : -1; const p = td.pts[si], nv = td.nor[si];
      const x = p.x + nv.x * side * (td.halfWidth + 9), z = p.z + nv.z * side * (td.halfWidth + 9);
      const tex = canvasTex(512, 128, (c, w, h) => {
        c.fillStyle = '#0a0d13'; c.fillRect(0, 0, w, h); c.strokeStyle = cols[i % cols.length]; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
        c.font = '700 62px Rajdhani, sans-serif'; c.textAlign = 'center'; c.fillStyle = cols[i % cols.length];
        c.fillText(words[i % words.length], w / 2, 86);
      }, false);
      const grp = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(9, 2.3, 0.3), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.7 }));
      board.position.y = 4.6; board.castShadow = true; grp.add(board);
      const postM = new THREE.MeshStandardMaterial({ color: 0x39404a, metalness: 0.7, roughness: 0.5 });
      for (const px of [-3.4, 3.4]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.6, 8), postM); post.position.set(px, 2.3, 0); grp.add(post); }
      grp.position.set(x, td.groundHeightAt(x, z), z);
      grp.rotation.y = td.heading[si] + Math.PI; // board width across the road, face toward approaching cars
      scene.add(grp);
    }
  }

  if (env.id === 'desert') {
    // cacti
    const cactusGeo = new THREE.CapsuleGeometry(0.34, 1.9, 4, 10); cactusGeo.translate(0, 1.3, 0);
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x3e6b34, roughness: 0.9 });
    const NC = 90;
    const cacti = new THREE.InstancedMesh(cactusGeo, cactusMat, NC);
    let placed = 0, guard = 0;
    while (placed < NC && guard++ < 3000) {
      const a = rnd() * Math.PI * 2, rad = rr2(rnd, 20, 300);
      const x = Math.cos(a) * rad * 1.3, z = Math.sin(a) * rad;
      if (distToTrack(x, z) < 16) continue;
      dummy.position.set(x, td.groundHeightAt(x, z) - 0.15, z); dummy.rotation.set(0, rnd() * 3, 0);
      const s = 0.7 + rnd() * 1.1; dummy.scale.set(s, s * (0.8 + rnd() * 0.7), s); dummy.updateMatrix();
      cacti.setMatrixAt(placed++, dummy.matrix);
    }
    cacti.count = placed; cacti.castShadow = true; scene.add(cacti);
    // dry scrub
    const scrubGeo = new THREE.ConeGeometry(0.9, 0.8, 7); scrubGeo.translate(0, 0.35, 0);
    const scrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const NS = 160; const scrub = new THREE.InstancedMesh(scrubGeo, scrubMat, NS);
    const sc = new THREE.Color();
    placed = 0; guard = 0;
    while (placed < NS && guard++ < 3000) {
      const a = rnd() * Math.PI * 2, rad = rr2(rnd, 12, 300);
      const x = Math.cos(a) * rad * 1.3, z = Math.sin(a) * rad;
      if (distToTrack(x, z) < 12) continue;
      dummy.position.set(x, td.groundHeightAt(x, z) - 0.1, z); dummy.rotation.set(0, rnd() * 3, 0);
      const s = 0.6 + rnd() * 1.4; dummy.scale.set(s, s, s); dummy.updateMatrix();
      scrub.setMatrixAt(placed, dummy.matrix);
      // Warm sage / dry ochre / straw desert shrub tint variation
      sc.setHSL(0.11 + rnd() * 0.11, 0.28 + rnd() * 0.2, 0.34 + rnd() * 0.18);
      scrub.setColorAt(placed, sc);
      placed++;
    }
    scrub.count = placed;
    if (scrub.instanceColor) scrub.instanceColor.needsUpdate = true;
    scene.add(scrub);
    // distant cliffs with sedimentary strata banding
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rnd() * 0.45, rad = 320 + rnd() * 95;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      const cliff = new THREE.Mesh(makeRockGeometry(300 + i * 37, 1, 'desert', true), rockMaterial);
      const sx = 18 + rnd() * 24, sy = sx * (0.6 + rnd() * 0.35), sz = sx * (0.7 + rnd() * 0.5);
      cliff.scale.set(sx, sy, sz);
      cliff.position.set(x, td.groundHeightAt(x, z) + sy * 0.05, z);
      cliff.rotation.y = rnd() * 3;
      scene.add(cliff);
    }
    // layered distant sunset mesa / canyon horizon rings (zero empty horizon gaps)
    {
      const desertRings = [
        { rIn: 320, rOut: 410, hBase: 16, hAmp: 46, cLow: 0x8d5b34, cHigh: 0xb97b49, segs: 84, seed: 17 },
        { rIn: 430, rOut: 560, hBase: 28, hAmp: 68, cLow: 0x9b6844, cHigh: 0xd09262, segs: 80, seed: 43 },
      ];
      for (const rc of desertRings) {
        const pos: number[] = []; const col: number[] = []; const idx: number[] = [];
        const cL = new THREE.Color(rc.cLow), cH = new THREE.Color(rc.cHigh), tmp = new THREE.Color();
        for (let i = 0; i <= rc.segs; i++) {
          const a = (i / rc.segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const n = 0.5 + 0.35 * Math.sin(a * 6 + rc.seed) + 0.25 * Math.sin(a * 13 + rc.seed * 1.4);
          const peakH = rc.hBase + Math.min(0.88, Math.max(0.08, n)) * rc.hAmp; // flat-topped mesa silhouette
          pos.push(ca * rc.rIn, -10, sa * rc.rIn, ca * rc.rOut, peakH, sa * rc.rOut, ca * (rc.rOut + 70), -18, sa * (rc.rOut + 70));
          tmp.copy(cL).lerp(cH, Math.min(1, peakH / (rc.hBase + rc.hAmp)));
          col.push(cL.r, cL.g, cL.b, tmp.r, tmp.g, tmp.b, cH.r, cH.g, cH.b);
          if (i < rc.segs) {
            const b = i * 3;
            idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        geo.setIndex(idx); geo.computeVertexNormals();
        scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide })));
      }
    }
    // route marker posts with reflectors
    const postGeo = new THREE.BoxGeometry(0.16, 1.5, 0.16); postGeo.translate(0, 0.75, 0);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.8 });
    const reflGeo = new THREE.BoxGeometry(0.3, 0.22, 0.06);
    const reflMat = new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff7722, emissiveIntensity: 1.6 });
    const postIdx: number[] = [];
    for (let i = 12; i < td.count; i += Math.round(26 / td.spacing)) postIdx.push(i);
    const posts = new THREE.InstancedMesh(postGeo, postMat, postIdx.length);
    const refls = new THREE.InstancedMesh(reflGeo, reflMat, postIdx.length);
    postIdx.forEach((si, k) => {
      const side = k % 2 ? 1 : -1; const p = td.pts[si], nv = td.nor[si];
      const x = p.x + nv.x * side * (td.halfWidth + 2.2), z = p.z + nv.z * side * (td.halfWidth + 2.2);
      const gy = td.groundHeightAt(x, z);
      dummy.position.set(x, gy, z); dummy.rotation.set(0, td.heading[si], 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); posts.setMatrixAt(k, dummy.matrix);
      dummy.position.set(x - nv.x * side * 0.12, gy + 1.25, z - nv.z * side * 0.12); dummy.rotation.set(0, td.heading[si] + Math.PI / 2, 0); dummy.updateMatrix(); refls.setMatrixAt(k, dummy.matrix);
    });
    scene.add(posts, refls);
  }

  if (env.id === 'mountain') {
    // pines: two instanced meshes (trunks + foliage cones, 2 layers)
    const NP = 260;
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.4, 7); trunkGeo.translate(0, 1.2, 0);
    const barkSet = realTextures.bark;
    const trunkMat = barkSet.color
      ? new THREE.MeshStandardMaterial({ map: barkSet.color, normalMap: barkSet.normal ?? null, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: barkSet.roughness ?? null, roughness: 1 })
      : new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 1 });
    const folGeo = new THREE.ConeGeometry(1.9, 5.2, 9); folGeo.translate(0, 2.6, 0);
    const folMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, NP);
    const fols = new THREE.InstancedMesh(folGeo, folMat, NP * 2);
    const pineSpots: { x: number; z: number; y: number; s: number; rz: number }[] = [];
    let placed = 0, guard = 0;
    while (placed < NP && guard++ < 6000) {
      const a = rnd() * Math.PI * 2, rad = rr2(rnd, 18, 320);
      const x = Math.cos(a) * rad * 1.2, z = Math.sin(a) * rad;
      if (distToTrack(x, z) < 15) continue;
      const gy = td.groundHeightAt(x, z);
      const s = 0.85 + rnd() * 1.5;
      dummy.position.set(x, gy - 0.1, z); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(x, gy + 1.4 * s, z); dummy.scale.set(s, s, s); dummy.updateMatrix(); fols.setMatrixAt(placed * 2, dummy.matrix);
      dummy.position.set(x, gy + 3.6 * s, z); dummy.scale.set(s * 0.62, s * 0.75, s * 0.62); dummy.updateMatrix(); fols.setMatrixAt(placed * 2 + 1, dummy.matrix);
      pineSpots.push({ x, z, y: gy, s, rz: rnd() * 3 });
      placed++;
    }
    trunks.count = placed; fols.count = placed * 2;
    { // per-instance foliage tint variation so no two pines read alike
      const cc = new THREE.Color();
      for (let i = 0; i < placed; i++) {
        cc.setHSL(0.27 + rnd() * 0.05, 0.38 + rnd() * 0.16, 0.15 + rnd() * 0.11);
        fols.setColorAt(i * 2, cc);
        fols.setColorAt(i * 2 + 1, cc.clone().offsetHSL(0, 0, 0.03));
      }
      if (fols.instanceColor) fols.instanceColor.needsUpdate = true;
    }
    trunks.castShadow = true; fols.castShadow = true;
    scene.add(trunks, fols);
    // scanned pine template (when a decimated asset is supplied) replaces the cone placeholders
    const pineSwayUniforms: { value: number }[] = [];
    if (realTreeTemplate.scene) {
      const tpl = realTreeTemplate.scene;
      tpl.updateMatrixWorld(true);
      const groups = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
      tpl.traverse(o => {
        const mm = o as THREE.Mesh;
        if (!mm.isMesh) return;
        const mats = Array.isArray(mm.material) ? mm.material : [mm.material];
        mats.forEach(mt => {
          const gsrc = (mm.geometry as THREE.BufferGeometry).clone();
          gsrc.applyMatrix4(mm.matrixWorld);
          gsrc.deleteAttribute('tangent');
          const key2 = (mt as THREE.MeshStandardMaterial).name || 'mat';
          if (!groups.has(key2)) groups.set(key2, { mat: mt, geos: [] });
          groups.get(key2)!.geos.push(gsrc);
        });
      });
      let builtTree = false;
      for (const { mat, geos } of groups.values()) {
        const merged = mergeGeometries(geos);
        if (!merged) continue;
        const m2 = (mat as THREE.MeshStandardMaterial).clone();
        if (/twig|leaf|needle/i.test(m2.name || '')) { m2.alphaTest = 0.42; m2.side = THREE.DoubleSide; }
        const swayU = { value: 0 };
        pineSwayUniforms.push(swayU);
        m2.onBeforeCompile = (shader) => {
          shader.uniforms.uSwayTime = swayU;
          shader.vertexShader = 'uniform float uSwayTime;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float pSway = max(0.0, position.y - 0.18) * 0.042;
             transformed.x += sin(uSwayTime * 1.25 + instanceMatrix[3].x * 0.09 + instanceMatrix[3].z * 0.07) * pSway;
             transformed.z += cos(uSwayTime * 1.05 + instanceMatrix[3].z * 0.09) * pSway * 0.65;`,
          );
        };
        const im = new THREE.InstancedMesh(merged, m2, pineSpots.length);
        pineSpots.forEach((p, k) => {
          dummy.position.set(p.x, p.y - 0.05, p.z);
          dummy.rotation.set(0, p.rz, 0);
          const sc = p.s * 5.5; // template is unit-height; narrower than tall reads as a pine cluster
          dummy.scale.set(sc * 0.45, sc, sc * 0.45);
          dummy.updateMatrix();
          im.setMatrixAt(k, dummy.matrix);
        });
        im.castShadow = true; im.receiveShadow = true;
        scene.add(im);
        builtTree = true;
      }
      if (builtTree) { trunks.visible = false; fols.visible = false; }
    }
    // Real forest showcase: layered mountain ridges, alpine lake with reflections, broadleaf/birch tree species with sway, wildflowers
    extra.forestExtras = buildForestShowcase(td.pts, td.nor, td.groundHeightAt, distToTrack, trunkMat, waterRes, rnd);
    extra.forestExtras.swayUniforms.push(...pineSwayUniforms);
    scene.add(extra.forestExtras.group);
    // Real Poly Haven bush & fern scatter along road edges (when loaded)
    const scatterGltf = (tpl: THREE.Object3D | null, count: number, minOff: number, maxOff: number, minS: number, maxS: number) => {
      if (!tpl) return;
      for (let i = 0; i < count; i++) {
        const si = Math.floor(rnd() * td.count);
        const p = td.pts[si], nv = td.nor[si];
        const side = rnd() < 0.5 ? -1 : 1;
        const off = side * (minOff + rnd() * (maxOff - minOff));
        const x = p.x + nv.x * off, z = p.z + nv.z * off;
        if (distToTrack(x, z) < minOff - 0.8) continue;
        const inst = tpl.clone();
        const s = minS + rnd() * (maxS - minS);
        inst.scale.setScalar(s);
        inst.position.set(x, td.groundHeightAt(x, z) - 0.04, z);
        inst.rotation.y = rnd() * Math.PI * 2;
        scene.add(inst);
      }
    };
    scatterGltf(realBushTemplate.scene, 36, 9.5, 22, 1.0, 2.2);
    scatterGltf(realFernTemplate.scene, 55, 8.8, 19, 0.9, 1.8);
    // contact shadow decals at pine bases
    {
      const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);
      const blobMat = new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, opacity: 0.5, depthWrite: false });
      const pineBlobs = new THREE.InstancedMesh(blobGeo, blobMat, pineSpots.length);
      pineSpots.forEach((p, k) => {
        dummy.position.set(p.x, p.y + 0.06, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(p.s * 3.1, 1, p.s * 3.1); dummy.updateMatrix();
        pineBlobs.setMatrixAt(k, dummy.matrix);
      });
      pineBlobs.renderOrder = 2;
      scene.add(pineBlobs); aoDecals.push(pineBlobs);
    }
    // guardrail on outside of tight corners
    const railSegs: { i: number; side: number }[] = [];
    for (let i = 0; i < td.count; i += 3) {
      if (Math.abs(td.curvature[i]) > 0.011) railSegs.push({ i, side: td.curvature[i] > 0 ? -1 : 1 });
    }
    const railGeo = new THREE.BoxGeometry(0.08, 0.32, 1); railGeo.translate(0, 0, 0.5);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xb9c1c9, metalness: 0.85, roughness: 0.35 });
    const rails = new THREE.InstancedMesh(railGeo, railMat, railSegs.length);
    const postGeo = new THREE.BoxGeometry(0.14, 0.75, 0.14); postGeo.translate(0, 0.37, 0);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x6b6f66, roughness: 0.8 });
    const posts = new THREE.InstancedMesh(postGeo, postMat, railSegs.length);
    railSegs.forEach((r, k) => {
      const p = td.pts[r.i], nv = td.nor[r.i];
      const x = p.x + nv.x * r.side * (td.halfWidth + 1.7), z = p.z + nv.z * r.side * (td.halfWidth + 1.7);
      const segLen = td.spacing * 3 + 0.3;
      dummy.position.set(x, p.y + 0.62, z); dummy.rotation.set(0, td.heading[r.i], 0); dummy.scale.set(1, 1, segLen); dummy.updateMatrix(); rails.setMatrixAt(k, dummy.matrix);
      dummy.position.set(x, td.groundHeightAt(x, z), z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); posts.setMatrixAt(k, dummy.matrix);
    });
    rails.castShadow = true;
    scene.add(rails, posts);
    // red/white edge marker posts everywhere
    const postIdx: number[] = [];
    for (let i = 8; i < td.count; i += Math.round(20 / td.spacing)) postIdx.push(i);
    const mpGeo = new THREE.BoxGeometry(0.18, 1.1, 0.18); mpGeo.translate(0, 0.55, 0);
    const mpMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
    const tpGeo = new THREE.BoxGeometry(0.2, 0.3, 0.2); tpGeo.translate(0, 0.92, 0);
    const tpMat = new THREE.MeshStandardMaterial({ color: 0x881111, emissive: 0xaa1616, emissiveIntensity: 0.5 });
    const mps = new THREE.InstancedMesh(mpGeo, mpMat, postIdx.length);
    const tps = new THREE.InstancedMesh(tpGeo, tpMat, postIdx.length);
    postIdx.forEach((si, k) => {
      const side = k % 2 ? 1 : -1; const p = td.pts[si], nv = td.nor[si];
      const x = p.x + nv.x * side * (td.halfWidth + 1.9), z = p.z + nv.z * side * (td.halfWidth + 1.9);
      dummy.position.set(x, td.groundHeightAt(x, z), z); dummy.rotation.set(0, td.heading[si], 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      mps.setMatrixAt(k, dummy.matrix); tps.setMatrixAt(k, dummy.matrix);
    });
    scene.add(mps, tps);
    // bushes: jittered organic blobs with green-brown variation
    {
      const bushGeo = new THREE.IcosahedronGeometry(1, 2);
      const bp = bushGeo.getAttribute('position');
      const bcol = new Float32Array(bp.count * 3);
      const bv = new THREE.Vector3(), bc = new THREE.Color(), bcA = new THREE.Color(0x35502a), bcB = new THREE.Color(0x6d7038);
      for (let i = 0; i < bp.count; i++) {
        bv.fromBufferAttribute(bp, i);
        const bd = bv.clone().normalize();
        const n = 1 + 0.28 * Math.sin(bd.x * 6.1 + 3) + 0.22 * Math.sin(bd.y * 7.3) + 0.24 * Math.sin(bd.z * 5.4 + 1.3);
        bv.copy(bd).multiplyScalar(n); bv.y *= 0.62;
        bp.setXYZ(i, bv.x, bv.y, bv.z);
        bc.copy(bcA).lerp(bcB, clamp(bv.y + 0.7, 0, 1) * (0.45 + hash2(i, 7) * 0.55));
        bcol[i * 3] = bc.r; bcol[i * 3 + 1] = bc.g; bcol[i * 3 + 2] = bc.b;
      }
      bushGeo.setAttribute('color', new THREE.BufferAttribute(bcol, 3));
      bushGeo.computeVertexNormals();
      const bushMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
      const NB = 150;
      const bushes = new THREE.InstancedMesh(bushGeo, bushMat, NB);
      let placedB = 0, guardB = 0;
      while (placedB < NB && guardB++ < 3000) {
        const si = Math.floor(rnd() * td.count);
        const p = td.pts[si], nv = td.nor[si];
        const side = rnd() < 0.5 ? -1 : 1;
        const off = side * (10 + rnd() * 38);
        const x = p.x + nv.x * off, z = p.z + nv.z * off;
        if (distToTrack(x, z) < 9.5) continue;
        const s = 0.5 + rnd() * 1.3;
        dummy.position.set(x, td.groundHeightAt(x, z) + s * 0.3, z);
        dummy.rotation.set(0, rnd() * 3, 0);
        dummy.scale.set(s, s * (0.7 + rnd() * 0.5), s);
        dummy.updateMatrix();
        bushes.setMatrixAt(placedB++, dummy.matrix);
      }
      bushes.count = placedB; bushes.castShadow = true; bushes.receiveShadow = true;
      scene.add(bushes);
    }
    // grass tuft cards along the road edges
    {
      const grassTex2 = canvasTex(128, 128, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        const rr = mulberry32(31);
        for (let i = 0; i < 46; i++) {
          const x0 = w / 2 + (rr() - 0.5) * 70;
          const bend = (rr() - 0.5) * 46;
          const hgt = 54 + rr() * 66;
          const gr = 58 + Math.floor(rr() * 62);
          c.strokeStyle = `rgba(${gr * 0.55 | 0},${gr + 30},${gr * 0.42 | 0},0.95)`;
          c.lineWidth = 2 + rr() * 2.2;
          c.beginPath(); c.moveTo(x0, h); c.quadraticCurveTo(x0 + bend * 0.3, h - hgt * 0.6, x0 + bend, h - hgt); c.stroke();
        }
      }, false);
      const p1 = new THREE.PlaneGeometry(1.15, 0.75); p1.translate(0, 0.36, 0);
      const p2 = p1.clone(); p2.rotateY(Math.PI / 2);
      const cardGeo = mergeGeometries([p1, p2])!;
      const grassMat = new THREE.MeshStandardMaterial({ map: grassTex2, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1 });
      const grassSway = { value: 0 };
      if (extra.forestExtras) extra.forestExtras.swayUniforms.push(grassSway);
      grassMat.onBeforeCompile = (shader) => {
        shader.uniforms.uGrassTime = grassSway;
        shader.vertexShader = 'uniform float uGrassTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float gTip = clamp(position.y / 0.72, 0.0, 1.0);
           transformed.x += sin(uGrassTime * 2.2 + instanceMatrix[3].x * 0.25 + instanceMatrix[3].z * 0.18) * 0.14 * gTip;
           transformed.z += cos(uGrassTime * 1.7 + instanceMatrix[3].z * 0.22) * 0.08 * gTip;`,
        );
      };
      const NG = 640;
      const cards = new THREE.InstancedMesh(cardGeo, grassMat, NG);
      const gc = new THREE.Color();
      let placedG = 0, guardG = 0;
      while (placedG < NG && guardG++ < 5200) {
        const si = Math.floor(rnd() * td.count);
        const p = td.pts[si], nv = td.nor[si];
        const side = rnd() < 0.5 ? -1 : 1;
        const off = side * (8.6 + rnd() * 20);
        const x = p.x + nv.x * off, z = p.z + nv.z * off;
        if (distToTrack(x, z) < 8.4) continue;
        const s = 0.65 + rnd() * 1.25;
        dummy.position.set(x, td.groundHeightAt(x, z) - 0.03, z);
        dummy.rotation.set(0, rnd() * 3, 0);
        dummy.scale.set(s, s * (0.75 + rnd() * 0.6), s);
        dummy.updateMatrix();
        cards.setMatrixAt(placedG, dummy.matrix);
        // Natural multi-shade green, olive, and sun-dried meadow variation
        const gHue = rnd() > 0.8 ? 0.14 + rnd() * 0.05 : 0.24 + rnd() * 0.09;
        gc.setHSL(gHue, 0.34 + rnd() * 0.24, 0.36 + rnd() * 0.22);
        cards.setColorAt(placedG, gc);
        placedG++;
      }
      cards.count = placedG;
      if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
      cards.receiveShadow = true;
      scene.add(cards);
    }
    // chevron warning signs on the outside of tight corners
    {
      const chevTex = canvasTex(256, 128, (c, w, h) => {
        c.fillStyle = '#a31616'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f2f2f2'; c.lineWidth = 15; c.lineJoin = 'round';
        for (const ox of [-40, 50, 140]) { c.beginPath(); c.moveTo(ox, h * 0.18); c.lineTo(ox + 52, h / 2); c.lineTo(ox, h * 0.82); c.stroke(); }
        noiseOver(c, w, h, 500, rnd, 0.1);
      }, false);
      const boardMat = new THREE.MeshStandardMaterial({ map: chevTex, roughness: 0.6, metalness: 0.1 });
      const postMat2 = new THREE.MeshStandardMaterial({ color: 0x555b61, metalness: 0.7, roughness: 0.5 });
      let lastSign = -1000;
      for (let i = 30; i < td.count - 30; i += 6) {
        if (Math.abs(td.curvature[i]) < 0.022 || i - lastSign < 70) continue;
        lastSign = i;
        const side = td.curvature[i] > 0 ? -1 : 1;
        const p = td.pts[i], nv = td.nor[i];
        const x = p.x + nv.x * side * (td.halfWidth + 3.4), z = p.z + nv.z * side * (td.halfWidth + 3.4);
        const grp = new THREE.Group();
        grp.position.set(x, td.groundHeightAt(x, z), z);
        grp.rotation.y = td.heading[i] + Math.PI;
        const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 0.08), boardMat);
        board.position.y = 1.35; board.castShadow = true;
        board.scale.x = td.curvature[i] > 0 ? -1 : 1;
        grp.add(board);
        for (const px of [-0.85, 0.85]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 7), postMat2);
          post.position.set(px, 0.7, 0); grp.add(post);
        }
        scene.add(grp);
      }
    }
    // soft sun shafts through the canopy (billboard light shafts — a simplified god-ray stand-in)
    {
      const shaftTex = canvasTex(128, 256, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'destination-in';
        const hg = c.createLinearGradient(0, 0, w, 0);
        hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(0.5, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = hg; c.fillRect(0, 0, w, h);
      }, false);
      const grpS = new THREE.Group();
      pineSpots.filter((_, i) => i % 34 === 0).slice(0, 8).forEach(p => {
        const mat = new THREE.SpriteMaterial({ map: shaftTex, color: 0xffe2a8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, rotation: 0.45 });
        const sp = new THREE.Sprite(mat);
        sp.position.set(p.x + 3, p.y + 11, p.z);
        sp.scale.set(7, 26, 1);
        sp.renderOrder = 7;
        grpS.add(sp);
      });
      scene.add(grpS);
      extra.sunShafts = grpS;
    }
  }

  // rocks in desert & mountain: three displaced variants instanced round-robin so no two look alike
  if (env.id !== 'city') {
    const palette: 'desert' | 'mountain' = env.id === 'desert' ? 'desert' : 'mountain';
    const placements: { x: number; z: number; y: number; s: number; sy: number; rz: number }[] = [];
    let guard = 0;
    while (placements.length < 130 && guard++ < 4000) {
      const a = rnd() * Math.PI * 2, rad = rr2(rnd, 14, 310);
      const x = Math.cos(a) * rad * 1.25, z = Math.sin(a) * rad;
      if (distToTrack(x, z) < 13) continue;
      const s = 0.5 + rnd() * 2.2;
      placements.push({ x, z, y: td.groundHeightAt(x, z), s, sy: 0.6 + rnd() * 0.5, rz: rnd() * 3 });
    }
    if (env.id === 'mountain') {
      for (let i = 0; i < 10; i++) {
        const si = Math.floor(rnd() * td.count);
        const p = td.pts[si], nv = td.nor[si];
        const side = rnd() < 0.5 ? -1 : 1;
        const off = side * (19 + rnd() * 26);
        const x = p.x + nv.x * off, z = p.z + nv.z * off;
        placements.push({ x, z, y: td.groundHeightAt(x, z), s: 3 + rnd() * 4, sy: 0.7 + rnd() * 0.5, rz: rnd() * 3 });
      }
    }
    const variants = [makeRockGeometry(11, 1, palette), makeRockGeometry(47, 1, palette), makeRockGeometry(83, 1, palette)];
    variants.forEach((geo, v) => {
      const subset = placements.filter((_, i) => i % 3 === v);
      const im = new THREE.InstancedMesh(geo, rockMaterial, subset.length);
      subset.forEach((p, k) => {
        dummy.position.set(p.x, p.y + p.s * p.sy * 0.28, p.z);
        dummy.rotation.set(rnd() * 0.6, p.rz, rnd() * 0.6);
        dummy.scale.set(p.s, p.s * p.sy, p.s * (0.7 + rnd() * 0.6));
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      });
      im.castShadow = true; im.receiveShadow = true;
      scene.add(im);
    });
    // contact shadow decals under every rock
    const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);
    const blobMat = new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, opacity: 0.45, depthWrite: false });
    const blobs = new THREE.InstancedMesh(blobGeo, blobMat, placements.length);
    placements.forEach((p, k) => {
      dummy.position.set(p.x, p.y + 0.06, p.z); dummy.rotation.set(0, p.rz, 0); dummy.scale.set(p.s * 2.5, 1, p.s * 2.5); dummy.updateMatrix();
      blobs.setMatrixAt(k, dummy.matrix);
    });
    blobs.renderOrder = 2;
    scene.add(blobs); aoDecals.push(blobs);
    // hero scanned rocks (Poly Haven CC0) placed large near the forest road
    if (env.id === 'mountain') {
      const templates = [realRockTemplates.rock07, realRockTemplates.stone01].filter(Boolean) as THREE.Object3D[];
      for (const tpl of templates) {
        for (let i = 0; i < 7; i++) {
          const si = Math.floor(rnd() * td.count);
          const p = td.pts[si], nv = td.nor[si];
          const side = rnd() < 0.5 ? -1 : 1;
          const off = side * (11 + rnd() * 16);
          const x = p.x + nv.x * off, z = p.z + nv.z * off;
          const rock = tpl.clone();
          const s = 1.2 + rnd() * 2.2;
          rock.scale.set(s * (0.8 + rnd() * 0.5), s * (0.6 + rnd() * 0.4), s * (0.8 + rnd() * 0.5));
          rock.position.set(x, td.groundHeightAt(x, z) - 0.15, z);
          rock.rotation.y = rnd() * Math.PI * 2;
          rock.traverse(o => { const mm = o as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
          scene.add(rock);
        }
      }
    }
  }

  // distant mountain silhouettes from scanned rock templates (when loaded)
  {
    const templates = [realRockTemplates.rock07, realRockTemplates.stone01].filter(Boolean) as THREE.Object3D[];
    if (templates.length) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + rnd() * 0.4, rad = 400 + rnd() * 110;
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const rock = templates[i % templates.length].clone();
        const sx = 45 + rnd() * 55;
        rock.scale.set(sx, sx * (0.4 + rnd() * 0.25), sx * (0.7 + rnd() * 0.4));
        rock.position.set(x, td.groundHeightAt(x, z) - sx * 0.12, z);
        rock.rotation.y = rnd() * 3;
        rock.traverse(o => { const mm = o as THREE.Mesh; if (mm.isMesh) { mm.castShadow = false; mm.receiveShadow = false; } });
        scene.add(rock);
      }
    }
  }

  // ---- waving flags (vertex-wave cloth with fake subsurface backlight) ----
  {
    const flagTex = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = '#17263f'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff6a26'; c.fillRect(0, h * 0.62, w, h * 0.16);
      c.fillStyle = '#e8eef4'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 8, w, 8);
      c.font = '700 44px Rajdhani, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffffff';
      c.fillText('APEX GP', w / 2, 58);
      noiseOver(c, w, h, 900, rnd, 0.08);
    }, false);
    const flagMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 }, uMap: { value: flagTex },
        uSunDir: { value: env.sunDir.clone() }, uSunColor: { value: new THREE.Color(env.sunColor) },
        uFogColor: { value: new THREE.Color(env.fog) }, uFogNear: { value: env.fogNear }, uFogFar: { value: env.fogFar },
      },
      vertexShader: `
        uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vWorld; varying float vDist;
        void main(){
          vUv = uv;
          vec3 p = position;
          vec4 wp0 = modelMatrix * vec4(p, 1.0);
          float phase = wp0.x * 0.07 + wp0.z * 0.11;
          float k = clamp(position.x / 2.3, 0.0, 1.0);
          float a1 = position.x * 2.4 - uTime * 6.0 + phase;
          float a2 = position.x * 5.2 - uTime * 9.5 + phase * 1.7 + position.y * 2.0;
          float dz = (sin(a1) * 0.16 + sin(a2) * 0.06) * k;
          float dzdx = (cos(a1) * 2.4 * 0.16 + cos(a2) * 5.2 * 0.06) * k;
          p.z += dz;
          vN = normalize(mat3(modelMatrix) * normalize(vec3(-dzdx, 0.15, 1.0)));
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorld = wp.xyz;
          vec4 mv = viewMatrix * wp;
          vDist = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
        varying vec2 vUv; varying vec3 vN; varying vec3 vWorld; varying float vDist;
        void main(){
          vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
          vec3 base = texture2D(uMap, uv).rgb;
          vec3 N = normalize(vN);
          float diff = clamp(dot(N, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
          vec3 V = normalize(cameraPosition - vWorld);
          float back = pow(clamp(dot(V, -uSunDir), 0.0, 1.0), 3.0);
          vec3 col = base * (0.38 + diff * 0.75) * (uSunColor * 0.35 + vec3(0.65));
          col += base * uSunColor * back * 0.85;
          float fogF = smoothstep(uFogNear, uFogFar, vDist);
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    extra.flagMat = flagMat;
    const poleMatF = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, metalness: 0.85, roughness: 0.35 });
    const finialMat = new THREE.MeshStandardMaterial({ color: 0xff6a26, roughness: 0.4, metalness: 0.3, emissive: 0x903c08, emissiveIntensity: 0.35 });
    const clothGeo = new THREE.PlaneGeometry(2.3, 1.35, 16, 10); clothGeo.translate(1.15, 0, 0);
    const addFlag = (x: number, y: number, z: number, yaw: number) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 7.4, 8), poleMatF);
      pole.position.y = 3.7; pole.castShadow = true; g.add(pole);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), finialMat);
      fin.position.y = 7.45; g.add(fin);
      const cloth = new THREE.Mesh(clothGeo, flagMat);
      cloth.position.set(0.07, 6.65, 0); cloth.castShadow = true; g.add(cloth);
      scene.add(g);
    };
    {
      const p = td.pts[0], nv = td.nor[0];
      addFlag(p.x + nv.x * (td.halfWidth + 2.2), p.y, p.z + nv.z * (td.halfWidth + 2.2), td.heading[0] + Math.PI / 2);
      addFlag(p.x - nv.x * (td.halfWidth + 2.2), p.y, p.z - nv.z * (td.halfWidth + 2.2), td.heading[0] + Math.PI / 2);
    }
    {
      const cand: number[] = [];
      for (let i = 40; i < td.count - 40; i += 8) cand.push(i);
      cand.sort((a, b) => Math.abs(td.curvature[b]) - Math.abs(td.curvature[a]));
      const chosen: number[] = [];
      for (const idx of cand) {
        if (chosen.length >= 6) break;
        if (chosen.every(j => Math.abs(j - idx) > td.count * 0.09)) chosen.push(idx);
      }
      for (const idx of chosen) {
        const p = td.pts[idx], nv = td.nor[idx];
        const side = td.curvature[idx] > 0 ? -1 : 1;
        const x = p.x + nv.x * side * (td.halfWidth + 3), z = p.z + nv.z * side * (td.halfWidth + 3);
        addFlag(x, td.groundHeightAt(x, z), z, td.heading[idx] + Math.PI / 2 + (rnd() - 0.5) * 0.5);
      }
    }
  }

  // ---- low dust haze layers (desert dust / mountain mist), kept away from the road ----
  if (env.id !== 'city') {
    const hazeTex = canvasTex(256, 128, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const rr = mulberry32(64);
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.04 + rr() * 0.08})`; c.fillRect(rr() * w, rr() * h, 30 + rr() * 90, 2 + rr() * 4); }
    }, true, false);
    const hazeMat = new THREE.MeshBasicMaterial({
      map: hazeTex, color: env.id === 'desert' ? 0xe8b57e : 0xdfe9ee,
      transparent: true, opacity: env.id === 'desert' ? 0.16 : 0.09, depthWrite: false,
    });
    const grp = new THREE.Group();
    const countH = env.id === 'desert' ? 9 : 5;
    for (let i = 0; i < countH; i++) {
      let x = 0, z = 0, tries = 0;
      do {
        const a = rnd() * Math.PI * 2, rad = 70 + rnd() * 240;
        x = Math.cos(a) * rad; z = Math.sin(a) * rad;
      } while (distToTrack(x, z) < 34 && ++tries < 20);
      const geo = new THREE.PlaneGeometry(120 + rnd() * 80, 40 + rnd() * 30); geo.rotateX(-Math.PI / 2);
      const p = new THREE.Mesh(geo, hazeMat);
      p.position.set(x, td.groundHeightAt(x, z) + 2.5 + rnd() * 3, z);
      p.rotation.y = rnd() * 3; p.renderOrder = 6;
      grp.add(p);
    }
    scene.add(grp);
    extra.hazeGroup = grp; extra.hazeTex = hazeTex;
  }

  // ---- desert oasis pool: planar reflections, ripples, caustics over sunken rocks ----
  if (env.id === 'desert' && td.pool) {
    const pool = td.pool;
    const grp = new THREE.Group();
    grp.position.set(pool.x, 0, pool.z);
    scene.add(grp);
    const ringGeo = new THREE.RingGeometry(pool.r - 2.2, pool.r + 3.4, 40); ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0x6e5233, roughness: 0.55, transparent: true, opacity: 0.85 }));
    ring.position.y = pool.waterY - 0.34; ring.receiveShadow = true; grp.add(ring);
    const causticTexs: THREE.Texture[] = [];
    const mkCaustic = (seed: number, opacity: number, yOff: number) => {
      const rr = mulberry32(seed);
      const tex = canvasTex(256, 256, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.shadowBlur = 7; c.shadowColor = 'rgba(160,230,240,0.9)';
        for (let i = 0; i < 85; i++) {
          c.strokeStyle = `rgba(190,240,248,${0.25 + rr() * 0.5})`; c.lineWidth = 1 + rr() * 1.6;
          const cx = rr() * w, cy = rr() * h, rad = 7 + rr() * 22, n = 5 + Math.floor(rr() * 4);
          c.beginPath();
          for (let k2 = 0; k2 <= n; k2++) {
            const a2 = (k2 / n) * Math.PI * 2 + rr() * 0.5;
            const px = cx + Math.cos(a2) * rad * (0.7 + rr() * 0.5), py = cy + Math.sin(a2) * rad * (0.7 + rr() * 0.5);
            if (k2 === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.stroke();
        }
      }, true, false);
      tex.repeat.set(3, 3);
      causticTexs.push(tex);
      const geo = new THREE.CircleGeometry(pool.r * 0.94, 36); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.y = pool.floorY + yOff; m.renderOrder = 3;
      grp.add(m);
    };
    mkCaustic(71, 0.5, 0.12);
    mkCaustic(123, 0.32, 0.18);
    const wetRockMat = rockMaterial.clone(); wetRockMat.roughness = 0.38;
    for (let i = 0; i < 7; i++) {
      const rock = new THREE.Mesh(makeRockGeometry(700 + i * 29, 1, 'desert'), wetRockMat);
      const a = rnd() * Math.PI * 2, rr2 = pool.r * (0.2 + rnd() * 0.62);
      const s = 1 + rnd() * 1.7;
      rock.scale.set(s, s * 0.7, s);
      rock.position.set(Math.cos(a) * rr2, pool.floorY + 0.35 + rnd() * 0.45, Math.sin(a) * rr2);
      rock.rotation.y = rnd() * 3;
      rock.receiveShadow = true;
      grp.add(rock);
    }
    const fbGeo = new THREE.CircleGeometry(pool.r, 40); fbGeo.rotateX(-Math.PI / 2);
    const fallback = new THREE.Mesh(fbGeo, new THREE.MeshStandardMaterial({ color: 0x2e4d4a, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92, envMapIntensity: 1.2 }));
    fallback.position.y = pool.waterY;
    fallback.visible = waterRes === 0;
    grp.add(fallback);
    let reflector: THREE.Mesh | null = null;
    let timeUniform: { value: number } | null = null;
    if (waterRes > 0) {
      const refl = new Reflector(new THREE.CircleGeometry(pool.r, 40), {
        clipBias: 0.003, textureWidth: waterRes, textureHeight: waterRes, color: 0x8fa3ab, multisample: 2,
      });
      const mat = refl.material as THREE.ShaderMaterial;
      const replaced = mat.fragmentShader.replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `vec4 distortUv = vUv;
         distortUv.xy += vec2( sin( vUv.x * 140.0 + uTime * 1.6 ) + sin( vUv.y * 190.0 - uTime * 1.25 ), cos( vUv.y * 170.0 - uTime * 1.45 ) ) * distortUv.w * 0.0038;
         vec4 base = texture2DProj( tDiffuse, distortUv );`,
      );
      if (replaced !== mat.fragmentShader) {
        mat.fragmentShader = replaced.replace('uniform vec3 color;', 'uniform vec3 color;\nuniform float uTime;');
        mat.uniforms.uTime = { value: 0 };
        timeUniform = mat.uniforms.uTime;
        mat.needsUpdate = true;
      }
      refl.rotation.x = -Math.PI / 2;
      refl.position.y = pool.waterY;
      grp.add(refl);
      reflector = refl;
    }
    const rippleTex = canvasTex(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const rr = mulberry32(9);
      c.shadowBlur = 5; c.shadowColor = 'rgba(220,245,250,0.8)';
      for (let i = 0; i < 130; i++) {
        c.strokeStyle = `rgba(230,248,252,${0.15 + rr() * 0.35})`; c.lineWidth = 1 + rr() * 1.5;
        c.beginPath(); c.arc(rr() * w, rr() * h, 3 + rr() * 12, rr() * 3, rr() * 3 + 1 + rr() * 2); c.stroke();
      }
    }, true, false);
    rippleTex.repeat.set(4, 4);
    const ripGeo = new THREE.CircleGeometry(pool.r, 40); ripGeo.rotateX(-Math.PI / 2);
    const ripple = new THREE.Mesh(ripGeo, new THREE.MeshBasicMaterial({ map: rippleTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xbfe3ea }));
    ripple.position.y = pool.waterY + 0.03; ripple.renderOrder = 4;
    grp.add(ripple);
    extra.water = { group: grp, reflector, fallback, rippleTex, causticTexs, timeUniform };
  }
  // ---- Living world: grandstands, crowds, marshals, photographers, bird flocks, drifting leaves/dust ----
  extra.life = buildTrackLife(td.pts, td.nor, td.heading, td.halfWidth, td.groundHeightAt, env.id);
  scene.add(extra.life.group);
  {
    const birdCenters = [
      td.pts[Math.floor(td.count * 0.06)],
      td.pts[Math.floor(td.count * 0.22)],
      td.pts[Math.floor(td.count * 0.55)],
    ].map(p => ({ x: p.x, y: p.y, z: p.z }));
    extra.birds = new BirdFlocks(birdCenters, env.id === 'city' ? 7 : 10);
    scene.add(extra.birds.group);
  }
  if (env.id === 'mountain' || env.id === 'city') {
    const samplePts = td.pts.filter((_, i) => i % 25 === 0);
    extra.drifters = new AmbientDrifters(env.id === 'mountain' ? 110 : 55, samplePts, env.id === 'mountain' ? 'leaves' : 'dust');
    scene.add(extra.drifters.mesh);
  }
  return extra;
}
function rr2(rnd: () => number, a: number, b: number) { return a + rnd() * (b - a); }

/* ============================== scene assembly ============================== */

export interface SceneContext {
  scene: THREE.Scene; td: TrackData; env: EnvDef; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  sky: LivingSky;
  rain: RainSystem;
  aoDecals: THREE.Object3D[];
  flagMat: THREE.ShaderMaterial | null;
  hazeGroup: THREE.Group | null; hazeTex: THREE.Texture | null;
  water: WaterInfo | null;
  sunShafts: THREE.Group | null;
  life: TrackLife | null;
  birds: BirdFlocks | null;
  drifters: AmbientDrifters | null;
  forestExtras: ForestExtras | null;
  cityExtras: CityExtras | null;
}

export function buildScene(envId: EnvId, waterRes = 1024): SceneContext {
  const env = ENVS[envId];
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(env.fog, env.fogNear, env.fogFar);
  const initPreset = envId === 'city' ? WEATHER_PRESETS.night : envId === 'desert' ? WEATHER_PRESETS.sunset : WEATHER_PRESETS.sunny;
  const sky = createLivingSky(initPreset);
  scene.add(sky.mesh, sky.stars);
  const rain = new RainSystem(1100);
  scene.add(rain.mesh);
  const sun = new THREE.DirectionalLight(env.sunColor, env.sunI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -58; sun.shadow.camera.right = 58; sun.shadow.camera.top = 58; sun.shadow.camera.bottom = -58;
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 320;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.5;
  sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(env.hemiSky, env.hemiGround, env.hemiI);
  scene.add(hemi);
  const td = buildTrackData(env, scene);
  const aoDecals: THREE.Object3D[] = [];
  const extra = buildScenery(env, td, scene, aoDecals, waterRes);
  return {
    scene, td, env, sun, hemi, sky, rain, aoDecals,
    flagMat: extra.flagMat, hazeGroup: extra.hazeGroup, hazeTex: extra.hazeTex,
    water: extra.water, sunShafts: extra.sunShafts,
    life: extra.life, birds: extra.birds, drifters: extra.drifters,
    forestExtras: extra.forestExtras, cityExtras: extra.cityExtras,
  };
}

export function disposeScene(scene: THREE.Scene) {
  const cached = new Set<THREE.Texture>();
  for (const s of Object.values(realTextures)) {
    if (s.color) cached.add(s.color);
    if (s.normal) cached.add(s.normal);
    if (s.roughness) cached.add(s.roughness);
  }
  scene.traverse(o => {
    if ((o as any).isReflector) (o as any).getRenderTarget?.().dispose();
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const disposeMat = (x: any) => {
      if (!x) return;
      for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'clearcoatRoughnessMap']) {
        const tx = x[k];
        if (tx && typeof tx.dispose === 'function' && !cached.has(tx)) tx.dispose();
      }
      x.dispose?.();
    };
    const m = (mesh as any).material;
    if (Array.isArray(m)) m.forEach(disposeMat);
    else disposeMat(m);
  });
}

/* ============================== cars ============================== */

export interface CarVisual {
  group: THREE.Group; body: THREE.Group;
  wheelSteer: THREE.Group[]; wheelSpin: THREE.Group[];
  wheelWorld: THREE.Vector3[]; exhaustLocal: THREE.Vector3; hoodLocal: THREE.Vector3;
  tailMat: THREE.MeshStandardMaterial; paintMat: THREE.MeshPhysicalMaterial;
  headlightMat?: THREE.MeshStandardMaterial;
  signalMat?: THREE.MeshStandardMaterial;
  brakeDiscMat?: THREE.MeshStandardMaterial;
  steeringPivot?: THREE.Group;
  radius: number;
  contactShadow: THREE.Object3D;
  exhaustFlames: THREE.Mesh[]; hoodFlames: THREE.Mesh[];
}

function profileMesh(pts: [number, number][], width: number, mat: THREE.Material, bevel = 0.05): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const depth = Math.max(0.1, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2); // shape +X (front) -> world +Z ; width -> X
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}
function bx(parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = shadow; m.receiveShadow = false;
  parent.add(m); return m;
}
function cyl(parent: THREE.Object3D, mat: THREE.Material, r1: number, r2: number, len: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true;
  parent.add(m); return m;
}

let rimTexCache: THREE.CanvasTexture[] = [];
export const WHEEL_STYLES = [
  { name: '5-Spoke', spokes: 5, width: 26, fill: '#c9cfd6', bg: '#23262b' },
  { name: '7-Spoke Dark', spokes: 7, width: 15, fill: '#3d434c', bg: '#17191d' },
  { name: 'Mesh', spokes: 14, width: 8, fill: '#b9c1ca', bg: '#1c1f24' },
  { name: 'Steel Disc', spokes: 0, width: 0, fill: '#8f979f', bg: '#6b7178' },
];
function rimTexture(dark: boolean, knobby: boolean, style = 0): THREE.CanvasTexture {
  const key = style * 4 + (dark ? 2 : 0) + (knobby ? 1 : 0);
  if (rimTexCache[key]) return rimTexCache[key];
  const st = WHEEL_STYLES[clamp(style, 0, 3)] ?? WHEEL_STYLES[0];
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#101114'; c.fillRect(0, 0, w, h);
    c.fillStyle = st.bg;
    c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 3;
    c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke();
    if (style === 3) {
      // steel disc: full face with 5 oval vents
      c.fillStyle = dark ? '#5a6068' : '#9aa1a9';
      c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill();
      c.fillStyle = '#14161a';
      for (let i = 0; i < 5; i++) {
        c.save(); c.translate(128, 128); c.rotate((i / 5) * Math.PI * 2);
        c.beginPath(); c.ellipse(0, -62, 17, 27, 0, 0, 7); c.fill();
        c.restore();
      }
    } else {
      c.fillStyle = st.fill;
      for (let i = 0; i < st.spokes; i++) {
        c.save(); c.translate(128, 128); c.rotate((i / st.spokes) * Math.PI * 2);
        c.fillRect(-st.width / 2, -112, st.width, 86);
        c.restore();
      }
      if (style === 2) { // mesh cross-hatching between spokes
        c.strokeStyle = 'rgba(20,22,26,0.55)'; c.lineWidth = 3;
        for (let r2 = 34; r2 < 108; r2 += 13) { c.beginPath(); c.arc(128, 128, r2, 0, 7); c.stroke(); }
      }
    }
    // brake disc hint behind the spokes + hub
    c.fillStyle = dark ? '#3a3f47' : '#9aa1ab';
    c.beginPath(); c.arc(128, 128, 30, 0, 7); c.fill();
    c.fillStyle = '#14161a'; c.beginPath(); c.arc(128, 128, 13, 0, 7); c.fill();
  }, false);
  rimTexCache[key] = t;
  return t;
}
function treadTexture(knobby: boolean): THREE.CanvasTexture {
  return canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h);
    c.fillStyle = knobby ? '#232427' : '#1e1f22';
    const n = knobby ? 16 : 28, bw = w / n;
    for (let i = 0; i < n; i++) {
      if (knobby) { c.fillRect(i * bw + 2, 4, bw - 6, 24); c.fillRect(i * bw + 2, 36, bw - 6, 24); }
      else { c.save(); c.translate(i * bw + bw / 2, h / 2); c.rotate(0.5); c.fillRect(-3, -h / 2, 6, h); c.restore(); }
    }
  });
}

function flameShaderMaterial(axis: 'back' | 'up'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uLen: { value: 1.3 } },
    vertexShader: `varying float vF; uniform float uTime; uniform float uLen;
      void main(){
        ${axis === 'back' ? 'float f = clamp(-position.z / uLen, 0.0, 1.0);' : 'float f = clamp(position.y / uLen, 0.0, 1.0);'}
        vF = f;
        vec3 p = position;
        float fl = 1.0 + (0.38 * sin(uTime * 34.0 + f * 22.0 + position.x * 40.0) + 0.2 * sin(uTime * 57.0 + f * 41.0)) * f;
        ${axis === 'back' ? 'p.xy *= mix(1.15, fl, f); p.z -= sin(uTime * 27.0 + f * 18.0) * 0.07 * f;' : 'p.xz *= mix(1.15, fl, f); p.y += sin(uTime * 31.0 + f * 20.0) * 0.05 * f;'}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying float vF; uniform float uTime;
      void main(){
        float f = vF;
        float flick = 0.85 + 0.3 * sin(uTime * 43.0 + f * 30.0) + 0.12 * sin(uTime * 71.0 - f * 24.0);
        vec3 col = mix(vec3(1.0, 0.96, 0.78), vec3(1.0, 0.55, 0.12), smoothstep(0.0, 0.55, f));
        col = mix(col, vec3(0.82, 0.2, 0.03), smoothstep(0.5, 1.0, f));
        float a = clamp(mix(0.95, 0.0, f * f) * flick, 0.0, 1.0);
        if (a < 0.012) discard;
        gl_FragColor = vec4(col * 2.3, a);
      }`,
  });
}
export const flameMatBack = flameShaderMaterial('back');
export const flameMatUp = flameShaderMaterial('up');
flameMatBack.uniforms.uLen.value = 1.3;
flameMatUp.uniforms.uLen.value = 1.0;
function makeFlameCone(len: number, rad: number, dir: 'back' | 'up'): THREE.Mesh {
  // geometry is unit-length (uLen matches), actual length applied via mesh scale
  const GL = dir === 'back' ? 1.3 : 1.0;
  const g = new THREE.ConeGeometry(rad, GL, 14, 4, true);
  if (dir === 'back') { g.translate(0, -GL / 2, 0); g.rotateX(Math.PI / 2); }
  else { g.translate(0, GL / 2, 0); }
  const m = new THREE.Mesh(g, dir === 'back' ? flameMatBack : flameMatUp);
  if (dir === 'back') m.scale.set(1, 1, len / GL); else m.scale.set(1, len / GL, 1);
  m.userData.baseScale = m.scale.clone();
  m.visible = false; m.renderOrder = 12;
  return m;
}

export function buildCar(spec: CarSpec, color: number, simple = false, opts?: { wheelStyle?: number; rimColor?: number }): CarVisual {
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const paintRough = getPaintRoughTexture();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.9, roughness: 0.38, roughnessMap: paintRough, clearcoat: 1, clearcoatRoughness: 0.16, clearcoatRoughnessMap: paintRough, envMapIntensity: 1.25 });
  const paint2 = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(0.82), metalness: 0.9, roughness: 0.44, roughnessMap: paintRough, clearcoat: 0.8, clearcoatRoughness: 0.2, clearcoatRoughnessMap: paintRough, envMapIntensity: 1.1 });
  addDirtShader(paint); addDirtShader(paint2);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x101a22, metalness: 0.9, roughness: 0.07, transparent: true, opacity: 0.62, envMapIntensity: 1.8 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.85, metalness: 0.25 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.07, metalness: 1, envMapIntensity: 1.7 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.45, metalness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xfff3d0, emissiveIntensity: 3.2, roughness: 0.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a1a, emissiveIntensity: 1.4, roughness: 0.35 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0x331a00, emissive: 0xff9a1e, emissiveIntensity: 1.2 });
  const exhaustLocal = new THREE.Vector3(0.45, 0.32, -2.35);
  const hoodLocal = new THREE.Vector3(0, 0.95, 1.2);

  if (spec.id === 'sports') {
    body.add(profileMesh([[2.28, 0.3], [2.3, 0.54], [1.9, 0.68], [1.05, 0.76], [0.2, 0.8], [-1.35, 0.82], [-2.08, 0.8], [-2.28, 0.64], [-2.28, 0.32]], 1.86, paint, 0.07));
    body.add(profileMesh([[0.98, 0.74], [0.38, 1.1], [-0.28, 1.17], [-1.08, 1.1], [-1.5, 0.8]], 1.5, glass, 0.05));
    bx(body, paint, 1.7, 0.07, 0.34, 0, 0.9, -2.18, -0.28); // ducktail lip
    bx(body, black, 1.9, 0.1, 0.55, 0, 0.2, 2.1); // splitter
    bx(body, black, 1.5, 0.3, 0.1, 0, 0.42, 2.3); // grille
    bx(body, black, 1.7, 0.22, 0.12, 0, 0.28, -2.28); // diffuser
    for (const s of [-1, 1]) {
      bx(body, headMat, 0.42, 0.11, 0.08, s * 0.62, 0.62, 2.29, 0.25);
      bx(body, amberMat, 0.2, 0.09, 0.08, s * 0.88, 0.6, 2.24, 0.25);
      bx(body, black, 0.07, 0.16, 1.9, s * 0.95, 0.3, -0.1); // side skirt
      if (!simple) {
        bx(body, paint, 0.05, 0.05, 0.24, s * 0.86, 0.96, 0.5, 0, s * 0.3); // mirror stalks+heads approx
        bx(body, black, 0.14, 0.1, 0.06, s * 0.92, 1.0, 0.44);
      }
      cyl(body, darkMetal, 0.07, 0.08, 0.3, s * 0.5, 0.34, -2.32, Math.PI / 2);
    }
    bx(body, tailMat, 1.55, 0.11, 0.07, 0, 0.7, -2.29);
  } else if (spec.id === 'muscle') {
    body.add(profileMesh([[2.48, 0.36], [2.5, 0.74], [2.12, 0.9], [0.95, 1.02], [0.3, 1.0], [-1.85, 1.04], [-2.48, 0.97], [-2.48, 0.38]], 1.98, paint, 0.06));
    body.add(profileMesh([[0.78, 0.98], [0.48, 1.44], [-0.78, 1.5], [-1.28, 1.44], [-1.58, 1.0]], 1.72, paint, 0.05));
    body.add(profileMesh([[0.64, 1.2], [0.44, 1.42], [-0.74, 1.46], [-1.14, 1.4], [-1.34, 1.2]], 1.76, glass, 0.02));
    bx(body, black, 0.62, 0.2, 0.9, 0, 1.1, 1.5); // blower scoop
    bx(body, black, 1.7, 0.34, 0.12, 0, 0.58, 2.5); // grille
    bx(body, chrome, 1.86, 0.12, 0.1, 0, 0.82, 2.48);
    bx(body, paint, 1.85, 0.16, 0.4, 0, 1.06, -2.4, -0.35); // ducktail
    bx(body, black, 1.85, 0.18, 0.15, 0, 0.3, -2.46);
    for (const s of [-1, 1]) {
      for (const dy of [0, 0.22]) cyl(body, headMat, 0.11, 0.11, 0.1, s * (0.62), 0.78 + dy - 0.11, 2.52, Math.PI / 2);
      bx(body, tailMat, 0.55, 0.14, 0.08, s * 0.6, 0.86, -2.5);
      bx(body, chrome, 0.04, 0.13, 3.8, s * 1.01, 0.82, -0.2, 0, 0, 0, false); // side stripe trim
      cyl(body, chrome, 0.075, 0.085, 0.32, s * 0.72, 0.3, -2.52, Math.PI / 2);
      if (!simple) { bx(body, paint, 0.2, 0.13, 0.07, s * 0.98, 1.3, 0.55); bx(body, black, 0.05, 0.09, 0.22, s * 0.9, 1.24, 0.55); }
    }
    exhaustLocal.set(0.72, 0.3, -2.6);
  } else if (spec.id === 'truck') {
    body.add(profileMesh([[2.62, 0.58], [2.64, 1.06], [1.95, 1.24], [1.0, 1.3], [-2.6, 1.3], [-2.6, 0.58]], 2.04, paint, 0.05));
    body.add(profileMesh([[1.08, 1.26], [0.96, 1.96], [0.34, 2.04], [-0.78, 2.04], [-0.92, 1.26]], 1.94, paint, 0.05));
    body.add(profileMesh([[0.9, 1.6], [0.92, 1.94], [0.3, 1.99], [-0.68, 1.99], [-0.8, 1.6]], 1.98, glass, 0.02));
    // bed walls + tailgate
    for (const s of [-1, 1]) bx(body, paint2, 0.09, 0.52, 1.62, s * 0.98, 1.56, -1.78);
    bx(body, paint2, 2.0, 0.52, 0.09, 0, 1.56, -2.58);
    bx(body, black, 1.9, 0.1, 1.5, 0, 1.34, -1.8);
    // bull bar
    for (const s of [-1, 1]) cyl(body, black, 0.06, 0.06, 0.9, s * 0.7, 0.85, 2.78, 0, 0, 0);
    for (const dy of [0.55, 0.85, 1.15]) cyl(body, black, 0.055, 0.055, 1.55, 0, dy, 2.8, 0, 0, Math.PI / 2);
    // roof light bar
    bx(body, black, 1.5, 0.14, 0.18, 0, 2.08, 0.95);
    for (let i = -2; i <= 2; i++) cyl(body, headMat, 0.09, 0.09, 0.1, i * 0.3, 2.08, 1.05, Math.PI / 2);
    for (const s of [-1, 1]) {
      cyl(body, headMat, 0.14, 0.14, 0.12, s * 0.72, 0.95, 2.63, Math.PI / 2);
      bx(body, tailMat, 0.16, 0.42, 0.08, s * 0.88, 1.05, -2.62);
      bx(body, black, 0.34, 0.18, 1.2, s * 1.02, 0.85, 1.72); // fender flare front
      bx(body, black, 0.34, 0.18, 1.25, s * 1.02, 0.85, -1.72);
      cyl(body, black, 0.09, 0.09, 0.7, s * 1.02, 1.7, 0.85); // snorkel
      cyl(body, darkMetal, 0.07, 0.08, 0.35, s * 0.7, 0.42, -2.62, Math.PI / 2);
      if (!simple) { bx(body, paint, 0.22, 0.14, 0.08, s * 1.06, 1.62, 0.8); bx(body, black, 0.05, 0.1, 0.2, s * 0.98, 1.56, 0.8); }
    }
    bx(body, black, 1.9, 0.22, 0.12, 0, 0.62, 2.64);
    // bed roll bar
    cyl(body, black, 0.05, 0.05, 1.8, 0, 1.95, -2.2, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) cyl(body, black, 0.05, 0.05, 0.75, s * 0.85, 1.6, -2.2);
    exhaustLocal.set(0.7, 0.42, -2.72); hoodLocal.set(0, 1.35, 1.6);
  } else {
    // formula
    body.add(profileMesh([[1.55, 0.34], [1.38, 0.62], [0.5, 0.76], [-1.2, 0.84], [-2.2, 0.72], [-2.32, 0.4]], 0.98, paint, 0.05));
    body.add(profileMesh([[2.58, 0.4], [2.52, 0.54], [1.35, 0.62], [1.45, 0.4]], 0.36, paint, 0.04)); // nose
    bx(body, black, 1.55, 0.09, 4.3, 0, 0.17, -0.1); // floor
    for (const s of [-1, 1]) {
      bx(body, paint2, 0.58, 0.48, 1.7, s * 0.72, 0.48, -0.75); // sidepods
      bx(body, black, 0.5, 0.2, 0.7, s * 0.72, 0.3, -1.35);
      // suspension arms
      cyl(body, black, 0.035, 0.035, 0.75, s * 0.62, 0.42, 1.45, 0, 0, Math.PI / 2 - 0.35);
      cyl(body, black, 0.035, 0.035, 0.75, s * 0.62, 0.5, 1.8, 0, 0, Math.PI / 2 + 0.3);
      cyl(body, black, 0.04, 0.04, 0.8, s * 0.6, 0.5, -1.35, 0, 0, Math.PI / 2);
      cyl(body, black, 0.04, 0.04, 0.8, s * 0.6, 0.62, -1.75, 0, 0, Math.PI / 2);
    }
    bx(body, black, 0.82, 0.2, 1.25, 0, 0.85, -0.2); // cockpit opening
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.25, metalness: 0.4 }));
    helmet.position.set(0, 1.0, -0.42); helmet.castShadow = true; body.add(helmet);
    bx(body, black, 0.34, 0.1, 0.1, 0, 1.03, -0.22, 0.3); // visor
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 22), black);
    halo.rotation.x = Math.PI / 2; halo.scale.set(1, 1.45, 1); halo.position.set(0, 1.14, -0.35); body.add(halo);
    cyl(body, black, 0.04, 0.04, 0.5, 0, 1.0, 0.18, 0.7);
    bx(body, paint, 0.4, 0.36, 0.9, 0, 1.12, -1.05); // airbox
    bx(body, paint, 0.06, 0.6, 1.5, 0, 1.08, -1.55, 0.12); // fin
    // front wing
    bx(body, black, 2.05, 0.06, 0.5, 0, 0.16, 2.5, -0.12);
    bx(body, paint, 2.0, 0.05, 0.28, 0, 0.26, 2.42, -0.42);
    for (const s of [-1, 1]) bx(body, paint, 0.06, 0.3, 0.55, s * 1.0, 0.28, 2.48);
    // rear wing
    for (const s of [-1, 1]) bx(body, paint, 0.07, 0.55, 0.48, s * 0.58, 1.22, -2.3);
    bx(body, black, 1.2, 0.07, 0.42, 0, 1.42, -2.42, -0.3);
    bx(body, paint, 1.2, 0.06, 0.3, 0, 1.28, -2.28, -0.12);
    cyl(body, black, 0.05, 0.05, 0.7, 0, 0.95, -2.1, 0.5);
    bx(body, tailMat, 0.2, 0.08, 0.06, 0, 0.72, -2.36); // rain light
    cyl(body, darkMetal, 0.06, 0.07, 0.3, 0, 0.55, -2.3, Math.PI / 2);
    for (const s of [-1, 1]) bx(body, headMat, 0.16, 0.08, 0.06, s * 0.3, 0.5, 2.55, 0.2);
    exhaustLocal.set(0, 0.55, -2.45); hoodLocal.set(0, 0.9, 0.9);
  }

  // ---- interior + driver (visible through tinted glass), panel gaps/handles ----
  if (spec.id !== 'formula') {
    const intDark = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.92 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x32363e, roughness: 0.95 });
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.9 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xe8eaed, roughness: 0.25, metalness: 0.3 });
    const addDriver = (x: number, torsoY: number, torsoZ: number, headY: number, headZ: number, squash = 1) => {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 4, 10), suitMat);
      torso.position.set(x, torsoY, torsoZ); torso.rotation.x = 0.22; torso.scale.set(1, squash, 1); body.add(torso);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), helmetMat);
      helm.position.set(x, headY, headZ); body.add(helm);
      bx(body, black, 0.2, 0.07, 0.06, x, headY + 0.01, headZ + 0.12, 0.15, 0, 0, false);
    };
    if (spec.id === 'sports') {
      addDriver(0.4, 0.88, -0.28, 1.02, -0.24, 0.62);
      const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 20), intDark);
      sw.position.set(0.4, 0.96, 0.28); sw.rotation.x = 1.05; body.add(sw);
    } else if (spec.id === 'muscle') {
      addDriver(0.42, 1.1, -0.3, 1.34, -0.26, 0.8);
      const sw = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 20), intDark);
      sw.position.set(0.42, 1.22, 0.3); sw.rotation.x = 1.15; body.add(sw);
    } else {
      bx(body, intDark, 1.6, 0.25, 0.45, 0, 1.56, 0.92);
      for (const sx of [-0.48, 0.48]) {
        bx(body, seatMat, 0.58, 0.16, 0.55, sx, 1.4, 0.08);
        bx(body, seatMat, 0.58, 0.68, 0.14, sx, 1.68, -0.2, -0.16);
      }
      addDriver(0.48, 1.6, 0.0, 1.88, 0.06);
      const sw = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 20), intDark);
      sw.position.set(0.48, 1.66, 0.68); sw.rotation.x = 1.2; body.add(sw);
    }
    // door handles, shut lines and side indicators sitting on the body side surface
    const sideCfg = spec.id === 'sports' ? { x: 0.94, hy: 0.72, hz: 0.05, gz: -0.55, iy: 0.68 }
      : spec.id === 'muscle' ? { x: 1.0, hy: 0.88, hz: -0.15, gz: -0.95, iy: 0.84 }
      : { x: 1.03, hy: 1.45, hz: 0.5, gz: -0.7, iy: 1.18 };
    for (const s of [-1, 1]) {
      bx(body, black, 0.03, 0.05, 0.24, s * sideCfg.x, sideCfg.hy, sideCfg.hz, 0, 0, 0, false);
      bx(body, black, 0.015, 0.46, 0.03, s * sideCfg.x, sideCfg.hy - 0.06, sideCfg.gz, 0, 0, 0, false);
      bx(body, amberMat, 0.03, 0.06, 0.16, s * sideCfg.x, sideCfg.iy, spec.frontZ - 0.6, 0, 0, 0, false);
    }
  }

  // ---- contact shadow, underbody darkness, flame cones ----
  const carLen = (spec.frontZ - spec.rearZ) + 1.9;
  const carWid = spec.trackX * 2 + Math.max(spec.wheelFw, spec.wheelRw);
  const contactGeo = new THREE.PlaneGeometry(1, 1); contactGeo.rotateX(-Math.PI / 2);
  const contactMat = new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, opacity: 0.42, depthWrite: false });
  const contactShadow = new THREE.Group();
  for (const [wx, wz, ww, wr] of [
    [spec.trackX, spec.frontZ, spec.wheelFw, spec.wheelFr], [-spec.trackX, spec.frontZ, spec.wheelFw, spec.wheelFr],
    [spec.trackX, spec.rearZ, spec.wheelRw, spec.wheelRr], [-spec.trackX, spec.rearZ, spec.wheelRw, spec.wheelRr],
  ] as const) {
    const patch = new THREE.Mesh(contactGeo, contactMat);
    patch.scale.set(ww * 1.8, 1, wr * 2.4);
    patch.position.set(wx, 0.025, wz);
    patch.renderOrder = 2;
    contactShadow.add(patch);
  }
  group.add(contactShadow);
  const underbody = new THREE.Mesh(new THREE.BoxGeometry(spec.trackX * 2 * 0.82, 0.26, carLen * 0.82), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  underbody.position.y = 0.2; group.add(underbody);
  const exhaustFlames: THREE.Mesh[] = [];
  {
    const flameLen = spec.id === 'formula' ? 0.85 : 1.35;
    const flameRad = spec.id === 'formula' ? 0.13 : 0.18;
    const mag = Math.abs(exhaustLocal.x);
    const offs = mag < 0.05 ? [0] : [-mag, mag];
    for (const ox of offs) {
      const cone = makeFlameCone(flameLen, flameRad, 'back');
      cone.position.set(ox, exhaustLocal.y, exhaustLocal.z - 0.06);
      group.add(cone); exhaustFlames.push(cone);
    }
  }
  const hoodFlames: THREE.Mesh[] = [];
  for (const ox of [-0.22, 0.22]) {
    const cone = makeFlameCone(0.75, 0.16, 'up');
    cone.position.set(hoodLocal.x + ox, hoodLocal.y - 0.04, hoodLocal.z);
    group.add(cone); hoodFlames.push(cone);
  }

  // ---- wheels ----
  const knobby = spec.id === 'truck';
  const tireTexF = treadTexture(knobby); const tireTexR = treadTexture(knobby);
  const rimKey = spec.id === 'formula' || spec.id === 'truck';
  const wheelSteer: THREE.Group[] = []; const wheelSpin: THREE.Group[] = [];
  const wheelWorld: THREE.Vector3[] = [];
  const makeWheel = (r: number, w: number, tex: THREE.Texture, x: number, z: number, front: boolean) => {
    const steerG = new THREE.Group(); steerG.position.set(x, r, z); steerG.userData.baseY = r; group.add(steerG);
    const spinG = new THREE.Group(); steerG.add(spinG);
    const tireMat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.6, color: 0xffffff, roughness: 1, metalness: 0 });
    const capMat = new THREE.MeshStandardMaterial({ map: rimTexture(rimKey, knobby, opts?.wheelStyle ?? 0), color: opts?.rimColor ?? 0xffffff, roughness: 0.32, metalness: 0.85, envMapIntensity: 1.3 });
    const capMat2 = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.7, metalness: 0.4 });
    const geo = new THREE.CylinderGeometry(r, r, w, 26, 1);
    geo.rotateZ(Math.PI / 2);
    // after rotateZ(PI/2): top cap faces -X, bottom cap faces +X. Put the rim texture on the outward cap.
    const tire = new THREE.Mesh(geo, x >= 0 ? [tireMat, capMat2, capMat] : [tireMat, capMat, capMat2]);
    tire.castShadow = true; spinG.add(tire);
    if (spec.id !== 'formula') {
      const archGeo = new THREE.TorusGeometry(r * 1.16, Math.max(0.04, r * 0.13), 8, 18, Math.PI);
      archGeo.rotateY(Math.PI / 2);
      const arch = new THREE.Mesh(archGeo, black);
      arch.position.set(x + Math.sign(x) * (w / 2 + 0.03), r * 0.98, z);
      group.add(arch);
    }
    if (front) wheelSteer.push(steerG);
    wheelSpin.push(spinG);
    wheelWorld.push(new THREE.Vector3(x, 0.12, z));
  };
  makeWheel(spec.wheelFr, spec.wheelFw, tireTexF, spec.trackX, spec.frontZ, true);
  makeWheel(spec.wheelFr, spec.wheelFw, tireTexF, -spec.trackX, spec.frontZ, true);
  makeWheel(spec.wheelRr, spec.wheelRw, tireTexR, spec.trackX, spec.rearZ, false);
  makeWheel(spec.wheelRr, spec.wheelRw, tireTexR, -spec.trackX, spec.rearZ, false);

  return { group, body, wheelSteer, wheelSpin, wheelWorld, exhaustLocal, hoodLocal, tailMat, paintMat: paint, radius: 1.15, contactShadow, exhaustFlames, hoodFlames };
}

/** Loaded real GLB car templates keyed by CarId (keeping CarId keys so old saves stay valid). */
export const realCarTemplates: Partial<Record<CarId, THREE.Object3D>> = {};
export const CAR_GLB_PATHS: Record<CarId, string> = {
  sports: '/assets/models/cars/bmw_m4_comp.glb',
  muscle: '/assets/models/cars/bmw_m3_e36.glb',
  truck: '/assets/models/cars/bmw_i4_m50.glb',
  formula: '/assets/models/cars/bmw_m4_gt3.glb',
};
export const realCarTemplate: { scene: THREE.Object3D | null } = { scene: null };

/**
 * Normalizes any Sketchfab Y-up GLB car into Apex GP car space (front +Z, up +Y, ground at y=0, length ~4.6 m).
 * Enhances clearcoat paint, glass, headlights/taillights, and binds separable 3DWheel pivots when present.
 */
export function buildGlbCar(carId: CarId, color: number, wheelStyle = 0, rimColor = 0xffffff): CarVisual | null {
  const tpl = realCarTemplates[carId];
  if (!tpl) return null;
  const clone = tpl.clone(true);
  const bbox = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3(); bbox.getSize(size);
  const center = new THREE.Vector3(); bbox.getCenter(center);

  // Detect longest horizontal axis (car length) so car always faces +Z
  const horizX = size.x > size.z;
  const maxLen = Math.max(size.x, size.z, 0.001);
  const S = 4.6 / maxLen;

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const norm = new THREE.Group();
  norm.scale.setScalar(S);
  if (horizX) norm.rotation.y = Math.PI / 2;
  // Center horizontally and pin exact tyre bottom to y = 0 (no floating, no sinking!)
  clone.position.set(-center.x, -bbox.min.y, -center.z);
  norm.add(clone);
  body.add(norm);

  let paintMat: THREE.MeshPhysicalMaterial | null = null;
  let tailMat: THREE.MeshStandardMaterial | null = null;
  let headlightMat: THREE.MeshStandardMaterial | null = null;
  let signalMat: THREE.MeshStandardMaterial | null = null;
  let brakeDiscMat: THREE.MeshStandardMaterial | null = null;

  clone.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const mapped = mats.map(mt => {
      const n = ((mt as THREE.MeshStandardMaterial).name || '').toLowerCase();
      if (/paint|car_body|body1|main_body/.test(n) && !/black|plastic|carbon|grill|glass|light|interior|wheel|arch/.test(n)) {
        if (!paintMat) {
          const base = mt as THREE.MeshStandardMaterial;
          paintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(color),
            map: base.map ?? null,
            normalMap: base.normalMap ?? null,
            roughnessMap: getPaintRoughTexture(),
            metalness: 0.62,
            roughness: 0.22,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            envMapIntensity: 1.45,
          });
        }
        return paintMat;
      }
      if (/glass|window/.test(n) && !/black_opaque/.test(n)) {
        const gm = (mt as THREE.MeshStandardMaterial).clone();
        gm.roughness = 0.04;
        gm.envMapIntensity = 1.5;
        return gm;
      }
      if (/brake.*light|taillight|break_light/.test(n)) {
        if (!tailMat) {
          tailMat = (mt as THREE.MeshStandardMaterial).clone();
          tailMat.emissive = new THREE.Color(0xff1818);
          tailMat.emissiveIntensity = 1.2;
        }
        return tailMat;
      }
      if (/headlight|light_emiss|lights1/.test(n)) {
        if (!headlightMat) {
          headlightMat = (mt as THREE.MeshStandardMaterial).clone();
          headlightMat.emissive = new THREE.Color(0xeef5ff);
          headlightMat.emissiveIntensity = 0.5;
        }
        return headlightMat;
      }
      if (/rotor|disk|disc/.test(n)) {
        if (!brakeDiscMat) {
          brakeDiscMat = (mt as THREE.MeshStandardMaterial).clone();
          brakeDiscMat.emissive = new THREE.Color(0xff420a);
          brakeDiscMat.emissiveIntensity = 0.0;
          brakeDiscMat.metalness = 0.9;
          brakeDiscMat.roughness = 0.28;
        }
        return brakeDiscMat;
      }
      if (/rim/.test(n) && rimColor !== 0xffffff) {
        const rc = (mt as THREE.MeshStandardMaterial).clone();
        rc.color = new THREE.Color(rimColor);
        rc.metalness = 0.88;
        rc.roughness = wheelStyle === 1 ? 0.5 : 0.22;
        return rc;
      }
      return mt;
    });
    m.material = Array.isArray(m.material) ? mapped : mapped[0];
  });

  if (!paintMat) {
    paintMat = new THREE.MeshPhysicalMaterial({ color, metalness: 0.65, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 });
  }
  if (!tailMat) {
    tailMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1818, emissiveIntensity: 1.2 });
  }

  // Merge static non-wheel meshes by material (e.g. M4 Comp: 164 meshes -> ~14 draw calls!)
  {
    clone.updateMatrixWorld(true);
    const isWheelMesh = (o: THREE.Object3D): boolean => {
      let c: THREE.Object3D | null = o;
      while (c) {
        if (/^3DWheel.*(Front|Rear).*[LR]$/i.test(c.name)) return true;
        c = c.parent;
      }
      return false;
    };
    const groups = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; srcs: THREE.Mesh[] }>();
    clone.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material) || isWheelMesh(m)) return;
      const mat = m.material as THREE.Material;
      const gsrc = (m.geometry as THREE.BufferGeometry).clone();
      gsrc.applyMatrix4(m.matrixWorld);
      gsrc.deleteAttribute('tangent');
      const attrKey = Object.keys(gsrc.attributes).sort().join(',');
      const key = `${mat.uuid}|${attrKey}`;
      if (!groups.has(key)) groups.set(key, { mat, geos: [], srcs: [] });
      const grp = groups.get(key)!;
      grp.geos.push(gsrc); grp.srcs.push(m);
    });
    const mergedRoot = new THREE.Group();
    norm.add(mergedRoot);
    for (const { mat, geos, srcs } of groups.values()) {
      if (geos.length < 2) { geos.forEach(g => g.dispose()); continue; }
      const merged = mergeGeometries(geos, false);
      geos.forEach(g => g.dispose());
      if (!merged) continue;
      const mm = new THREE.Mesh(merged, mat);
      mm.castShadow = true; mm.receiveShadow = true;
      mergedRoot.add(mm);
      for (const s2 of srcs) s2.removeFromParent();
    }
  }

  // Bind separable wheel pivots when present (e.g. M4 Competition & M4 GT3 EVO)
  group.updateMatrixWorld(true);
  const wheelSteer: THREE.Group[] = [];
  const wheelSpin: THREE.Group[] = [];
  const wheelWorld: THREE.Vector3[] = [];
  const wDefs = [
    { re: /3DWheel.*Front.*L$/i, front: true },
    { re: /3DWheel.*Front.*R$/i, front: true },
    { re: /3DWheel.*Rear.*L$/i, front: false },
    { re: /3DWheel.*Rear.*R$/i, front: false },
  ];
  for (const wd of wDefs) {
    let found: THREE.Object3D | null = null;
    clone.traverse(o => { if (!found && wd.re.test(o.name)) found = o; });
    if (!found) continue;
    const wb = new THREE.Box3().setFromObject(found);
    const wc = new THREE.Vector3(); wb.getCenter(wc);
    const local = group.worldToLocal(wc.clone());
    const knuckle = new THREE.Group();
    knuckle.rotation.order = 'YXZ';
    knuckle.position.copy(local);
    knuckle.userData.baseY = local.y;
    knuckle.userData.heroWheel = true;
    knuckle.userData.isFrontSteer = wd.front;
    group.add(knuckle);
    group.updateMatrixWorld(true);
    const spin = new THREE.Group();
    knuckle.add(spin);
    group.updateMatrixWorld(true);
    spin.attach(found);
    wheelSpin.push(spin);
    wheelSteer.push(knuckle);
    wheelWorld.push(new THREE.Vector3(local.x, 0.14, local.z));
  }
  // Safe default wheel emitter coords when model doesn't expose 4 separable wheel groups
  if (wheelWorld.length !== 4) {
    wheelWorld.length = 0;
    wheelWorld.push(
      new THREE.Vector3(-0.92, 0.14, 1.4), new THREE.Vector3(0.92, 0.14, 1.4),
      new THREE.Vector3(-0.92, 0.14, -1.4), new THREE.Vector3(0.92, 0.14, -1.4),
    );
  }

  // Ground contact shadow beneath the whole car
  const contactGeo = new THREE.PlaneGeometry(2.6, 5.1);
  contactGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(
    contactGeo,
    new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, opacity: 0.62, depthWrite: false }),
  );
  contactShadow.position.y = 0.025;
  contactShadow.renderOrder = 2;
  group.add(contactShadow);

  const exhaustFlames: THREE.Mesh[] = [];
  const exCone = makeFlameCone(1.35, 0.18, 'back');
  exCone.position.set(0, 0.32, -2.28);
  group.add(exCone); exhaustFlames.push(exCone);
  const hoodFlames: THREE.Mesh[] = [];
  for (const ox of [-0.22, 0.22]) {
    const hc = makeFlameCone(0.75, 0.16, 'up');
    hc.position.set(ox, 0.92, 1.15);
    group.add(hc); hoodFlames.push(hc);
  }

  return {
    group, body, wheelSteer, wheelSpin, wheelWorld,
    exhaustLocal: new THREE.Vector3(0, 0.32, -2.28),
    hoodLocal: new THREE.Vector3(0, 0.9, 1.15),
    tailMat, paintMat,
    headlightMat: headlightMat ?? undefined,
    signalMat: signalMat ?? undefined,
    brakeDiscMat: brakeDiscMat ?? undefined,
    radius: 1.18, contactShadow, exhaustFlames, hoodFlames,
  };
}

/**
 * Builds the real glTF hero car (CarConcept) as a CarVisual.
 * Model is authored Z-up with front at -Y and length along Y; normalized here to
 * car space (front +Z, up +Y, ground at y=0, length 4.55 m). Wheel groups get
 * spin/steer pivots from their bounding-box centres. Returns null if not loaded.
 */
export function buildHeroCar(color: number, wheelStyle = 0, rimColor = 0xffffff): CarVisual | null {
  const tpl = realCarTemplate.scene;
  if (!tpl) return null;
  const clone = tpl.clone(true);
  const bbox = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3(); bbox.getSize(size);
  const center = new THREE.Vector3(); bbox.getCenter(center);
  const S = 4.55 / Math.max(size.y, 0.001);
  const group = new THREE.Group(); group.scale.setScalar(S);
  const body = new THREE.Group(); group.add(body);
  const offset = new THREE.Group(); offset.position.set(-center.x, -bbox.min.z, center.y); body.add(offset);
  const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; offset.add(inner); inner.add(clone);
  let paintMat: THREE.MeshPhysicalMaterial | null = null;
  let tailMat: THREE.MeshStandardMaterial | null = null;
  let headlightMat: THREE.MeshStandardMaterial | null = null;
  let signalMat: THREE.MeshStandardMaterial | null = null;
  let brakeDiscMat: THREE.MeshStandardMaterial | null = null;
  clone.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const mapped = mats.map(mt => {
      const n = (mt as THREE.MeshStandardMaterial).name || '';
      if (n.startsWith('Paint')) {
        if (!paintMat) {
          paintMat = (mt as THREE.MeshPhysicalMaterial).clone();
          paintMat.color = new THREE.Color(color);
          paintMat.metalness = 0.68;
          paintMat.roughness = 0.20;
          paintMat.clearcoat = 1.0;
          paintMat.clearcoatRoughness = 0.05;
          paintMat.roughnessMap = getPaintRoughTexture(); // subtle metallic flake micro-sparkle
          paintMat.envMapIntensity = 1.5;
        }
        return paintMat;
      }
      if (n === 'Glass' || n === 'Mirror') {
        const gm = (mt as THREE.MeshPhysicalMaterial).clone();
        gm.roughness = 0.04;
        gm.envMapIntensity = 1.5;
        return gm;
      }
      if (n === 'Brakelight') {
        if (!tailMat) {
          tailMat = (mt as THREE.MeshStandardMaterial).clone();
          tailMat.emissive = new THREE.Color(0xff1818);
          tailMat.emissiveIntensity = 1.0;
        }
        return tailMat;
      }
      if (n === 'Headlight') {
        if (!headlightMat) {
          headlightMat = (mt as THREE.MeshStandardMaterial).clone();
          headlightMat.emissive = new THREE.Color(0xeef5ff);
          headlightMat.emissiveIntensity = 0.4;
        }
        return headlightMat;
      }
      if (n === 'Signallight') {
        if (!signalMat) {
          signalMat = (mt as THREE.MeshStandardMaterial).clone();
          signalMat.emissive = new THREE.Color(0xff9a1a);
          signalMat.emissiveIntensity = 0.0;
        }
        return signalMat;
      }
      if (n === 'Disc') {
        if (!brakeDiscMat) {
          brakeDiscMat = (mt as THREE.MeshStandardMaterial).clone();
          brakeDiscMat.emissive = new THREE.Color(0xff420a);
          brakeDiscMat.emissiveIntensity = 0.0;
          brakeDiscMat.metalness = 0.9;
          brakeDiscMat.roughness = 0.28;
        }
        return brakeDiscMat;
      }
      if (n.startsWith('Tireside') || n.startsWith('Tiretread')) {
        const tm = (mt as THREE.MeshStandardMaterial).clone();
        tm.roughness = 0.88;
        tm.metalness = 0.02;
        return tm;
      }
      if (n.startsWith('Rim')) {
        const rc = (mt as THREE.MeshStandardMaterial).clone();
        rc.color = new THREE.Color(rimColor);
        rc.metalness = 0.88;
        rc.roughness = wheelStyle === 1 ? 0.5 : 0.22;
        rc.envMapIntensity = 1.4;
        return rc;
      }
      return mt;
    });
    m.material = Array.isArray(m.material) ? mapped : mapped[0];
  });
  if (!paintMat) return null;
  if (!tailMat) tailMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a1a, emissiveIntensity: 1.2 });
  // merge static bodywork by material (97 source meshes -> ~10) so 8+ clones stay fast;
  // wheel groups and the steering assembly are excluded and kept separate.
  {
    clone.updateMatrixWorld(true);
    const wheelRoots = new Set<string>(['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']);
    const inExcluded = (o: THREE.Object3D): boolean => {
      let c: THREE.Object3D | null = o;
      while (c) {
        if (wheelRoots.has(c.name) || c.name.startsWith('InteriorSteering')) return true;
        c = c.parent;
      }
      return false;
    };
    const groups = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; srcs: THREE.Mesh[] }>();
    const toRemove: THREE.Mesh[] = [];
    clone.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material) || inExcluded(m)) return;
      const mat = m.material as THREE.Material;
      const gsrc = (m.geometry as THREE.BufferGeometry).clone();
      gsrc.applyMatrix4(m.matrixWorld);
      gsrc.deleteAttribute('tangent');
      const attrKey = Object.keys(gsrc.attributes).sort().join(',');
      const key = `${mat.uuid}|${attrKey}`;
      if (!groups.has(key)) groups.set(key, { mat, geos: [], srcs: [] });
      const grp = groups.get(key)!;
      grp.geos.push(gsrc); grp.srcs.push(m);
      toRemove.push(m);
    });
    const mergedGroup = new THREE.Group();
    inner.add(mergedGroup);
    for (const { mat, geos, srcs } of groups.values()) {
      if (geos.length < 2) continue;
      const merged = mergeGeometries(geos);
      if (!merged) continue;
      const mm = new THREE.Mesh(merged, mat);
      mm.castShadow = true;
      mergedGroup.add(mm);
      for (const s2 of srcs) s2.removeFromParent();
    }
    void toRemove;
  }
  group.updateMatrixWorld(true);
  // Real steering wheel assembly pivot (rotates smoothly with player steering input!)
  let steeringPivot: THREE.Group | undefined;
  {
    const steerParts: THREE.Object3D[] = [];
    clone.traverse(o => {
      if (/^InteriorSteering(Wheel|Emblem|Handle)/.test(o.name)) steerParts.push(o);
    });
    if (steerParts.length) {
      const sb = new THREE.Box3();
      for (const sp of steerParts) sb.expandByObject(sp);
      const sc = new THREE.Vector3(); sb.getCenter(sc);
      const sLocal = body.worldToLocal(sc.clone());
      steeringPivot = new THREE.Group();
      steeringPivot.position.copy(sLocal);
      body.add(steeringPivot);
      body.updateMatrixWorld(true);
      for (const sp of steerParts) steeringPivot.attach(sp);
    }
  }
  const wheelDefs = [
    { name: 'WheelFrontL', front: true, pad: 'WheelFrontLBrakePad' },
    { name: 'WheelFrontR', front: true, pad: 'WheelFrontRBrakePad' },
    { name: 'WheelRearL', front: false, pad: 'WheelRearLBrakePad' },
    { name: 'WheelRearR', front: false, pad: 'WheelRearRBrakePad' },
  ];
  const wheelSteer: THREE.Group[] = []; const wheelSpin: THREE.Group[] = []; const wheelWorld: THREE.Vector3[] = [];
  for (const wn of wheelDefs) {
    const node = clone.getObjectByName(wn.name);
    if (!node) continue;
    const wb = new THREE.Box3().setFromObject(node);
    const wc = new THREE.Vector3(); wb.getCenter(wc);
    const local = group.worldToLocal(wc.clone());
    // Knuckle pivot handles steering + suspension travel (keeps brake caliper STATIONARY!)
    const knuckle = new THREE.Group();
    knuckle.rotation.order = 'YXZ';
    knuckle.position.copy(local);
    knuckle.userData.baseY = local.y;
    knuckle.userData.heroWheel = true;
    knuckle.userData.isFrontSteer = wn.front;
    group.add(knuckle);
    group.updateMatrixWorld(true);
    // Spin pivot handles wheel/rim/brake-disc rotation only
    const spin = new THREE.Group();
    knuckle.add(spin);
    group.updateMatrixWorld(true);
    // Attach stationary brake caliper to knuckle BEFORE attaching wheel assembly to spin
    const caliper = clone.getObjectByName(wn.pad);
    if (caliper) knuckle.attach(caliper);
    spin.attach(node);
    wheelSpin.push(spin);
    wheelSteer.push(knuckle);
    wheelWorld.push(new THREE.Vector3(local.x * S, 0.12, local.z * S));
  }
  if (wheelSpin.length !== 4) return null;
  const contactGeo = new THREE.PlaneGeometry(1, 1); contactGeo.rotateX(-Math.PI / 2);
  const contactMat = new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, opacity: 0.45, depthWrite: false });
  const contactShadow = new THREE.Group();
  for (const pv of wheelSteer) {
    const patch = new THREE.Mesh(contactGeo, contactMat);
    patch.scale.set(0.46 / S, 1, 0.84 / S);
    patch.position.set(pv.position.x, 0.025 / S, pv.position.z);
    patch.renderOrder = 2;
    contactShadow.add(patch);
  }
  group.add(contactShadow);
  const exhaustFlames: THREE.Mesh[] = [];
  const exCone = makeFlameCone(1.35, 0.18, 'back');
  exCone.position.set(0, 0.32 / S, -2.25 / S);
  group.add(exCone); exhaustFlames.push(exCone);
  const hoodFlames: THREE.Mesh[] = [];
  for (const ox of [-0.22, 0.22]) {
    const hc = makeFlameCone(0.75, 0.16, 'up');
    hc.position.set(ox / S, 0.92 / S, 1.15 / S);
    group.add(hc); hoodFlames.push(hc);
  }
  return {
    group, body, wheelSteer, wheelSpin, wheelWorld,
    exhaustLocal: new THREE.Vector3(0, 0.32, -2.25), hoodLocal: new THREE.Vector3(0, 0.9, 1.15),
    tailMat: tailMat!, paintMat: paintMat!,
    headlightMat: headlightMat ?? undefined,
    signalMat: signalMat ?? undefined,
    brakeDiscMat: brakeDiscMat ?? undefined,
    steeringPivot,
    radius: 1.15, contactShadow, exhaustFlames, hoodFlames,
  };
}

export function setCarPaint(vis: CarVisual, color: number) {
  vis.paintMat.color.setHex(color);
}
