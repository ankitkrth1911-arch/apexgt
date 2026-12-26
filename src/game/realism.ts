import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ============================== weather & sky ============================== */

export type WeatherId = 'auto' | 'sunny' | 'cloudy' | 'misty' | 'rainy' | 'sunset' | 'night';

export interface WeatherPreset {
  id: Exclude<WeatherId, 'auto'>;
  label: string;
  skyTop: number;
  skyBot: number;
  cloudColor: number;
  cloudDark: number;
  cloudCover: number;   // 0..1
  cloudSpeed: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  valleyMistOpacity: number;
  sunDir: THREE.Vector3;
  sunColor: number;
  sunI: number;
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  exposure: number;
  headlight: number;
  rain: number;         // 0..1
  wetness: number;      // 0..1
  stars: number;        // 0..1
  birds: number;        // 0..1
  wind: number;         // 0..1
  envIntensity: number;
  hdriKey?: 'forest' | 'cloudy' | 'sunset' | 'night';
  nightGlow: number;    // 0..1 building/lamp glow
}

export const WEATHER_ORDER: WeatherId[] = ['auto', 'sunny', 'cloudy', 'misty', 'rainy', 'sunset', 'night'];

export const WEATHER_PRESETS: Record<Exclude<WeatherId, 'auto'>, WeatherPreset> = {
  sunny: {
    id: 'sunny', label: 'Sunny',
    skyTop: 0x3b78bd, skyBot: 0xcbe2f0,
    cloudColor: 0xffffff, cloudDark: 0xaabed4, cloudCover: 0.38, cloudSpeed: 1.0,
    fog: 0xbfd4e4, fogNear: 130, fogFar: 860, valleyMistOpacity: 0.14,
    sunDir: new THREE.Vector3(0.45, 0.78, 0.25).normalize(), sunColor: 0xfff0d2, sunI: 3.1,
    hemiSky: 0xc4dfff, hemiGround: 0x4b5c40, hemiI: 0.75, exposure: 1.02,
    headlight: 0, rain: 0, wetness: 0, stars: 0, birds: 1, wind: 0.35, envIntensity: 0.72,
    hdriKey: 'forest', nightGlow: 0.15,
  },
  cloudy: {
    id: 'cloudy', label: 'Cloudy',
    skyTop: 0x5c6d80, skyBot: 0xb7c2cc,
    cloudColor: 0xe6edf4, cloudDark: 0x7a8896, cloudCover: 0.74, cloudSpeed: 1.35,
    fog: 0xaab5be, fogNear: 105, fogFar: 690, valleyMistOpacity: 0.22,
    sunDir: new THREE.Vector3(0.32, 0.68, 0.35).normalize(), sunColor: 0xe5ecf5, sunI: 1.55,
    hemiSky: 0xb2c0ce, hemiGround: 0x464e44, hemiI: 0.92, exposure: 1.05,
    headlight: 0, rain: 0, wetness: 0.15, stars: 0, birds: 0.7, wind: 0.55, envIntensity: 0.68,
    hdriKey: 'cloudy', nightGlow: 0.35,
  },
  misty: {
    id: 'misty', label: 'Misty',
    skyTop: 0x8699a8, skyBot: 0xd4dde3,
    cloudColor: 0xf0f4f7, cloudDark: 0x9aa8b3, cloudCover: 0.68, cloudSpeed: 0.6,
    fog: 0xcad3da, fogNear: 68, fogFar: 420, valleyMistOpacity: 0.42,
    sunDir: new THREE.Vector3(0.38, 0.52, 0.42).normalize(), sunColor: 0xf7e9d4, sunI: 1.65,
    hemiSky: 0xd0dce6, hemiGround: 0x545d50, hemiI: 0.95, exposure: 1.04,
    headlight: 85, rain: 0, wetness: 0.35, stars: 0, birds: 0.5, wind: 0.2, envIntensity: 0.6,
    hdriKey: 'cloudy', nightGlow: 0.5,
  },
  rainy: {
    id: 'rainy', label: 'Rainy',
    skyTop: 0x2c3745, skyBot: 0x677586,
    cloudColor: 0x8998a8, cloudDark: 0x354150, cloudCover: 0.9, cloudSpeed: 2.1,
    fog: 0x5b6978, fogNear: 58, fogFar: 410, valleyMistOpacity: 0.3,
    sunDir: new THREE.Vector3(0.15, 0.72, 0.3).normalize(), sunColor: 0xc4d4ea, sunI: 1.15,
    hemiSky: 0x7e92a8, hemiGround: 0x2c3338, hemiI: 0.85, exposure: 1.12,
    headlight: 260, rain: 1, wetness: 1, stars: 0, birds: 0.08, wind: 0.9, envIntensity: 0.85,
    hdriKey: 'cloudy', nightGlow: 0.85,
  },
  sunset: {
    id: 'sunset', label: 'Sunset',
    skyTop: 0x314b7e, skyBot: 0xf59d54,
    cloudColor: 0xffc68f, cloudDark: 0x6a5070, cloudCover: 0.5, cloudSpeed: 0.9,
    fog: 0xdf9e6c, fogNear: 95, fogFar: 700, valleyMistOpacity: 0.24,
    sunDir: new THREE.Vector3(-0.74, 0.2, -0.42).normalize(), sunColor: 0xff9447, sunI: 3.3,
    hemiSky: 0x7fa0cf, hemiGround: 0x6e4f38, hemiI: 0.58, exposure: 1.04,
    headlight: 90, rain: 0, wetness: 0.08, stars: 0.12, birds: 0.65, wind: 0.4, envIntensity: 0.68,
    hdriKey: 'sunset', nightGlow: 0.65,
  },
  night: {
    id: 'night', label: 'Night',
    skyTop: 0x040812, skyBot: 0x162442,
    cloudColor: 0x283656, cloudDark: 0x0a1020, cloudCover: 0.46, cloudSpeed: 0.75,
    fog: 0x0b1224, fogNear: 58, fogFar: 460, valleyMistOpacity: 0.18,
    sunDir: new THREE.Vector3(-0.45, 0.72, -0.32).normalize(), sunColor: 0x9cbaff, sunI: 1.1,
    hemiSky: 0x3c5488, hemiGround: 0x0f1218, hemiI: 0.68, exposure: 1.18,
    headlight: 440, rain: 0, wetness: 0.35, stars: 1, birds: 0.1, wind: 0.28, envIntensity: 0.42,
    hdriKey: 'night', nightGlow: 1.0,
  },
};

export interface LivingSky {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  stars: THREE.Points;
  starMat: THREE.PointsMaterial;
}

/** Atmospheric sky dome with dual-layer drifting soft clouds + sun/moon glow + night stars. */
export function createLivingSky(preset: WeatherPreset): LivingSky {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color(preset.skyTop) },
      uBot: { value: new THREE.Color(preset.skyBot) },
      uSunDir: { value: preset.sunDir.clone() },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
      uCloudColor: { value: new THREE.Color(preset.cloudColor) },
      uCloudDark: { value: new THREE.Color(preset.cloudDark) },
      uCloudCover: { value: preset.cloudCover },
      uCloudSpeed: { value: preset.cloudSpeed },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTop;
      uniform vec3 uBot;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudDark;
      uniform float uCloudCover;
      uniform float uCloudSpeed;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 1.9 + 0.08, 0.0, 1.0);
        vec3 col = mix(uBot, uTop, pow(h, 0.58));

        // Sun / moon glow halo & soft disc
        float sdot = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sdot, 12.0) * 0.28;
        col += uSunColor * pow(sdot, 220.0) * 0.95;

        // Soft dual-layer drifting clouds above horizon
        if (d.y > 0.025) {
          float plane = 1.0 / (d.y + 0.16);
          vec2 uv1 = d.xz * plane * 0.72 + vec2(uTime * 0.012 * uCloudSpeed, uTime * 0.004 * uCloudSpeed);
          vec2 uv2 = d.xz * plane * 1.45 - vec2(uTime * 0.007 * uCloudSpeed, -uTime * 0.006 * uCloudSpeed);
          float c1 = fbm(uv1);
          float c2 = fbm(uv2);
          float dens = mix(c1, c2, 0.38);
          float thr = mix(0.76, 0.24, uCloudCover);
          float mask = smoothstep(thr, thr + 0.30, dens);
          float horizonFade = smoothstep(0.025, 0.22, d.y);
          float lit = smoothstep(0.32, 0.78, c1 + sdot * 0.24);
          vec3 cCol = mix(uCloudDark, uCloudColor, lit);
          cCol += uSunColor * pow(sdot, 6.0) * (1.0 - mask * 0.45) * 0.25;
          col = mix(col, cCol, mask * horizonFade * 0.88);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(980, 32, 18), mat);
  mesh.name = 'livingSkyDome';
  mesh.renderOrder = -10;

  // Starfield (faded in by preset.stars)
  const starPos = new Float32Array(900 * 3);
  let seed = 31337;
  const rr = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 900; i++) {
    const th = rr() * Math.PI * 2;
    const ph = Math.acos(1 - rr() * 0.88);
    starPos[i * 3] = Math.sin(ph) * Math.cos(th) * 900;
    starPos[i * 3 + 1] = Math.cos(ph) * 900 + 30;
    starPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 900;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xd6e6ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: preset.stars * 0.85, fog: false, depthWrite: false,
  });
  const stars = new THREE.Points(sg, starMat);
  stars.visible = preset.stars > 0.02;

  return { mesh, mat, stars, starMat };
}

export function applyWeatherToSky(sky: LivingSky, preset: WeatherPreset) {
  sky.mat.uniforms.uTop.value.setHex(preset.skyTop);
  sky.mat.uniforms.uBot.value.setHex(preset.skyBot);
  sky.mat.uniforms.uSunDir.value.copy(preset.sunDir);
  sky.mat.uniforms.uSunColor.value.setHex(preset.sunColor);
  sky.mat.uniforms.uCloudColor.value.setHex(preset.cloudColor);
  sky.mat.uniforms.uCloudDark.value.setHex(preset.cloudDark);
  sky.mat.uniforms.uCloudCover.value = preset.cloudCover;
  sky.mat.uniforms.uCloudSpeed.value = preset.cloudSpeed;
  sky.starMat.opacity = preset.stars * 0.85;
  sky.stars.visible = preset.stars > 0.02;
}

/* ============================== rain system ============================== */

export class RainSystem {
  mesh: THREE.LineSegments;
  private positions: Float32Array;
  private speeds: Float32Array;
  private count: number;
  private area = 56;
  private height = 28;
  intensity = 0;

  constructor(count = 1100) {
    this.count = count;
    this.positions = new Float32Array(count * 6);
    this.speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * this.area;
      const y = Math.random() * this.height;
      const z = (Math.random() - 0.5) * this.area;
      this.speeds[i] = 28 + Math.random() * 14;
      this.positions[i * 6] = x;
      this.positions[i * 6 + 1] = y;
      this.positions[i * 6 + 2] = z;
      this.positions[i * 6 + 3] = x + 0.14;
      this.positions[i * 6 + 4] = y - 1.3;
      this.positions[i * 6 + 5] = z + 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xcfe2f5, transparent: true, opacity: 0.42, depthWrite: false, fog: true,
    });
    this.mesh = new THREE.LineSegments(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  update(dt: number, center: THREE.Vector3, intensity: number) {
    this.intensity = intensity;
    this.mesh.visible = intensity > 0.02;
    if (!this.mesh.visible) return;
    (this.mesh.material as THREE.LineBasicMaterial).opacity = 0.46 * intensity;
    const half = this.area * 0.5;
    const p = this.positions;
    const activeCount = Math.floor(this.count * Math.max(0.25, intensity));
    this.mesh.geometry.setDrawRange(0, activeCount * 2);
    for (let i = 0; i < activeCount; i++) {
      const j = i * 6;
      const sp = this.speeds[i];
      p[j + 1] -= sp * dt;
      p[j] += 3.2 * dt;
      p[j + 2] += 1.6 * dt;
      if (p[j + 1] < -2) {
        p[j] = (Math.random() - 0.5) * this.area;
        p[j + 1] = this.height + Math.random() * 4;
        p[j + 2] = (Math.random() - 0.5) * this.area;
      }
      if (p[j] > half) p[j] -= this.area;
      if (p[j] < -half) p[j] += this.area;
      if (p[j + 2] > half) p[j + 2] -= this.area;
      if (p[j + 2] < -half) p[j + 2] += this.area;
      p[j + 3] = p[j] + 0.14;
      p[j + 4] = p[j + 1] - 1.35;
      p[j + 5] = p[j + 2] + 0.08;
    }
    this.mesh.position.set(center.x, Math.max(center.y - 2, -1), center.z);
    (this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }
}

/* ============================== ambient drifting leaves & dust ============================== */

export class AmbientDrifters {
  mesh: THREE.InstancedMesh;
  private data: { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; phase: number; s: number }[] = [];
  private dummy = new THREE.Object3D();

  constructor(count: number, centerPts: THREE.Vector3[], mode: 'leaves' | 'dust') {
    const geo = mode === 'leaves'
      ? new THREE.PlaneGeometry(0.28, 0.16)
      : new THREE.PlaneGeometry(0.11, 0.11);
    const mat = new THREE.MeshBasicMaterial({
      color: mode === 'leaves' ? 0xffffff : 0xfff0c8,
      transparent: true,
      opacity: mode === 'leaves' ? 0.92 : 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    const c = new THREE.Color();
    const leafCols = [0xc97b2c, 0xa85224, 0xd8a136, 0x6c8832, 0x993e20];
    for (let i = 0; i < count; i++) {
      const p = centerPts[Math.floor(Math.random() * centerPts.length)] || new THREE.Vector3();
      const x = p.x + (Math.random() - 0.5) * 34;
      const y = p.y + (mode === 'leaves' ? 2 + Math.random() * 11 : 0.8 + Math.random() * 6);
      const z = p.z + (Math.random() - 0.5) * 34;
      this.data.push({
        x, y, z,
        vx: (Math.random() - 0.5) * (mode === 'leaves' ? 1.8 : 0.6),
        vy: mode === 'leaves' ? -(0.5 + Math.random() * 0.9) : (Math.random() - 0.5) * 0.25,
        vz: (Math.random() - 0.5) * (mode === 'leaves' ? 1.8 : 0.6),
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        s: 0.7 + Math.random() * 0.9,
      });
      if (mode === 'leaves') {
        c.setHex(leafCols[i % leafCols.length]);
        this.mesh.setColorAt(i, c);
      }
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, tSec: number, wind = 0.4) {
    const d = this.dummy;
    for (let i = 0; i < this.data.length; i++) {
      const p = this.data[i];
      p.x += (p.vx + Math.sin(tSec * 0.7 + p.phase) * 0.9 * (0.4 + wind)) * dt;
      p.z += (p.vz + Math.cos(tSec * 0.6 + p.phase) * 0.9 * (0.4 + wind)) * dt;
      p.y += p.vy * dt;
      p.rx += 1.8 * dt;
      p.ry += 1.3 * dt;
      if (p.y < -0.5) p.y = 11 + Math.random() * 4;
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx, p.ry, Math.sin(tSec * 2 + p.phase) * 0.5);
      d.scale.setScalar(p.s);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ============================== bird flocks (circle + scatter) ============================== */

interface BirdState {
  cx: number; cz: number; baseY: number;
  r: number; a: number; speed: number;
  yOff: number; phase: number;
  sx: number; sy: number; sz: number; // scatter velocity
  px: number; py: number; pz: number;
}

export class BirdFlocks {
  group = new THREE.Group();
  private leftWings: THREE.InstancedMesh;
  private rightWings: THREE.InstancedMesh;
  private bodies: THREE.InstancedMesh;
  private birds: BirdState[] = [];
  private dummy = new THREE.Object3D();

  constructor(centers: { x: number; y: number; z: number }[], perFlock = 8) {
    const wingGeoL = new THREE.PlaneGeometry(0.55, 0.22);
    wingGeoL.rotateX(-Math.PI / 2);
    wingGeoL.translate(-0.275, 0, 0);
    const wingGeoR = new THREE.PlaneGeometry(0.55, 0.22);
    wingGeoR.rotateX(-Math.PI / 2);
    wingGeoR.translate(0.275, 0, 0);
    const bodyGeo = new THREE.ConeGeometry(0.06, 0.34, 4);
    bodyGeo.rotateX(Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.9, side: THREE.DoubleSide });
    const total = centers.length * perFlock;
    this.leftWings = new THREE.InstancedMesh(wingGeoL, mat, total);
    this.rightWings = new THREE.InstancedMesh(wingGeoR, mat, total);
    this.bodies = new THREE.InstancedMesh(bodyGeo, mat, total);
    this.leftWings.frustumCulled = false;
    this.rightWings.frustumCulled = false;
    this.bodies.frustumCulled = false;

    centers.forEach(c => {
      for (let i = 0; i < perFlock; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 24;
        const baseY = c.y + 13 + Math.random() * 14;
        this.birds.push({
          cx: c.x, cz: c.z, baseY, r, a,
          speed: (0.28 + Math.random() * 0.24) * (Math.random() > 0.5 ? 1 : -1),
          yOff: Math.random() * 3, phase: Math.random() * Math.PI * 2,
          sx: 0, sy: 0, sz: 0,
          px: c.x + Math.cos(a) * r, py: baseY, pz: c.z + Math.sin(a) * r,
        });
      }
    });
    this.group.add(this.bodies, this.leftWings, this.rightWings);
  }

  update(dt: number, tSec: number, carPos: THREE.Vector3 | null, carSpeed: number) {
    const d = this.dummy;
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.a += b.speed * dt;
      const tx = b.cx + Math.cos(b.a) * b.r;
      const tz = b.cz + Math.sin(b.a) * b.r;
      const ty = b.baseY + Math.sin(tSec * 0.8 + b.phase) * 2.2;

      // scatter when a fast car passes close underneath
      if (carPos && carSpeed > 12) {
        const dx = b.px - carPos.x;
        const dz = b.pz - carPos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 900 && Math.abs(b.py - carPos.y) < 30) {
          const inv = 1 / Math.max(2, Math.sqrt(distSq));
          b.sx += dx * inv * 24 * dt;
          b.sz += dz * inv * 24 * dt;
          b.sy += 12 * dt;
        }
      }
      // decay scatter and glide back toward orbit
      b.sx *= Math.exp(-1.5 * dt);
      b.sy *= Math.exp(-1.2 * dt);
      b.sz *= Math.exp(-1.5 * dt);
      b.px += (tx - b.px) * Math.min(1, dt * 1.4) + b.sx * dt;
      b.py += (ty - b.py) * Math.min(1, dt * 1.1) + b.sy * dt;
      b.pz += (tz - b.pz) * Math.min(1, dt * 1.4) + b.sz * dt;

      const yaw = b.a + (b.speed > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const scatterEnergy = Math.min(1, Math.hypot(b.sx, b.sz) / 10);
      const flap = Math.sin(tSec * (9.5 + scatterEnergy * 9) + b.phase) * (0.48 + scatterEnergy * 0.25);

      d.position.set(b.px, b.py, b.pz);
      d.rotation.set(0, yaw, 0);
      d.scale.setScalar(1.1);
      d.updateMatrix();
      this.bodies.setMatrixAt(i, d.matrix);

      d.rotation.set(0, yaw, flap);
      d.updateMatrix();
      this.leftWings.setMatrixAt(i, d.matrix);

      d.rotation.set(0, yaw, -flap);
      d.updateMatrix();
      this.rightWings.setMatrixAt(i, d.matrix);
    }
    this.bodies.instanceMatrix.needsUpdate = true;
    this.leftWings.instanceMatrix.needsUpdate = true;
    this.rightWings.instanceMatrix.needsUpdate = true;
  }
}

/* ============================== animated life: grandstands, crowd, marshals, photographers ============================== */

export interface TrackLife {
  group: THREE.Group;
  standCenters: THREE.Vector3[];
  update(tSec: number, carPos: THREE.Vector3 | null): void;
}

export function buildTrackLife(
  pts: THREE.Vector3[],
  nor: THREE.Vector3[],
  heading: number[],
  halfWidth: number,
  groundHeightAt: (x: number, z: number) => number,
  envId: 'city' | 'desert' | 'mountain',
): TrackLife {
  const group = new THREE.Group();
  const standCenters: THREE.Vector3[] = [];
  const dummy = new THREE.Object3D();

  // Crowd spectator geometry (simple stylized articulated silhouette, instanced for 60 FPS)
  const specData: { x: number; y: number; z: number; yaw: number; phase: number; armType: number }[] = [];
  const specColors: number[] = [0xe84855, 0x3b82f6, 0xf59e0b, 0x10b981, 0xf3f4f6, 0x8b5cf6, 0xef4444, 0x06b6d4, 0x334155, 0xec4899];

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3f4650, metalness: 0.72, roughness: 0.42 });
  const roofMat = new THREE.MeshStandardMaterial({ color: envId === 'city' ? 0x1d2636 : 0xdde2e8, roughness: 0.55, metalness: 0.25 });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x626973, roughness: 0.9 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.78 });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const flashMeshes: { mesh: THREE.Mesh; phase: number; pos: THREE.Vector3 }[] = [];

  const addGrandstand = (startIdx: number, side: number, lenSegs = 22) => {
    const pMid = pts[(startIdx + Math.floor(lenSegs / 2)) % pts.length];
    const nvMid = nor[(startIdx + Math.floor(lenSegs / 2)) % pts.length];
    const yawMid = heading[(startIdx + Math.floor(lenSegs / 2)) % pts.length];
    const dist = halfWidth + 13.5;
    const gx = pMid.x + nvMid.x * side * dist;
    const gz = pMid.z + nvMid.z * side * dist;
    const gy = groundHeightAt(gx, gz);
    standCenters.push(new THREE.Vector3(gx, gy + 2, gz));

    const stand = new THREE.Group();
    stand.position.set(gx, gy - 0.1, gz);
    // face the track
    stand.rotation.y = yawMid + (side > 0 ? -Math.PI / 2 : Math.PI / 2);

    const width = 34;
    const tiers = 5;
    // base concrete plinth & safety barrier
    const base = new THREE.Mesh(new THREE.BoxGeometry(width + 1, 0.8, 8.6), stepMat);
    base.position.set(0, 0.4, 0);
    base.receiveShadow = true;
    stand.add(base);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 1, 1.0, 0.28), barrierMat);
    rail.position.set(0, 1.1, 4.1);
    stand.add(rail);

    // stepped bleachers
    for (let t = 0; t < tiers; t++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.55, 1.35), stepMat);
      step.position.set(0, 0.9 + t * 0.62, 2.8 - t * 1.35);
      step.castShadow = true; step.receiveShadow = true;
      stand.add(step);
      // spectators sitting/standing on this tier
      for (let sx = -width / 2 + 1.4; sx <= width / 2 - 1.4; sx += 1.25) {
        if (Math.random() < 0.18) continue;
        const local = new THREE.Vector3(sx + (Math.random() - 0.5) * 0.3, 1.25 + t * 0.62, 2.8 - t * 1.35);
        local.applyAxisAngle(new THREE.Vector3(0, 1, 0), stand.rotation.y);
        specData.push({
          x: stand.position.x + local.x,
          y: stand.position.y + local.y,
          z: stand.position.z + local.z,
          yaw: stand.rotation.y,
          phase: Math.random() * Math.PI * 2,
          armType: Math.random() > 0.45 ? 1 : 0, // 1 = waving/cheering, 0 = filming/clapping
        });
      }
    }
    // rear columns & cantilevered roof canopy
    for (const cx of [-width / 2 + 1, -width / 6, width / 6, width / 2 - 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), steelMat);
      col.position.set(cx, 3.1, -3.7);
      col.castShadow = true;
      stand.add(col);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 2.4, 0.32, 9.6), roofMat);
    roof.position.set(0, 6.45, 0.4);
    roof.rotation.x = 0.08;
    roof.castShadow = true;
    stand.add(roof);

    // sponsor fascia trim along roof front
    const fasciaMat = new THREE.MeshStandardMaterial({
      color: envId === 'city' ? 0x37d5ff : 0xff6a26,
      emissive: envId === 'city' ? 0x1ca7e8 : 0x5c2204,
      emissiveIntensity: envId === 'city' ? 1.4 : 0.35,
      roughness: 0.4,
    });
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(width + 2.5, 0.55, 0.2), fasciaMat);
    fascia.position.set(0, 6.08, 5.15);
    stand.add(fascia);
    group.add(stand);
  };

  // Start/finish grandstand + a showcase corner grandstand
  addGrandstand(pts.length - 16, 1, 24);
  addGrandstand(12, -1, 20);
  if (envId === 'mountain' || envId === 'city') {
    addGrandstand(Math.floor(pts.length * 0.14), 1, 18);
  }

  // Overhead Start/Finish Steel Gantry Arch with illuminated starting lights & pit-lane timing banner
  {
    const p0 = pts[0];
    const gArch = new THREE.Group();
    gArch.position.set(p0.x, p0.y, p0.z);
    gArch.rotation.y = heading[0];
    const span = halfWidth * 2 + 5.2;
    const hG = 7.4;
    const pierGeo = new THREE.BoxGeometry(0.65, hG, 1.1);
    for (const sx of [-span / 2, span / 2]) {
      const pier = new THREE.Mesh(pierGeo, steelMat);
      pier.position.set(sx, hG * 0.5, 0);
      pier.castShadow = true;
      gArch.add(pier);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.0, 1.15, 1.25), steelMat);
    beam.position.set(0, hG, 0);
    beam.castShadow = true;
    gArch.add(beam);
    // Illuminated motorsport banner facing approaching drivers
    const bCv = document.createElement('canvas'); bCv.width = 512; bCv.height = 96;
    const bc = bCv.getContext('2d')!;
    bc.fillStyle = '#0c1119'; bc.fillRect(0, 0, 512, 96);
    // Subtle checkered edges
    for (let cy = 0; cy < 6; cy++) for (let cx = 0; cx < 4; cx++) {
      bc.fillStyle = (cx + cy) % 2 === 0 ? '#f1f5f9' : '#111827';
      bc.fillRect(cx * 16, cy * 16, 16, 16);
      bc.fillRect(512 - 64 + cx * 16, cy * 16, 16, 16);
    }
    bc.fillStyle = '#ff6a26'; bc.fillRect(64, 0, 384, 6); bc.fillRect(64, 90, 384, 6);
    bc.font = '700 48px Rajdhani, sans-serif'; bc.textAlign = 'center'; bc.fillStyle = '#ffffff';
    bc.fillText('APEX GP', 256, 63);
    const bTex = new THREE.CanvasTexture(bCv); bTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = new THREE.MeshStandardMaterial({ map: bTex, emissive: 0xffffff, emissiveMap: bTex, emissiveIntensity: envId === 'city' ? 0.9 : 0.35, roughness: 0.5 });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(span - 0.8, 1.65), bannerMat);
    banner.position.set(0, hG, -0.66);
    banner.rotation.y = Math.PI;
    gArch.add(banner);
    const bannerBack = banner.clone();
    bannerBack.position.z = 0.66; bannerBack.rotation.y = 0;
    gArch.add(bannerBack);
    // 5 overhead starting light pods
    const podMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.6 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    for (let li = -2; li <= 2; li++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.25), podMat);
      pod.position.set(li * 1.15, hG - 0.85, -0.58);
      gArch.add(pod);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), lensMat);
      lens.position.set(li * 1.15, hG - 0.85, -0.72);
      lens.rotation.y = Math.PI;
      gArch.add(lens);
    }
    group.add(gArch);
  }

  // Trackside Floodlight Towers (dramatic night/dusk motorsport rim light posts — zero extra shadow cost!)
  {
    const towerIdxs = [Math.floor(pts.length * 0.03), Math.floor(pts.length * 0.11), Math.floor(pts.length * 0.26), Math.floor(pts.length * 0.44), Math.floor(pts.length * 0.68), Math.floor(pts.length * 0.88)];
    const mastGeo = new THREE.CylinderGeometry(0.14, 0.24, 13.5, 6);
    const headMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.5, metalness: 0.6 });
    const floodMat = new THREE.MeshBasicMaterial({ color: envId === 'city' ? 0xdbeeff : 0xfff3d8 });
    for (let k = 0; k < towerIdxs.length; k++) {
      const idx = towerIdxs[k] % pts.length;
      const side = k % 2 === 0 ? 1 : -1;
      const p = pts[idx], nv = nor[idx];
      const tx = p.x + nv.x * side * (halfWidth + 10.5);
      const tz = p.z + nv.z * side * (halfWidth + 10.5);
      const ty = groundHeightAt(tx, tz);
      const tw = new THREE.Group();
      tw.position.set(tx, ty - 0.1, tz);
      tw.rotation.y = heading[idx] + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      const mast = new THREE.Mesh(mastGeo, steelMat);
      mast.position.y = 6.75; tw.add(mast);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.35), headMat);
      bar.position.set(0, 13.4, 0.3); bar.rotation.x = 0.28; tw.add(bar);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.56), floodMat);
      glow.position.set(0, 13.32, 0.52); glow.rotation.x = 0.28; tw.add(glow);
      group.add(tw);
    }
  }

  // Pit crew & marshals near start line & corners
  const marshalMat = new THREE.MeshStandardMaterial({ color: 0xe6f020, roughness: 0.75 });
  const vestPts: number[] = [0, 35, 95, 180, 300, 460, 620, 760];
  for (const idx of vestPts) {
    const i = idx % pts.length;
    const side = idx % 2 === 0 ? -1 : 1;
    const p = pts[i], nv = nor[i];
    const x = p.x + nv.x * side * (halfWidth + 5.2);
    const z = p.z + nv.z * side * (halfWidth + 5.2);
    const gy = groundHeightAt(x, z);
    const m = new THREE.Group();
    m.position.set(x, gy, z);
    m.rotation.y = heading[i] + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.65, 4, 6), marshalMat);
    torso.position.y = 0.85; torso.castShadow = true; m.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8a888, roughness: 0.8 }));
    head.position.y = 1.48; m.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
    hat.position.y = 1.62; m.add(hat);
    // flag pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5), steelMat);
    pole.position.set(0.28, 1.42, 0.25); pole.rotation.z = -0.35; m.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xffffff : 0xffaa00, side: THREE.DoubleSide }));
    flag.position.set(0.56, 1.75, 0.25); m.add(flag);
    group.add(m);
  }

  // Photographers with camera tripods behind barriers near start/showcase corners
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.8 });
  const photoIdxs = [8, 22, Math.floor(pts.length * 0.13), Math.floor(pts.length * 0.16)];
  for (const idx of photoIdxs) {
    const i = idx % pts.length;
    const side = idx % 2 === 0 ? 1 : -1;
    const p = pts[i], nv = nor[i];
    const x = p.x + nv.x * side * (halfWidth + 4.4);
    const z = p.z + nv.z * side * (halfWidth + 4.4);
    const gy = groundHeightAt(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy, z);
    pg.rotation.y = heading[i] + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.55, 4, 6), darkMat);
    body.position.y = 0.72; pg.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), new THREE.MeshStandardMaterial({ color: 0xc99c7c }));
    head.position.y = 1.28; pg.add(head);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), darkMat);
    cam.position.set(0, 1.24, 0.22); pg.add(cam);
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), flashMat.clone());
    flash.position.set(0, 1.26, 0.4);
    pg.add(flash);
    flashMeshes.push({ mesh: flash, phase: Math.random() * 10, pos: new THREE.Vector3(x, gy + 1.2, z) });
    group.add(pg);
  }

  // Instanced spectators (bodies + heads + arms)
  const nSpec = Math.max(1, specData.length);
  const bodyGeo = new THREE.CapsuleGeometry(0.19, 0.52, 3, 6);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const specBodies = new THREE.InstancedMesh(bodyGeo, bodyMat, nSpec);

  const headGeo = new THREE.SphereGeometry(0.145, 7, 5);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xd9a88a, roughness: 0.8 });
  const specHeads = new THREE.InstancedMesh(headGeo, headMat, nSpec);

  const armGeo = new THREE.BoxGeometry(0.09, 0.42, 0.09);
  armGeo.translate(0, 0.2, 0);
  const specArms = new THREE.InstancedMesh(armGeo, bodyMat, nSpec);

  const tmpCol = new THREE.Color();
  const skinTones = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  specData.forEach((s, k) => {
    tmpCol.setHex(specColors[(k * 7 + Math.floor(s.phase * 10)) % specColors.length]);
    specBodies.setColorAt(k, tmpCol);
    specArms.setColorAt(k, tmpCol);
    tmpCol.setHex(skinTones[k % skinTones.length]);
    specHeads.setColorAt(k, tmpCol);
  });
  if (specBodies.instanceColor) specBodies.instanceColor.needsUpdate = true;
  if (specArms.instanceColor) specArms.instanceColor.needsUpdate = true;
  if (specHeads.instanceColor) specHeads.instanceColor.needsUpdate = true;
  group.add(specBodies, specHeads, specArms);

  const update = (tSec: number, carPos: THREE.Vector3 | null) => {
    for (let k = 0; k < specData.length; k++) {
      const s = specData[k];
      let excitement = 0.25;
      if (carPos) {
        const d = Math.hypot(s.x - carPos.x, s.z - carPos.z);
        if (d < 55) excitement = 0.25 + (1 - d / 55) * 0.95;
      }
      const bounce = Math.abs(Math.sin(tSec * (3.2 + excitement * 4.5) + s.phase)) * 0.16 * excitement;
      dummy.position.set(s.x, s.y + bounce, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      specBodies.setMatrixAt(k, dummy.matrix);

      dummy.position.set(s.x, s.y + bounce + 0.54, s.z);
      dummy.updateMatrix();
      specHeads.setMatrixAt(k, dummy.matrix);

      // waving / cheering arm OR filming hold
      const wave = s.armType === 1
        ? Math.sin(tSec * (6 + excitement * 6) + s.phase) * (0.4 + excitement * 0.45)
        : 0.1;
      dummy.position.set(s.x, s.y + bounce + 0.26, s.z);
      dummy.rotation.set(s.armType === 0 ? 1.1 : 0, s.yaw, wave);
      dummy.updateMatrix();
      specArms.setMatrixAt(k, dummy.matrix);
    }
    specBodies.instanceMatrix.needsUpdate = true;
    specHeads.instanceMatrix.needsUpdate = true;
    specArms.instanceMatrix.needsUpdate = true;

    // camera flashes when car drives past photographers
    for (const f of flashMeshes) {
      const near = carPos ? Math.hypot(f.pos.x - carPos.x, f.pos.z - carPos.z) < 42 : false;
      const pulse = near ? Math.max(0, Math.sin(tSec * 9.5 + f.phase) - 0.92) * 12 : 0;
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, pulse);
    }
  };

  return { group, standCenters, update };
}

/* ============================== forest showcase: layered mountains, river/lake, broadleaf trees, flowers ============================== */

export interface ForestExtras {
  group: THREE.Group;
  swayUniforms: { value: number }[];
  waterReflector: THREE.Mesh | null;
  waterFallback: THREE.Mesh | null;
  waterTimeUniform: { value: number } | null;
  rippleTex: THREE.Texture | null;
}

export function buildForestShowcase(
  pts: THREE.Vector3[],
  nor: THREE.Vector3[],
  groundHeightAt: (x: number, z: number) => number,
  distToTrack: (x: number, z: number) => number,
  barkMat: THREE.Material,
  waterRes: number,
  rnd: () => number,
): ForestExtras {
  const group = new THREE.Group();
  const swayUniforms: { value: number }[] = [];

  // 1. Layered distant alpine mountain ridges (3 rings — zero empty horizon!)
  const ridgeConfigs = [
    { rInner: 300, rOuter: 380, hBase: 14, hAmp: 52, colLow: 0x3b4e38, colHigh: 0x62706b, colSnow: 0xdfe7ee, segs: 96, seed: 11 },
    { rInner: 400, rOuter: 520, hBase: 36, hAmp: 92, colLow: 0x45585e, colHigh: 0x72808b, colSnow: 0xe6edf4, segs: 96, seed: 29 },
    { rInner: 540, rOuter: 690, hBase: 55, hAmp: 128, colLow: 0x5c7185, colHigh: 0x8d9fb0, colSnow: 0xedf2f7, segs: 84, seed: 53 },
  ];
  for (const rc of ridgeConfigs) {
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const cL = new THREE.Color(rc.colLow), cH = new THREE.Color(rc.colHigh), cS = new THREE.Color(rc.colSnow), tmp = new THREE.Color();
    for (let i = 0; i <= rc.segs; i++) {
      const a = (i / rc.segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ridgeN = 0.55 + 0.45 * Math.sin(a * 5 + rc.seed) + 0.25 * Math.sin(a * 11 + rc.seed * 1.7) + 0.14 * Math.cos(a * 19 + rc.seed * 0.5);
      const peakH = rc.hBase + Math.max(0, ridgeN) * rc.hAmp;
      const xIn = ca * rc.rInner, zIn = sa * rc.rInner;
      const xOut = ca * rc.rOuter, zOut = sa * rc.rOuter;
      const yIn = -8;
      // base vertex
      pos.push(xIn, yIn, zIn);
      col.push(cL.r, cL.g, cL.b);
      // peak vertex
      pos.push(xOut, peakH, zOut);
      const snow = Math.max(0, Math.min(1, (peakH - (rc.hBase + rc.hAmp * 0.62)) / (rc.hAmp * 0.35)));
      tmp.copy(cL).lerp(cH, Math.min(1, peakH / (rc.hBase + rc.hAmp))).lerp(cS, snow);
      col.push(tmp.r, tmp.g, tmp.b);
      // back skirt vertex so silhouettes never show underside
      pos.push(ca * (rc.rOuter + 80), -20, sa * (rc.rOuter + 80));
      col.push(cH.r, cH.g, cH.b);
      if (i < rc.segs) {
        const b = i * 3;
        idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3);
        idx.push(b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
  }

  // 2. Alpine lake + winding river along the showcase forest straight (planar reflection + animated ripples)
  let waterReflector: THREE.Mesh | null = null;
  let waterFallback: THREE.Mesh | null = null;
  let waterTimeUniform: { value: number } | null = null;
  let rippleTex: THREE.Texture | null = null;
  {
    const lp = pts[Math.floor(pts.length * 0.09)];
    const ln = nor[Math.floor(pts.length * 0.09)];
    const lakeX = lp.x - ln.x * 46;
    const lakeZ = lp.z - ln.z * 46;
    const lakeY = Math.min(lp.y - 1.1, groundHeightAt(lakeX, lakeZ) + 0.35);

    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = `rgba(215,240,250,${0.14 + Math.random() * 0.25})`;
      ctx.lineWidth = 1 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, Math.random() * 3, Math.random() * 3 + 1.4);
      ctx.stroke();
    }
    rippleTex = new THREE.CanvasTexture(cv);
    rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
    rippleTex.repeat.set(5, 5);

    // Oval lake + connecting river strip
    const lakeGeo = new THREE.CircleGeometry(30, 36);
    const fb = new THREE.Mesh(lakeGeo, new THREE.MeshStandardMaterial({
      color: 0x264e5f, roughness: 0.1, metalness: 0.18, transparent: true, opacity: 0.92, envMapIntensity: 1.35,
    }));
    fb.rotation.x = -Math.PI / 2;
    fb.scale.set(1.5, 0.95, 1);
    fb.position.set(lakeX, lakeY, lakeZ);
    fb.visible = waterRes === 0;
    group.add(fb);
    waterFallback = fb;

    if (waterRes > 0) {
      const refl = new Reflector(new THREE.CircleGeometry(30, 36), {
        clipBias: 0.003, textureWidth: waterRes, textureHeight: waterRes, color: 0x769aa8, multisample: 2,
      });
      const rMat = refl.material as THREE.ShaderMaterial;
      const rep = rMat.fragmentShader.replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `vec4 distortUv = vUv;
         distortUv.xy += vec2( sin( vUv.x * 130.0 + uTime * 1.5 ) + sin( vUv.y * 170.0 - uTime * 1.2 ), cos( vUv.y * 160.0 - uTime * 1.4 ) ) * distortUv.w * 0.0035;
         vec4 base = texture2DProj( tDiffuse, distortUv );`,
      );
      if (rep !== rMat.fragmentShader) {
        rMat.fragmentShader = rep.replace('uniform vec3 color;', 'uniform vec3 color;\nuniform float uTime;');
        rMat.uniforms.uTime = { value: 0 };
        waterTimeUniform = rMat.uniforms.uTime;
        rMat.needsUpdate = true;
      }
      refl.rotation.x = -Math.PI / 2;
      refl.scale.set(1.5, 0.95, 1);
      refl.position.set(lakeX, lakeY, lakeZ);
      group.add(refl);
      waterReflector = refl;
    }
    const ripMesh = new THREE.Mesh(
      new THREE.CircleGeometry(30, 36),
      new THREE.MeshBasicMaterial({ map: rippleTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ripMesh.rotation.x = -Math.PI / 2;
    ripMesh.scale.set(1.5, 0.95, 1);
    ripMesh.position.set(lakeX, lakeY + 0.04, lakeZ);
    group.add(ripMesh);

    // shoreline pebble ring
    const bank = new THREE.Mesh(
      new THREE.RingGeometry(28.5, 34.5, 36),
      new THREE.MeshStandardMaterial({ color: 0x5c5548, roughness: 0.92 }),
    );
    bank.rotation.x = -Math.PI / 2;
    bank.scale.set(1.5, 0.95, 1);
    bank.position.set(lakeX, lakeY - 0.05, lakeZ);
    bank.receiveShadow = true;
    group.add(bank);
  }

  // 3. Second tree species: broadleaf/birch using branching trunk + alpha-cutout leaf cards with wind sway
  {
    const leafCv = document.createElement('canvas'); leafCv.width = leafCv.height = 128;
    const lc = leafCv.getContext('2d')!;
    lc.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 38; i++) {
      const lx = 24 + Math.random() * 80;
      const ly = 20 + Math.random() * 88;
      const r = 8 + Math.random() * 14;
      const gr = 92 + Math.floor(Math.random() * 68);
      lc.fillStyle = `rgba(${Math.floor(gr * 0.56)},${gr + 22},${Math.floor(gr * 0.34)},0.96)`;
      lc.beginPath();
      lc.ellipse(lx, ly, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2);
      lc.fill();
    }
    const leafTex = new THREE.CanvasTexture(leafCv);
    leafTex.colorSpace = THREE.SRGBColorSpace;

    // Crossed & tilted leaf card cluster geometry (organic silhouette, zero sphere/cone look!)
    const cards: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const pg = new THREE.PlaneGeometry(3.2, 2.8);
      const a = (i / 9) * Math.PI * 2;
      pg.rotateX((Math.random() - 0.5) * 0.8);
      pg.rotateY(a);
      pg.translate(Math.cos(a) * (0.4 + Math.random() * 0.9), 4.6 + Math.random() * 2.1, Math.sin(a) * (0.4 + Math.random() * 0.9));
      cards.push(pg);
    }
    const crownGeo = mergeGeometries(cards)!;
    const swayTime = { value: 0 };
    swayUniforms.push(swayTime);
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.90,
      emissive: new THREE.Color(0x283610), emissiveIntensity: 0.14, // subtle backlit leaf glow approximation
    });
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSwayTime = swayTime;
      shader.vertexShader = 'uniform float uSwayTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = max(0.0, position.y - 2.2) * 0.085;
         transformed.x += sin(uSwayTime * 1.45 + instanceMatrix[3].x * 0.12 + instanceMatrix[3].z * 0.08) * sway;
         transformed.z += cos(uSwayTime * 1.15 + instanceMatrix[3].z * 0.11) * sway * 0.6;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Sun-backlit leaf translucency approximation (warm green glow on thin edges)
         totalEmissiveRadiance += diffuseColor.rgb * vec3(0.18, 0.28, 0.06);`,
      );
    };

    const trunkBase = new THREE.CylinderGeometry(0.14, 0.28, 4.4, 7);
    trunkBase.translate(0, 2.2, 0);
    const limb1 = new THREE.CylinderGeometry(0.06, 0.13, 2.2, 5);
    limb1.rotateZ(0.55); limb1.translate(-0.7, 4.1, 0.1);
    const limb2 = new THREE.CylinderGeometry(0.06, 0.13, 2.1, 5);
    limb2.rotateZ(-0.5); limb2.rotateY(1.2); limb2.translate(0.5, 4.2, 0.45);
    const trunkGeo = mergeGeometries([trunkBase, limb1, limb2])!;

    const NB = 85;
    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, NB);
    const crowns = new THREE.InstancedMesh(crownGeo, leafMat, NB);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let placed = 0, guard = 0;
    while (placed < NB && guard++ < 3500) {
      const si = Math.floor(rnd() * pts.length);
      const p = pts[si], nv = nor[si];
      const side = rnd() < 0.5 ? -1 : 1;
      const off = side * (16 + rnd() * 58);
      const x = p.x + nv.x * off;
      const z = p.z + nv.z * off;
      if (distToTrack(x, z) < 15.5) continue;
      const gy = groundHeightAt(x, z);
      const s = 0.8 + rnd() * 0.95;
      dummy.position.set(x, gy - 0.12, z);
      dummy.rotation.set((rnd() - 0.5) * 0.08, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.08);
      dummy.scale.set(s, s * (0.88 + rnd() * 0.35), s);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      crowns.setMatrixAt(placed, dummy.matrix);
      // natural forest autumn/summer hue variation
      const hue = rnd() > 0.78 ? 0.09 + rnd() * 0.05 : 0.24 + rnd() * 0.08;
      tint.setHSL(hue, 0.48 + rnd() * 0.2, 0.46 + rnd() * 0.18);
      crowns.setColorAt(placed, tint);
      placed++;
    }
    trunks.count = placed; crowns.count = placed;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.castShadow = true; trunks.receiveShadow = true;
    crowns.castShadow = true; crowns.receiveShadow = true;
    group.add(trunks, crowns);
  }

  // 4. Wildflower patches & fallen leaves along road verges (outside runoff only)
  {
    const fGeo = new THREE.PlaneGeometry(0.45, 0.45);
    fGeo.rotateX(-Math.PI / 2);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    const NF = 220;
    const flowers = new THREE.InstancedMesh(fGeo, fMat, NF);
    const dummy = new THREE.Object3D();
    const fc = new THREE.Color();
    const palette = [0xf5d76e, 0xe87a5d, 0xf2f4f8, 0xb596e8, 0xcd7c32];
    let placed = 0, guard = 0;
    while (placed < NF && guard++ < 2600) {
      const si = Math.floor(rnd() * pts.length);
      const p = pts[si], nv = nor[si];
      const side = rnd() < 0.5 ? -1 : 1;
      const off = side * (9.2 + rnd() * 14);
      const x = p.x + nv.x * off;
      const z = p.z + nv.z * off;
      if (distToTrack(x, z) < 9.0) continue;
      dummy.position.set(x, groundHeightAt(x, z) + 0.08, z);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.6 + rnd() * 0.9);
      dummy.updateMatrix();
      flowers.setMatrixAt(placed, dummy.matrix);
      fc.setHex(palette[placed % palette.length]);
      flowers.setColorAt(placed, fc);
      placed++;
    }
    flowers.count = placed;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    group.add(flowers);
  }

  return { group, swayUniforms, waterReflector, waterFallback, waterTimeUniform, rippleTex };
}

/* ============================== city showcase: detailed buildings, sidewalks, traffic lights, bridge, benches, parked cars ============================== */

export interface CityExtras {
  group: THREE.Group;
  nightMats: THREE.MeshStandardMaterial[];
  beaconMats: THREE.MeshBasicMaterial[];
}

export function buildCityShowcase(
  pts: THREE.Vector3[],
  nor: THREE.Vector3[],
  heading: number[],
  halfWidth: number,
  groundHeightAt: (x: number, z: number) => number,
  distToTrack: (x: number, z: number) => number,
  concreteTex: THREE.Texture | null,
  rnd: () => number,
): CityExtras {
  const group = new THREE.Group();
  const nightMats: THREE.MeshStandardMaterial[] = [];
  const beaconMats: THREE.MeshBasicMaterial[] = [];

  // Create 3 distinct architectural facade textures (warm apartments, cool glass tower, brick mid-rise)
  const makeFacadeTex = (style: 'glass' | 'apt' | 'brick') => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
    const c = cv.getContext('2d')!;
    c.fillStyle = style === 'glass' ? '#131b29' : style === 'brick' ? '#3a2b28' : '#262b34';
    c.fillRect(0, 0, 256, 512);
    const cols = style === 'glass' ? 10 : 6;
    const rows = style === 'glass' ? 22 : 14;
    const cw = 256 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) for (let cl = 0; cl < cols; cl++) {
      const x = cl * cw + 4, y = r * rh + 4, ww = cw - 8, wh = rh - 8;
      const lit = rnd();
      if (lit > 0.72) c.fillStyle = style === 'glass' ? '#b8dcff' : '#ffd58c';
      else if (lit > 0.56) c.fillStyle = style === 'glass' ? '#7aa4d6' : '#ffe4a8';
      else if (lit > 0.4) c.fillStyle = '#2c394d';
      else c.fillStyle = '#141a24';
      c.fillRect(x, y, ww, wh);
      // subtle mullion line
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.fillRect(x + ww * 0.5, y, 1.5, wh);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  const styles: ('glass' | 'apt' | 'brick')[] = ['glass', 'apt', 'brick'];
  const facadeMats = styles.map(s => {
    const t = makeFacadeTex(s);
    const m = new THREE.MeshStandardMaterial({
      map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.75,
      roughness: s === 'glass' ? 0.25 : 0.78, metalness: s === 'glass' ? 0.55 : 0.08,
    });
    nightMats.push(m);
    return m;
  });

  const roofUnitMat = new THREE.MeshStandardMaterial({ color: 0x383f4a, roughness: 0.7, metalness: 0.35 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.75 });
  const shopColors = [0xff7a33, 0x37d5ff, 0xffd24d, 0x2ee66b, 0xff4d88];
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2828 });
  beaconMats.push(beaconMat);

  // Detailed hero buildings flanking the city street & inner blocks (varied heights, setbacks, balconies, shopfronts, rooftops!)
  const placedBoxes: { x: number; z: number; r: number }[] = [];
  const addDetailedBuilding = (x: number, z: number, yaw: number, w: number, d: number, h: number, sIdx: number, isHero: boolean) => {
    const gy = groundHeightAt(x, z);
    const bg = new THREE.Group();
    bg.position.set(x, gy - 0.1, z);
    bg.rotation.y = yaw;

    // Ground floor shopfront podium
    const podiumH = 4.2;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, podiumH, d + 0.6), new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.85 }));
    podium.position.y = podiumH * 0.5;
    podium.castShadow = true; podium.receiveShadow = true;
    bg.add(podium);

    // Lit shopfront awning strip
    if (isHero) {
      const awCol = shopColors[Math.floor(rnd() * shopColors.length)];
      const awMat = new THREE.MeshStandardMaterial({ color: awCol, emissive: awCol, emissiveIntensity: 1.0, roughness: 0.4 });
      nightMats.push(awMat);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.35, 1.4), awMat);
      awning.position.set(0, 3.25, d * 0.5 + 0.8);
      bg.add(awning);
    }

    // Main tower shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats[sIdx]);
    shaft.position.y = podiumH + h * 0.5;
    shaft.castShadow = isHero; shaft.receiveShadow = true;
    bg.add(shaft);

    // Stepped upper setback on taller towers
    let topY = podiumH + h;
    if (h > 22) {
      const sh = h * 0.28;
      const setback = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, sh, d * 0.72), facadeMats[(sIdx + 1) % 3]);
      setback.position.y = topY + sh * 0.5;
      bg.add(setback);
      topY += sh;
    }

    // Projecting balconies on hero residential buildings
    if (isHero && sIdx !== 0) {
      const floors = Math.min(6, Math.floor(h / 4.2));
      for (let f = 1; f <= floors; f++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.28, 1.1), balconyMat);
        bal.position.set((f % 2 === 0 ? -1 : 1) * w * 0.2, podiumH + f * 4.0, d * 0.5 + 0.5);
        bg.add(bal);
      }
    }

    // Rooftop details: parapet, HVAC units, antenna + aviation beacon
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.8, d * 0.78), roofUnitMat);
    parapet.position.y = topY + 0.3;
    bg.add(parapet);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.8), roofUnitMat);
    hvac.position.set(-w * 0.16, topY + 0.85, 0);
    bg.add(hvac);

    if (h > 28) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 7.5, 5), roofUnitMat);
      ant.position.set(w * 0.18, topY + 3.9, 0);
      bg.add(ant);
      const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), beaconMat);
      bcn.position.set(w * 0.18, topY + 7.75, 0);
      bg.add(bcn);
    }

    group.add(bg);
    placedBoxes.push({ x, z, r: Math.max(w, d) * 0.55 });
  };

  // Hero street corridor lined closely on both sides near start & first sweep
  for (let i = 0; i < pts.length; i += Math.max(12, Math.floor(pts.length / 40))) {
    const p = pts[i], nv = nor[i];
    for (const side of [-1, 1]) {
      const off = halfWidth + 19.5 + rnd() * 6;
      const x = p.x + nv.x * side * off;
      const z = p.z + nv.z * side * off;
      if (distToTrack(x, z) < halfWidth + 15) continue;
      if (placedBoxes.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 7)) continue;
      const w = 11 + rnd() * 8;
      const d = 10 + rnd() * 7;
      const h = 16 + rnd() * 44;
      const yaw = heading[i] + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      addDetailedBuilding(x, z, yaw, w, d, h, Math.floor(rnd() * 3), true);
    }
  }

  // Pedestrian / neon overpass bridge across the city street
  {
    const bi = Math.floor(pts.length * 0.045);
    const p = pts[bi];
    const br = new THREE.Group();
    br.position.set(p.x, p.y, p.z);
    br.rotation.y = heading[bi];
    const span = halfWidth * 2 + 12;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 0.9, 4.2), roofUnitMat);
    deck.position.y = 7.6; deck.castShadow = true; br.add(deck);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8cc9ff, transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.6 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(span, 1.4, 0.18), railMat);
    railL.position.set(0, 8.75, 1.95); br.add(railL);
    const railR = railL.clone(); railR.position.z = -1.95; br.add(railR);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(span, 0.35, 4.8), roofUnitMat);
    roof.position.y = 10.6; br.add(roof);
    const signMat = new THREE.MeshStandardMaterial({ color: 0x37d5ff, emissive: 0x37d5ff, emissiveIntensity: 1.8 });
    nightMats.push(signMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 0.18), signMat);
    sign.position.set(0, 7.6, 2.2); br.add(sign);
    for (const sx of [-span / 2 + 0.8, span / 2 - 0.8]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.2, 2.4), roofUnitMat);
      pier.position.set(sx, 4.1, 0); pier.castShadow = true; br.add(pier);
    }
    group.add(br);
  }

  // Sidewalks, traffic lights, benches, and parked cars off the track
  const swMat = concreteTex
    ? new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.86, color: 0x9aa0a6 })
    : new THREE.MeshStandardMaterial({ color: 0x737982, roughness: 0.88 });
  const parkMatBody = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
  const parkedCols = [0x1f2937, 0x991b1b, 0x1e3a8a, 0xd1d5db, 0x374151, 0x065f46];
  const carBase = new THREE.BoxGeometry(1.85, 0.72, 4.1);
  const carCab = new THREE.BoxGeometry(1.55, 0.56, 2.05);
  carCab.translate(0, 0.6, -0.15);
  const parkedGeo = mergeGeometries([carBase, carCab])!;
  const parkedCount = 16;
  const parked = new THREE.InstancedMesh(parkedGeo, parkMatBody, parkedCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let k = 0; k < parkedCount; k++) {
    const si = Math.floor((k / parkedCount) * pts.length * 0.45) + 14;
    const p = pts[si % pts.length], nv = nor[si % pts.length];
    const side = k % 2 === 0 ? 1 : -1;
    const x = p.x + nv.x * side * (halfWidth + 5.8);
    const z = p.z + nv.z * side * (halfWidth + 5.8);
    dummy.position.set(x, groundHeightAt(x, z) + 0.42, z);
    dummy.rotation.set(0, heading[si % pts.length], 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    parked.setMatrixAt(k, dummy.matrix);
    cTmp.setHex(parkedCols[k % parkedCols.length]);
    parked.setColorAt(k, cTmp);
  }
  if (parked.instanceColor) parked.instanceColor.needsUpdate = true;
  parked.castShadow = true; parked.receiveShadow = true;
  group.add(parked);

  // Sidewalk bench + traffic light gantries along the showcase straight
  for (let k = 0; k < 5; k++) {
    const si = 24 + k * 46;
    const p = pts[si % pts.length], nv = nor[si % pts.length];
    const side = k % 2 === 0 ? 1 : -1;
    const x = p.x + nv.x * side * (halfWidth + 3.6);
    const z = p.z + nv.z * side * (halfWidth + 3.6);
    const gy = groundHeightAt(x, z);
    const tl = new THREE.Group();
    tl.position.set(x, gy, z);
    tl.rotation.y = heading[si % pts.length] + (side > 0 ? Math.PI : 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6), roofUnitMat);
    pole.position.y = 2.6; tl.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.12), roofUnitMat);
    arm.position.set(1.3, 5.1, 0); tl.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.28), new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.7 }));
    head.position.set(2.2, 4.9, 0); tl.add(head);
    const green = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), new THREE.MeshBasicMaterial({ color: k % 3 === 0 ? 0xffaa22 : 0x22ee66 }));
    green.position.set(2.2, 4.68, 0.15); tl.add(green);
    const red = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), new THREE.MeshBasicMaterial({ color: k % 3 === 0 ? 0xff3333 : 0x441111 }));
    red.position.set(2.2, 5.12, 0.15); tl.add(red);
    group.add(tl);

    // concrete bench pad + urban planter with greenery + road-edge drainage grate
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 2.2), swMat);
    bench.position.set(p.x + nv.x * side * (halfWidth + 7.2), gy + 0.25, p.z + nv.z * side * (halfWidth + 7.2));
    bench.rotation.y = heading[si % pts.length];
    group.add(bench);
    const planter = new THREE.Group();
    planter.position.set(p.x + nv.x * side * (halfWidth + 7.2), gy, p.z + nv.z * side * (halfWidth + 7.2));
    planter.rotation.y = heading[si % pts.length];
    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.85), swMat);
    pot.position.set(0, 0.27, 2.1); planter.add(pot);
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0x2d5432, roughness: 0.95 }));
    shrub.scale.set(1.0, 0.85, 1.0); shrub.position.set(0, 0.85, 2.1); planter.add(shrub);
    group.add(planter);
    const drain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.9), new THREE.MeshStandardMaterial({ color: 0x262b33, metalness: 0.65, roughness: 0.55 }));
    drain.position.set(p.x + nv.x * side * (halfWidth - 0.35), p.y + 0.015, p.z + nv.z * side * (halfWidth - 0.35));
    drain.rotation.y = heading[si % pts.length];
    group.add(drain);
  }

  return { group, nightMats, beaconMats };
}

/* ============================== color grading presets + subtle radial speed blur ============================== */

export interface ColorGradePreset {
  contrast: number;
  saturation: number;
  tint: [number, number, number];
  vignette: number;
  lift: number;
}

export const COLOR_GRADE_PRESETS: Record<'daylight' | 'overcast' | 'sunset' | 'night' | 'wetNight' | 'cinematic', ColorGradePreset> = {
  daylight:  { contrast: 1.03, saturation: 1.03, tint: [1.01, 1.0, 0.99],  vignette: 0.15, lift: 0.0 },
  overcast:  { contrast: 0.97, saturation: 0.92, tint: [0.97, 0.99, 1.02], vignette: 0.18, lift: 0.008 },
  sunset:    { contrast: 1.04, saturation: 1.06, tint: [1.04, 0.99, 0.95], vignette: 0.20, lift: -0.002 },
  night:     { contrast: 1.05, saturation: 1.01, tint: [0.95, 0.98, 1.05], vignette: 0.26, lift: -0.004 },
  wetNight:  { contrast: 1.07, saturation: 1.04, tint: [0.93, 0.98, 1.07], vignette: 0.28, lift: -0.003 },
  cinematic: { contrast: 1.09, saturation: 1.05, tint: [1.02, 1.0, 0.98],  vignette: 0.30, lift: -0.004 },
};

export const SpeedBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uStrength: { value: 0.0 },
    uMenuDof: { value: 0.0 },
    uContrast: { value: 1.03 },
    uSaturation: { value: 1.03 },
    uTint: { value: new THREE.Vector3(1.01, 1.0, 0.99) },
    uVignette: { value: 0.15 },
    uLift: { value: 0.0 },
    uTime: { value: 0.0 },
    uHazeUv: { value: new THREE.Vector2(0.5, 0.5) },
    uHazeAmt: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uMenuDof;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uTint;
    uniform float uVignette;
    uniform float uLift;
    uniform float uTime;
    uniform vec2 uHazeUv;
    uniform float uHazeAmt;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      // Localized heat haze distortion behind exhausts / fire (0 cost when inactive)
      if (uHazeAmt > 0.001) {
        float hd = length((uv - uHazeUv) * vec2(1.0, 1.4));
        float hMask = smoothstep(0.16, 0.02, hd) * uHazeAmt;
        uv.x += sin(uv.y * 110.0 - uTime * 22.0) * 0.0045 * hMask;
        uv.y += cos(uv.x * 95.0 - uTime * 18.0) * 0.0030 * hMask;
      }
      vec2 dir = uv - vec2(0.5);
      float dist = length(dir);
      vec4 col;
      // Combined speed blur (racing) or subtle edge DOF separation (garage/showroom only!)
      float eff = max(uStrength * smoothstep(0.18, 0.74, dist), uMenuDof * smoothstep(0.24, 0.80, dist));
      if (eff <= 0.001) {
        col = texture2D(tDiffuse, uv);
      } else {
        col = texture2D(tDiffuse, uv) * 0.28;
        col += texture2D(tDiffuse, uv - dir * eff * 0.032) * 0.22;
        col += texture2D(tDiffuse, uv - dir * eff * 0.064) * 0.20;
        col += texture2D(tDiffuse, uv + dir * eff * 0.022) * 0.16;
        col += texture2D(tDiffuse, uv - dir * eff * 0.092) * 0.14;
      }
      // Professional color grading: lift, contrast, saturation, color temperature tint
      vec3 rgb = col.rgb + vec3(uLift);
      rgb = (rgb - 0.5) * uContrast + 0.5;
      float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
      rgb = mix(vec3(luma), rgb, uSaturation);
      rgb *= uTint;
      // Subtle optical vignette
      float vig = 1.0 - smoothstep(0.42, 0.92, dist) * uVignette;
      rgb *= vig;
      gl_FragColor = vec4(max(rgb, 0.0), col.a);
    }
  `,
};

/** Soft volumetric-style projector headlight beam cone (additive, depth-tested, smooth falloff). */
export function createVolumetricBeamCone(length = 26, radius = 3.2): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, length, 24, 1, true);
  // Orient apex at origin extending forward along +Z
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xeef4ff) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        // vUv.y = 1 at apex (lens), 0 at far end of beam
        float along = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float edge = pow(abs(dot(vNormalV, vViewDir)), 1.6);
        float alpha = along * edge * uOpacity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  mesh.userData.isVolBeam = true;
  return mesh;
}
