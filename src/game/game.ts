import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  CARS, CAR_ORDER, PAINTS, ENVS, buildScene, disposeScene, setCarPaint,
  ParticleSystem, clamp, lerp, wrapAngle, mulberry32, buildEnvironmentScene, addFresnelRim, makeRockGeometry, rockMaterial, TyreTracks, flameMatBack, flameMatUp, realTextures, realRockTemplates, buildGlbCar, applyCarPaintFinish, markSharedTemplate, realCarTemplates, CAR_GLB_PATHS, realTreeTemplate, realBushTemplate, realFernTemplate, WHEEL_STYLES,
  type CarId, type CarSpec, type EnvId, type SceneContext, type CarVisual, type TrackData,
} from './world';
import { AudioEngine } from './audio';
import { WEATHER_ORDER, WEATHER_PRESETS, COLOR_GRADE_PRESETS, applyWeatherToSky, createVolumetricBeamCone, SpeedBlurShader, type WeatherId, type WeatherPreset } from './realism';
import { STORE_CATEGORIES, COSMETIC_CATALOG, CAR_PRICES, DEFAULT_COSMETICS, type StoreCategory, type CosmeticsSave, type CosmeticItem } from './storeData';

/* ============================== config data ============================== */

type DriverStyle = 'aggressive' | 'careful' | 'balanced';
interface AiDef { name: string; style: DriverStyle; car: CarId; color: number; css: string; skillVar: number; defend?: boolean }
const AI_DEFS: AiDef[] = [
  { name: 'V. Kovac', style: 'aggressive', car: 'muscle', color: 0xd95d14, css: '#ff8a2a', skillVar: 1.0 },
  { name: 'M. Tanaka', style: 'careful', car: 'sports', color: 0x1c5fd6, css: '#5aa2ff', skillVar: 0.99 },
  { name: 'J. Reyes', style: 'balanced', car: 'sports', color: 0xe3a008, css: '#ffd24d', skillVar: 1.0 },
  { name: 'S. Dubois', style: 'aggressive', car: 'formula', color: 0x8f1d8f, css: '#e07be0', skillVar: 0.9 },
  { name: 'L. Hansen', style: 'careful', car: 'truck', color: 0xd9dde2, css: '#cfd6de', skillVar: 0.98 },
  { name: 'R. Okafor', style: 'balanced', car: 'muscle', color: 0x1e7a46, css: '#3ddc84', skillVar: 0.99, defend: true },
  { name: 'T. Lindqvist', style: 'aggressive', car: 'sports', color: 0x7fb8c9, css: '#9fd8e8', skillVar: 0.94 },
];

/* ============================== engine builder / store ============================== */

interface PartMods { top: number; acc: number; brk: number; grip: number; turn: number; heat: number }
const PM = (m: Partial<PartMods>): PartMods => ({ top: 1, acc: 1, brk: 1, grip: 1, turn: 1, heat: 0, ...m });
interface PartOption { name: string; price: number; blurb: string; mods: PartMods }
interface PartSlot { id: string; name: string; options: PartOption[] }
const PART_SLOTS: PartSlot[] = [
  { id: 'block', name: 'Engine Block', options: [
    { name: 'Stock I4', price: 0, blurb: 'Factory four-cylinder.', mods: PM({}) },
    { name: 'V8 Swap', price: 1200, blurb: 'Big bent-eight torque.', mods: PM({ top: 1.06, acc: 1.12, heat: 6 }) },
    { name: 'V12', price: 2600, blurb: 'Smooth twelve-cylinder scream.', mods: PM({ top: 1.11, acc: 1.24, heat: 11 }) },
    { name: 'W16 Hyper', price: 4200, blurb: 'Excessive in every direction.', mods: PM({ top: 1.16, acc: 1.38, heat: 17 }) },
  ]},
  { id: 'pistons', name: 'Pistons', options: [
    { name: 'Cast Pistons', price: 0, blurb: 'Stock internals.', mods: PM({}) },
    { name: 'Forged Pistons', price: 700, blurb: 'Stronger under boost.', mods: PM({ acc: 1.04, heat: 2 }) },
    { name: 'Racing Pistons', price: 1600, blurb: 'Lightweight high-rev set.', mods: PM({ acc: 1.08, top: 1.02, heat: 4 }) },
    { name: 'Billet Pistons', price: 3000, blurb: 'Machined from solid.', mods: PM({ acc: 1.12, top: 1.04, heat: 6 }) },
  ]},
  { id: 'turbo', name: 'Turbo', options: [
    { name: 'Naturally Aspirated', price: 0, blurb: 'Throttle response, no lag.', mods: PM({}) },
    { name: 'Single Turbo', price: 1100, blurb: 'A healthy shove of boost.', mods: PM({ acc: 1.1, top: 1.05, heat: 7 }) },
    { name: 'Twin Turbo', price: 2300, blurb: 'Boost everywhere.', mods: PM({ acc: 1.18, top: 1.09, heat: 12 }) },
    { name: 'Big Turbo', price: 3800, blurb: 'Violent top-end charge.', mods: PM({ acc: 1.26, top: 1.13, heat: 18 }) },
  ]},
  { id: 'intake', name: 'Intake', options: [
    { name: 'Stock Airbox', price: 0, blurb: 'Quiet and restrictive.', mods: PM({}) },
    { name: 'Sport Filter', price: 400, blurb: 'Easy first breath.', mods: PM({ acc: 1.02 }) },
    { name: 'Carbon Intake', price: 1200, blurb: 'Cold air, less drag.', mods: PM({ acc: 1.05, top: 1.02, heat: 1 }) },
    { name: 'Race Plenum', price: 2400, blurb: 'Maximum airflow.', mods: PM({ acc: 1.08, top: 1.04, heat: 2 }) },
  ]},
  { id: 'exhaust', name: 'Exhaust', options: [
    { name: 'Stock Exhaust', price: 0, blurb: 'Silent and choked.', mods: PM({}) },
    { name: 'Cat-Back', price: 800, blurb: 'Frees up the tailpipe.', mods: PM({ acc: 1.03, heat: 2 }) },
    { name: 'Titanium Exhaust', price: 1800, blurb: 'Lightweight and loud.', mods: PM({ acc: 1.06, top: 1.02, heat: 4 }) },
    { name: 'Straight Pipe', price: 3200, blurb: 'No restrictions, no apologies.', mods: PM({ acc: 1.09, top: 1.04, heat: 6 }) },
  ]},
  { id: 'cooling', name: 'Cooling', options: [
    { name: 'Stock Cooling', price: 0, blurb: 'Adequate on the street.', mods: PM({ heat: -2 }) },
    { name: 'Upgraded Radiator', price: 600, blurb: 'Bigger core, calmer temps.', mods: PM({ heat: -5 }) },
    { name: 'Race Cooler Kit', price: 1400, blurb: 'Oil + coolant race package.', mods: PM({ heat: -9 }) },
    { name: 'Aero Cooling', price: 2600, blurb: 'Ducted aero cooling pack.', mods: PM({ heat: -14 }) },
  ]},
  { id: 'ecu', name: 'ECU Tune', options: [
    { name: 'Stock ECU', price: 0, blurb: 'Factory emissions map.', mods: PM({}) },
    { name: 'Stage 1 Tune', price: 900, blurb: 'A safe flash-and-go gain.', mods: PM({ acc: 1.06, top: 1.03, heat: 4 }) },
    { name: 'Stage 2 Tune', price: 1900, blurb: 'Boost and timing opened up.', mods: PM({ acc: 1.11, top: 1.06, heat: 8 }) },
    { name: 'Race Map', price: 3400, blurb: 'Everything the engine has.', mods: PM({ acc: 1.16, top: 1.09, heat: 12 }) },
  ]},
  { id: 'gearbox', name: 'Gearbox', options: [
    { name: '6-Speed Auto', price: 0, blurb: 'Lazy shifts.', mods: PM({}) },
    { name: 'Manual 6-Speed', price: 700, blurb: 'Sharper response.', mods: PM({ turn: 1.03 }) },
    { name: '8-Speed DCT', price: 1700, blurb: 'Blink-fast shifts.', mods: PM({ acc: 1.05, turn: 1.05 }) },
    { name: 'Sequential Race', price: 3000, blurb: 'Motorsport paddle box.', mods: PM({ acc: 1.09, turn: 1.08, brk: 1.03 }) },
  ]},
  { id: 'tyres', name: 'Tyres', options: [
    { name: 'Road Tyres', price: 0, blurb: 'All-season compromise.', mods: PM({}) },
    { name: 'Sport Tyres', price: 550, blurb: 'Stickier compound.', mods: PM({ grip: 1.06 }) },
    { name: 'Semi-Slicks', price: 1400, blurb: 'Track-day favourites.', mods: PM({ grip: 1.12, brk: 1.05 }) },
    { name: 'Slicks', price: 2600, blurb: 'Maximum dry grip (careful in rain).', mods: PM({ grip: 1.19, brk: 1.09, turn: 1.03 }) },
  ]},
  { id: 'nitro', name: 'Nitro', options: [
    { name: 'No Nitro', price: 0, blurb: 'Pure engine only.', mods: PM({}) },
    { name: '50hp Kit', price: 800, blurb: 'A modest squeeze.', mods: PM({ top: 1.03, acc: 1.05 }) },
    { name: '100hp Kit', price: 1700, blurb: 'Serious extra shove.', mods: PM({ top: 1.06, acc: 1.09 }) },
    { name: '150hp Kit', price: 2900, blurb: 'Hold on tight.', mods: PM({ top: 1.09, acc: 1.13 }) },
  ]},
];
function partTierUnlockLevel(tier: number): number { return tier >= 3 ? 7 : tier === 2 ? 4 : 1; }
function effectiveSpec(base: CarSpec, build: Record<string, number>): CarSpec {
  const s: CarSpec = { ...base };
  let heat = 0;
  for (const slot of PART_SLOTS) {
    const t = clamp(build[slot.id] || 0, 0, 3);
    const m = slot.options[t].mods;
    s.maxSpeed *= m.top; s.accel *= m.acc; s.brake *= m.brk; s.grip *= m.grip; s.turnRate *= m.turn;
    heat += m.heat;
  }
  s.heatGen = Math.max(0, heat);
  s.coolRate = 9 + (build['cooling'] || 0) * 3;
  return s;
}
function displayStats(spec: CarSpec) {
  return {
    top: Math.round(spec.maxSpeed * 3.6),
    accel: Math.round(spec.accel * 2.2),
    handling: Math.round(clamp(spec.grip * 7 + spec.turnRate * 22, 0, 160)),
    brake: Math.round(spec.brake * 2.2),
    heat: Math.round(spec.heatGen || 0),
  };
}
interface TaskDef { id: string; name: string; desc: string; reward: number; check: (s: SaveData) => boolean }
const TASKS: TaskDef[] = [
  { id: 'rookie', name: 'First Finish', desc: 'Finish any race', reward: 150, check: s => s.stats.races >= 1 },
  { id: 'winner', name: 'Race Winner', desc: 'Win a race outright', reward: 300, check: s => s.stats.wins >= 1 },
  { id: 'clean3', name: 'Clean Streak', desc: 'Complete 3 clean laps', reward: 250, check: s => s.stats.cleanLaps >= 3 },
  { id: 'drift5000', name: 'Drift Score', desc: 'Score 5,000 lifetime drift points', reward: 250, check: s => s.stats.driftScore >= 5000 },
  { id: 'bigair', name: 'Big Air', desc: 'Jump the lake ramp', reward: 200, check: s => s.stats.jumps >= 1 },
  { id: 'halfway', name: 'Halfway Hero', desc: 'Reach Level 5', reward: 300, check: s => s.unlockedLevel >= 5 },
];

const LEVEL_NAMES: Record<EnvId, string[]> = {
  city: ['Neon Streets GP', 'Downtown Rush', 'Midnight Circuit', 'Harbour Lights GP'],
  desert: ['Dune Highway Sprint', 'Sunset Strip GP', 'Mesa Runner', 'Sirocco Highway'],
  mountain: ['Alpine Pass Trial', 'Serpentine Climb', 'Summit GP', 'Eagle Ridge Pass'],
};
interface LevelCfg { n: number; name: string; track: EnvId; laps: number; aiSkill: number; traffic: number; obstacleGroups: number; }
function levelConfig(n: number): LevelCfg {
  const tracks: EnvId[] = ['city', 'desert', 'mountain'];
  const track = tracks[(n - 1) % 3];
  const idx = Math.floor((n - 1) / 3);
  const laps = n <= 2 ? 2 : track === 'mountain' && n >= 7 ? 2 : 3;
  return {
    n, track, laps,
    name: LEVEL_NAMES[track][idx],
    aiSkill: 0.78 + (n - 1) * 0.02,
    traffic: track === 'city' ? Math.min(3 + Math.floor(n / 2), 7) : track === 'desert' ? Math.min(2 + Math.floor(n / 3), 6) : Math.min(1 + Math.floor(n / 3), 5),
    obstacleGroups: 5 + n,
  };
}

interface AchievementDef { id: string; name: string; desc: string; }
const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-race', name: 'Green Light', desc: 'Finish your first race.' },
  { id: 'first-win', name: 'First Victory', desc: 'Win a race outright.' },
  { id: 'clean-lap', name: 'Clean Lap', desc: 'Complete a full lap with no collisions and no damage.' },
  { id: 'clean-race', name: 'Untouchable', desc: 'Finish a race without taking any damage.' },
  { id: 'drift-3', name: 'Sideways', desc: 'Hold a single drift for 3 seconds.' },
  { id: 'drift-10', name: 'Drift Royalty', desc: 'Hold a single drift for 10 seconds.' },
  { id: 'speed-200', name: '200 Club', desc: 'Reach 200 km/h.' },
  { id: 'nitro-5', name: 'Nitro Rush', desc: 'Burn nitro for a cumulative 5 seconds in one race.' },
  { id: 'overtake-5', name: 'Slipstream', desc: 'Gain 5 positions in a single race.' },
  { id: 'level-5', name: 'Halfway Hero', desc: 'Unlock Level 5.' },
  { id: 'champion', name: 'Apex Champion', desc: 'Win Level 10. The hardest trophy in the game.' },
];

/* ============================== save ============================== */

type Quality = 'low' | 'medium' | 'high' | 'ultra';
interface SaveData {
  version: number; unlockedLevel: number;
  completed: Record<number, { stars: number; bestPos: number; bestTime: number }>;
  achievements: string[]; carId: CarId; color: number; level: number; muted: boolean;
  quality: Quality;
  weather: WeatherId;
  speedUnit: 'kmh' | 'mph';
  camShake: 'normal' | 'reduced' | 'off';
  steerSens: number;
  coins: number; xp: number; champPoints: number;
  ownedParts: Record<string, number>; build: Record<string, number>;
  ownedCars: CarId[]; ownedCosmetics: string[]; cosmetics: CosmeticsSave;
  wheelStyle: number; wheelColor: number; claimedTasks: string[]; tutorialDone: boolean;
  stats: { wins: number; races: number; topSpeed: number; maxDrift: number; driftScore: number; jumps: number; cleanLaps: number };
}
const SAVE_KEY = 'apex-gp-save-v1';
function defaultSave(): SaveData {
  return {
    version: 1, unlockedLevel: 1, completed: {}, achievements: [], carId: 'sports', color: PAINTS[0].color,
    level: 1, muted: false, quality: 'high', weather: 'auto', speedUnit: 'kmh', camShake: 'normal', steerSens: 1.0, coins: 600, xp: 0, champPoints: 0, ownedParts: {}, build: {},
    ownedCars: ['sports'], ownedCosmetics: [], cosmetics: { ...DEFAULT_COSMETICS },
    wheelStyle: 0, wheelColor: 0xffffff, claimedTasks: [], tutorialDone: false,
    stats: { wins: 0, races: 0, topSpeed: 0, maxDrift: 0, driftScore: 0, jumps: 0, cleanLaps: 0 },
  };
}
function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const d = defaultSave();
    const quality: Quality = parsed.quality === 'low' || parsed.quality === 'medium' || parsed.quality === 'high' || parsed.quality === 'ultra' ? parsed.quality : 'high';
    const weather: WeatherId = WEATHER_ORDER.includes(parsed.weather as WeatherId) ? (parsed.weather as WeatherId) : 'auto';
    const ul = typeof parsed.unlockedLevel === 'number' ? parsed.unlockedLevel : 1;
    const defaultOwnedCars = CAR_ORDER.filter(id => CARS[id].unlockLevel <= Math.max(0, ul - 1));
    const ownedCars = Array.from(new Set([...defaultOwnedCars, ...(Array.isArray(parsed.ownedCars) ? parsed.ownedCars : [])])) as CarId[];
    if (!ownedCars.includes('sports')) ownedCars.unshift('sports');
    const speedUnit: 'kmh' | 'mph' = parsed.speedUnit === 'mph' ? 'mph' : 'kmh';
    const camShake: 'normal' | 'reduced' | 'off' = parsed.camShake === 'reduced' || parsed.camShake === 'off' ? parsed.camShake : 'normal';
    const steerSens = typeof parsed.steerSens === 'number' && Number.isFinite(parsed.steerSens) ? clamp(parsed.steerSens, 0.6, 1.4) : 1.0;
    return {
      ...d, ...parsed, quality, weather, speedUnit, camShake, steerSens,
      completed: parsed.completed ?? {}, achievements: parsed.achievements ?? [],
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 600,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      champPoints: typeof parsed.champPoints === 'number' && Number.isFinite(parsed.champPoints) ? Math.max(0, Math.floor(parsed.champPoints)) : 0,
      ownedParts: parsed.ownedParts ?? {}, build: parsed.build ?? {},
      ownedCars,
      ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : [],
      cosmetics: { ...DEFAULT_COSMETICS, ...(parsed.cosmetics ?? {}) },
      wheelStyle: clamp(typeof parsed.wheelStyle === 'number' ? parsed.wheelStyle : 0, 0, 3),
      wheelColor: typeof parsed.wheelColor === 'number' ? parsed.wheelColor : 0xffffff,
      claimedTasks: parsed.claimedTasks ?? [], tutorialDone: !!parsed.tutorialDone,
      stats: { ...d.stats, ...(parsed.stats ?? {}) },
    };
  } catch { return defaultSave(); }
}

/* ============================== race types ============================== */

interface RaceInput { throttle: number; brake: number; steer: number; handbrake: boolean; nitro: boolean; }
const zeroInput = (): RaceInput => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false });

interface Obstacle { pos: THREE.Vector3; radius: number; damageMul: number; idx: number; lat: number; }
interface OilSpill { pos: THREE.Vector3; radius: number; idx: number; lat: number; }
interface TrafficCar { vis: CarVisual; spec: CarSpec; idxF: number; lane: number; speed: number; pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; seed: number; }

interface Racer {
  name: string; isPlayer: boolean; spec: CarSpec; vis: CarVisual;
  style: DriverStyle | 'player'; cssColor: string;
  pos: THREE.Vector3; vel: THREE.Vector3; yaw: number;
  vf: number; vr: number; yawRate: number; longAccel: number;
  steerAngle: number; steerSmooth: number;
  lastIdx: number; cum: number; lat: number; onRoad: boolean; onShoulder: boolean; groundY: number; visY: number; slope: number; oilT: number;
  damage: number; collisionsLap: number; damageAtLapStart: number; collisionsTotal: number;
  lapStart: number | null; lastLap: number | null; bestLap: number | null; lapsDone: number; nextBoundary: number;
  finished: boolean; finishTime: number; position: number;
  nitro: number; nitroActive: boolean;
  drifting: boolean; driftTime: number; driftChain: number;
  // AI
  skill: number; topSpeedMul: number; accelMul: number;
  desiredLat: number; mistakeT: number; mistakeUntil: number; mistakeLane: number;
  stuckT: number; reverseUntil: number; driftSkillT: number; handbrakeUntil: number; nitroUntil: number; aiTimer: number;
  // fx
  smokeAcc: number; exhaustAcc: number; dustAcc: number; brakeAcc: number; flameAcc: number; damageAcc: number; sandAcc: number;
  bodyRoll: number; bodyPitch: number; brakeVis: number; lastHitT: number; wrongT: number; seed: number;
  input: RaceInput; aiInputObj: RaceInput;
  // upgrade run: heat heat-soak, airborne jumps, water, defender behaviour
  heat: number; airborne: boolean; airY: number; vy: number; splashed: boolean;
  inWater: boolean; wasInWater: boolean; defend: boolean;
  fireLight?: THREE.PointLight;
}

const CAR_DIMS: Record<CarId, { len: number; wid: number }> = {
  sports: { len: 4.6, wid: 1.95 }, muscle: { len: 5.0, wid: 2.05 }, truck: { len: 5.3, wid: 2.15 }, formula: { len: 5.3, wid: 2.1 },
};
const PLAYER_SLOT = 5;
const PLAYER_GRID_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];

function fmtTime(s: number | null): string {
  if (s === null || !isFinite(s)) return '--:--.---';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return `${String(m).padStart(2, '0')}:${sec.toFixed(3).padStart(6, '0')}`;
}
function ordinal(n: number) { return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`; }
function starsHtml(n: number) { return `<span class="stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`; }
function carUnlocked(save: SaveData, id: CarId): boolean {
  const need = CARS[id].unlockLevel;
  return need === 0 || !!save.completed[need];
}
function hexCss(c: number) { return '#' + c.toString(16).padStart(6, '0'); }

/* ============================== game ============================== */

export class Game {
  private root: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private clockStartMs = 0;
  private envTexByEnv: Partial<Record<EnvId, THREE.Texture>> = {};
  private pmremByWeather: Partial<Record<'forest' | 'cloudy' | 'sunset' | 'night', THREE.Texture>> = {};
  private playerCubeRT: THREE.WebGLCubeRenderTarget | null = null;
  private playerCubeCam: THREE.CubeCamera | null = null;
  private cubeFrameCounter = 0;
  private lastCubePos = new THREE.Vector3(1e9, 0, 0);
  private lastCubeYaw = 0;
  private autoDprStartMs = 0;
  private autoDprFrames = 0;
  private particleRate = 1;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private blurPass: ShaderPass | null = null;
  private hdriTex: THREE.Texture | null = null;
  private activePreset: WeatherPreset = WEATHER_PRESETS.sunny;
  private tutTimeouts: number[] = [];
  private stuckPlayerT = 0;
  private lastGear = '';
  private tracks: TyreTracks | null = null;
  private trackAcc = 0;
  private ctx: SceneContext | null = null;
  private save: SaveData;
  private audio = new AudioEngine();

  private mode: 'menu' | 'race' = 'menu';
  private screen: 'menu' | 'garage' | 'levels' | 'ach' | 'help' | 'settings' | 'pause' | 'results' | 'store' | 'builder' | 'none' = 'menu';
  private paused = false;

  private racers: Racer[] = [];
  private player: Racer | null = null;
  private traffic: TrafficCar[] = [];
  private obstacles: Obstacle[] = [];
  private oils: OilSpill[] = [];
  private constructionMat: THREE.MeshStandardMaterial | null = null;
  private smoke: ParticleSystem | null = null;
  private sparks: ParticleSystem | null = null;

  private raceCfg: LevelCfg | null = null;
  private raceState: 'countdown' | 'running' | 'finished' = 'countdown';
  private countdownT = 0; private lastBeep = 99;
  private raceTime = 0;
  private finishDelay = 0; private resultsDone = false;
  private newAchievements: string[] = [];
  private newUnlockNotes: string[] = [];

  private keys = new Set<string>();
  private touch = { left: false, right: false, gas: false, brake: false, hb: false, nitro: false };
  private previewRenderer: THREE.WebGLRenderer | null = null;
  private previewScene: THREE.Scene | null = null;
  private previewCam: THREE.PerspectiveCamera | null = null;
  private previewTurntable: THREE.Group | null = null;
  private previewCarKey = '';
  private previewAngle = 0.65;
  private previewReady = false;
  private previewGen = 0;
  private selectionGen = 0;
  private previewFrameAcc = 0;
  private storeCategory: StoreCategory = 'cars';
  private storePreviewOverride: { carId?: CarId; color?: number; rimColor?: number; finish?: 'gloss' | 'matte' | 'metallic' } | null = null;
  private underglowLight: THREE.PointLight | null = null;
  private cameraMode = 0;
  private headlightMode: 0 | 1 | 2 = 1; // 0 = Off, 1 = Low Beam, 2 = High Beam
  private hazardOn = false;
  private brakeHeat = 0;
  private camPos = new THREE.Vector3(0, 6, -14);
  private camInit = false;
  private fov = 62;
  private menuAngle = 0.6;
  private previewLevel: number;
  private garageColor: number;

  // race session stats (player)
  private stDriftScore = 0; private stNitroTime = 0; private stOvertakes = 0; private stTopSpeed = 0;
  private stCleanLaps = 0; private stJumps = 0;
  private prevPlayerPos = 6;

  private fpsFrames = 0; private fpsT = 0; private fps = 60;
  private pixelRatioCap = 1.6; private pixelRatio = 1.6;
  private minimapTick = 0;
  private msgToken = 0; private msgUntil = 0;
  private resetArmed = false;
  private timeNow = 0;

  // scratch
  private t1 = new THREE.Vector3(); private t2 = new THREE.Vector3(); private t3 = new THREE.Vector3(); private t4 = new THREE.Vector3();
  private smokeColor = new THREE.Color(0xb8bcc2);
  private dustColor = new THREE.Color(0xc2a173);
  private exhaustColor = new THREE.Color(0x555a60);
  private flameColor = new THREE.Color(0xff8a2a);
  private flameColor2 = new THREE.Color(0x59c8ff);
  private sparkColor = new THREE.Color(0xffc24d);
  private waterSprayColor = new THREE.Color(0xbfe0ea);
  private fireSmokeDark = new THREE.Color(0x262626);
  private fireSmokeMid = new THREE.Color(0x525252);
  private explSparkA = new THREE.Color(0xff9b26);
  private explSparkB = new THREE.Color(0xffe87a);
  private playerSpot: THREE.SpotLight | null = null;
  private playerVolBeams: THREE.Mesh[] = [];
  private sandColor = new THREE.Color(0xcfa96f);

  constructor(root: HTMLElement) {
    this.root = root;
    this.save = loadSave();
    this.previewLevel = clamp(this.save.level || 1, 1, 10);
    this.garageColor = this.save.color;
    this.audio.muted = !!this.save.muted;
    this.buildDOM();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.pixelRatioCap = Math.min(window.devicePixelRatio || 1, 1.75);
    this.pixelRatio = Math.min(this.pixelRatioCap, 1.6);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed in three r188; PCF + radius is used
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    const container = this.root.querySelector('#scene-container')!;
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 2600);
    this.camera.position.set(0, 6, -16);
    this.renderPass = new RenderPass(new THREE.Scene(), this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.24, 0.32, 0.98);
    this.blurPass = new ShaderPass(SpeedBlurShader);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.blurPass);
    this.composer.addPass(new OutputPass());
    // Defer PMREM environment generation until the active environment is actually needed (no 3-scene constructor stall!).
    // Only auto-pick device quality on first run when no saved preference exists yet
    if (!localStorage.getItem(SAVE_KEY)) {
      this.save.quality = this.detectInitialQuality();
    }
    this.applyQuality();
    this.bindUI();
    this.bindKeys();
    this.initMenuPreview();
    window.addEventListener('resize', () => this.onResize());
    this.onResize();
    this.renderAllMenuPanels();
    this.perfLog('constructor init', performance.now());
    void this.init();
    this.renderer.setAnimationLoop(() => this.tick());
    if (new URLSearchParams(window.location.search).has('debug')) {
      (window as unknown as { __apexGame?: Game }).__apexGame = this;
    }
  }

  /* ---------------- DOM ---------------- */

  private buildDOM() {
    this.root.innerHTML = `
    <div id="game">
      <div id="scene-container"></div>
      <div id="vignette"></div>

      <div id="hud" class="hidden">
        <div class="hud-tl">
          <div class="hud-box">
            <div class="hud-label">Position</div>
            <div class="pos-big" id="hud-pos">6<small>/6</small></div>
          </div>
          <div class="hud-box">
            <div class="hud-label">Lap <b id="hud-lap" style="color:#fff;font-size:13px">1/2</b></div>
            <div class="hud-row" style="margin-top:5px"><span>Time <b id="hud-time">00:00.000</b></span><span>Lap <b id="hud-laptime">--:--.---</b></span></div>
            <div class="hud-row" style="margin-top:3px"><span>Best <b id="hud-best">--:--.---</b></span><span>Last <b id="hud-last">--:--.---</b></span></div>
          </div>
        </div>
        <div class="hud-tr">
          <canvas id="minimap" width="336" height="336"></canvas>
          <div class="fps" id="hud-fps">60 FPS</div>
        </div>
        <div class="hud-btns">
          <button class="icon-btn" id="btn-pause" title="Pause (Esc)">&#10073;&#10073;</button>
          <button class="icon-btn" id="btn-sound" title="Sound (M)">&#9834;</button>
          <button class="icon-btn" id="btn-cam" title="Camera (C)" style="font-size:11px;font-weight:800">CAM</button>
        </div>
        <div class="hud-bl">
          <div class="meter" id="damage-meter"><div class="meter-lab"><span>Damage</span><b id="damage-val">0%</b></div><div class="meter-track"><div class="meter-fill" id="damage-fill"></div></div></div>
          <div class="meter" id="heat-meter"><div class="meter-lab"><span>Engine Heat</span><b id="heat-val">0%</b></div><div class="meter-track"><div class="meter-fill" id="heat-fill"></div></div></div>
          <div class="meter" id="nitro-meter"><div class="meter-lab"><span>Nitro [Shift]</span><b id="nitro-val">55%</b></div><div class="meter-track"><div class="meter-fill" id="nitro-fill"></div></div></div>
        </div>
        <div class="hud-br">
          <div><span class="speed-num" id="hud-speed">0</span> <span class="speed-unit" id="hud-unit" style="cursor:pointer" title="Toggle KM/H or MPH (U)">KM/H</span></div>
          <div class="rpmbar"><i id="hud-rpm"></i></div>
          <div class="gear">GEAR <b id="hud-gear">N</b> · <span id="hud-cond" style="font-size:11px;letter-spacing:.08em;color:#93a7bd">SUNNY · LOW</span></div>
        </div>
        <div id="drift-banner"><div class="d1">DRIFT</div><div class="d2" id="drift-score">0</div></div>
        <div id="wrongway" class="hidden">WRONG WAY</div>
        <div id="center-msg" class="hidden"></div>
      </div>

      <div id="touch">
        <div class="touch-cluster">
          <button class="tbtn" data-touch="left">&#9664;</button>
          <button class="tbtn" data-touch="right">&#9654;</button>
        </div>
        <div class="touch-cluster">
          <button class="tbtn" data-touch="hb">DRIFT</button>
          <button class="tbtn" data-touch="nitro">NITRO</button>
          <button class="tbtn" data-touch="brake">BRK</button>
          <button class="tbtn" data-touch="gas">GAS</button>
        </div>
      </div>

      <div id="screen-menu" class="screen">
        <div class="menu-main">
          <div class="menu-left">
            <div class="brand"><div class="logo">APEX<em>GP</em></div><div class="tag">Realistic 3D Racing</div></div>
            <nav class="menu-list" aria-label="Main Menu">
              <button class="menu-row primary-row active" id="btn-continue"><span>Race</span><span class="k">ENTER</span></button>
              <button class="menu-row" id="btn-garage"><span>Garage</span><span class="k">CARS</span></button>
              <button class="menu-row" id="btn-store"><span>Store</span><span class="k" id="coins-label">600c</span></button>
              <button class="menu-row" id="btn-levels"><span>Levels</span><span class="k">10</span></button>
              <button class="menu-row" id="btn-ach"><span>Achievements</span><span class="k" id="ach-count">0/11</span></button>
              <button class="menu-row" id="btn-settings"><span>Settings</span><span class="k">OPT</span></button>
            </nav>
            <div class="menu-stats" id="menu-stats"></div>
          </div>
          <div class="menu-right">
            <div class="selection-card panel" id="menu-summary"></div>
            <div class="car-preview-card" id="menu-car-preview">
              <div id="menu-car-stage"></div>
              <div id="menu-car-name">Apex M4 Comp</div>
              <div id="menu-car-sub">Selected Vehicle</div>
            </div>
          </div>
        </div>
        <div class="menu-foot">
          <div>Progress saves automatically in this browser.</div>
          <div class="controls-hint">
            <span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> drive</span>
            <span><kbd>Space</kbd> drift</span><span><kbd>Shift</kbd> nitro</span><span><kbd>C</kbd> cam</span><span><kbd>L</kbd> lights</span><span><kbd>H</kbd> hazard</span><span><kbd>Esc</kbd> pause</span>
          </div>
        </div>
      </div>

      <div id="screen-settings" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Settings</h2></div>
        <div class="center-wrap"><div class="dialog panel" style="width:min(420px,100%)">
          <div class="sub">Graphics, weather, controls and saved data</div>
          <div class="btn-col">
            <button class="menu-btn" id="btn-quality" style="width:100%">Graphics <span class="k" id="quality-label">High</span></button>
            <button class="menu-btn" id="btn-weather" style="width:100%">Weather <span class="k" id="weather-label">Auto</span></button>
            <button class="menu-btn" id="btn-shake" style="width:100%">Camera Shake <span class="k" id="shake-label">Normal</span></button>
            <button class="menu-btn" id="btn-steer" style="width:100%">Steering Sens <span class="k" id="steer-label">Normal</span></button>
            <button class="menu-btn" id="btn-help" style="width:100%">How to Play <span class="k">CONTROLS</span></button>
            <button class="menu-btn" id="btn-reset-save" style="width:100%;border-color:rgba(255,90,90,.35);color:#ffb3b3">Reset Save <span class="k">ERASE</span></button>
          </div>
        </div></div>
      </div>

      <div id="screen-garage" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Garage</h2><span class="chip" id="garage-car-chip"></span><button class="back-btn" id="btn-garage-builder" style="margin-left:auto">Engine Builder</button></div>
        <div class="garage-stage">
          <div style="width:100%;max-width:1180px">
            <div class="garage-head"><div class="panel"><h3 id="garage-name">Apex M4 Comp</h3><div class="color-row" id="garage-colors"></div><div class="color-row" id="garage-wheels"></div></div></div>
            <div class="car-cards" id="garage-cards" style="margin-top:14px"></div>
            <div id="garage-note" style="text-align:center;font-size:13px;color:#ffb27a;min-height:18px;margin-top:2px"></div>
          </div>
        </div>
      </div>

      <div id="screen-levels" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Level Select</h2><span class="chip hot" id="levels-chip"></span></div>
        <div class="level-scroll"><div class="level-grid" id="levels-grid"></div></div>
        <div class="level-detail"><div class="panel" id="level-detail"></div></div>
      </div>

      <div id="screen-store" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Store</h2><span class="chip hot" id="store-coins"></span><button class="back-btn" id="btn-store-builder" style="margin-left:auto">Engine Builder</button></div>
        <div class="store-shell">
          <aside class="store-cats" id="store-cats"></aside>
          <div class="store-mid">
            <p style="color:#93a7bd;font-size:12px;margin:0 0 10px">Coins come only from racing — no real money. Click <b>Preview</b> to inspect on your car before buying.</p>
            <div class="store-grid" id="store-list"></div>
            <h3 style="font-family:Rajdhani,sans-serif;font-size:20px;letter-spacing:.1em;text-transform:uppercase;margin:20px 0 8px">Tasks (Earn Coins)</h3>
            <div id="tasks-list"></div>
          </div>
          <aside class="store-preview-pane">
            <div id="store-car-stage"></div>
            <div id="store-car-name">Apex M4 Comp</div>
            <div id="store-car-meta">Live 3D Preview</div>
          </aside>
        </div>
      </div>

      <div id="screen-builder" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Engine Builder</h2><span class="chip" id="builder-car"></span><span class="chip hot" id="builder-coins"></span></div>
        <div class="level-scroll">
          <div class="builder-grid">
            <div class="panel" id="builder-stats" style="padding:18px 20px;height:fit-content"></div>
            <div id="builder-list"></div>
          </div>
        </div>
      </div>

      <div id="screen-ach" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>Achievements</h2><span class="chip" id="ach-chip"></span></div>
        <div class="level-scroll"><div class="ach-grid" id="ach-grid"></div></div>
      </div>

      <div id="screen-help" class="screen hidden">
        <div class="topbar"><button class="back-btn" data-back>Back</button><h2>How to Play</h2></div>
        <div class="center-wrap"><div class="help-panel panel">
          <table>
            <tr><td><kbd>W</kbd> <kbd>&uarr;</kbd></td><td>Accelerate</td></tr>
            <tr><td><kbd>S</kbd> <kbd>&darr;</kbd></td><td>Brake / reverse</td></tr>
            <tr><td><kbd>A</kbd> <kbd>D</kbd> <kbd>&larr;</kbd> <kbd>&rarr;</kbd></td><td>Steer</td></tr>
            <tr><td><kbd>Space</kbd></td><td>Handbrake — break the rear loose to drift. Drifting refills nitro.</td></tr>
            <tr><td><kbd>Shift</kbd></td><td>Nitro boost (drains the nitro meter)</td></tr>
            <tr><td><kbd>C</kbd></td><td>Cycle chase / far / hood / cockpit camera</td></tr>
            <tr><td><kbd>L</kbd></td><td>Cycle headlights (Off / Low Beam / High Beam)</td></tr>
            <tr><td><kbd>H</kbd></td><td>Toggle hazard lights</td></tr>
            <tr><td><kbd>R</kbd></td><td>Reset car to the track (small damage penalty)</td></tr>
            <tr><td><kbd>T</kbd></td><td>Instantly restart the race</td></tr>
            <tr><td><kbd>Esc</kbd> / <kbd>P</kbd></td><td>Pause</td></tr>
            <tr><td><kbd>M</kbd></td><td>Mute sound</td></tr>
          </table>
          <p style="color:#93a7bd;font-size:13px;line-height:1.65;margin:18px 0 0">Finish in the top 3 for extra stars. Collisions cause damage and slow the car down — a clean lap earns an achievement. Oil spills slash your grip, construction zones and traffic will ruin your race if you clip them. Beat levels to unlock the Classic M3 E36 (Lv2), Apex i4 M50 AWD (Lv4) and Apex M4 GT3 EVO (Lv6) cars. Touch controls appear automatically on mobile.</p>
        </div></div>
      </div>

      <div id="screen-pause" class="screen hidden">
        <div class="center-wrap"><div class="dialog panel">
          <h2>Paused</h2><div class="sub" id="pause-sub">Race suspended</div>
          <div id="pause-stats" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0 18px;padding:10px 12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;text-align:center;font-family:Rajdhani,sans-serif"></div>
          <div class="btn-col">
            <button class="menu-btn primary" id="btn-resume">Resume</button>
            <button class="menu-btn" id="btn-restart">Restart Race</button>
            <button class="menu-btn" id="btn-weather-pause">Weather: Auto</button>
            <button class="menu-btn" id="btn-quality-pause">Graphics: High</button>
            <button class="menu-btn" id="btn-quit-menu">Quit to Main Menu</button>
          </div>
        </div></div>
      </div>

      <div id="screen-results" class="screen hidden">
        <div class="center-wrap"><div class="dialog panel" style="width:min(640px,100%)">
          <div class="sub" id="results-sub">Race Complete</div>
          <div class="result-pos" id="results-pos">1<small>st</small></div>
          <div id="results-stars"></div>
          <table class="result-table"><thead><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Time</th><th>DMG</th></tr></thead><tbody id="results-body"></tbody></table>
          <div id="results-notes"></div>
          <div class="btn-col">
            <button class="menu-btn primary" id="btn-next-level">Next Level</button>
            <button class="menu-btn" id="btn-retry">Race Again</button>
            <button class="menu-btn" id="btn-results-menu">Main Menu</button>
          </div>
        </div></div>
      </div>

      <div id="toasts"></div>
      <div id="loading" class="hidden">
        <div class="spin"></div>
        <p id="loading-text">Initializing APEX GP</p>
        <div style="width:min(320px,78vw);height:5px;background:rgba(255,255,255,.12);border-radius:999px;overflow:hidden;margin-top:10px">
          <div id="loading-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#ff6a26,#ffb347);transition:width .18s ease"></div>
        </div>
        <div id="loading-pct" style="font-family:Rajdhani,sans-serif;font-size:13px;letter-spacing:.12em;color:#93a7bd;margin-top:6px">0%</div>
        <button id="loading-retry" class="menu-btn primary hidden" style="margin-top:14px;min-width:140px">Retry</button>
      </div>
    </div>`;
  }

  private el(id: string): HTMLElement { return this.root.querySelector(`#${id}`)!; }
  private showLoading(txt: string, pct = 10) {
    this.el('loading-text').textContent = txt;
    const bar = this.root.querySelector('#loading-bar') as HTMLElement | null;
    const pc = this.root.querySelector('#loading-pct') as HTMLElement | null;
    if (bar) bar.style.width = `${Math.round(clamp(pct, 0, 100))}%`;
    if (pc) pc.textContent = `${Math.round(clamp(pct, 0, 100))}%`;
    this.el('loading').classList.remove('hidden');
  }
  private setLoadingProgress(txt: string, pct: number) {
    const t = this.root.querySelector('#loading-text');
    const bar = this.root.querySelector('#loading-bar') as HTMLElement | null;
    const pc = this.root.querySelector('#loading-pct') as HTMLElement | null;
    if (t) t.textContent = txt;
    if (bar) bar.style.width = `${Math.round(clamp(pct, 0, 100))}%`;
    if (pc) pc.textContent = `${Math.round(clamp(pct, 0, 100))}%`;
  }
  private showLoadingError(msg: string, onRetry: () => void) {
    this.showLoading(msg, 0);
    const btn = this.root.querySelector('#loading-retry') as HTMLButtonElement | null;
    if (!btn) return;
    btn.classList.remove('hidden');
    btn.onclick = () => {
      btn.classList.add('hidden');
      onRetry();
    };
  }
  private hideLoading() {
    this.root.querySelector('#loading-retry')?.classList.add('hidden');
    this.el('loading').classList.add('hidden');
  }
  private async nextFrame() { await new Promise<void>(r => requestAnimationFrame(() => r())); }

  private saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch { /* ignore */ } }

  private refreshVisibility() {
    const hudOn = this.mode === 'race' && this.screen !== 'results' && this.screen !== 'pause';
    this.el('hud').classList.toggle('hidden', !hudOn);
    if (!hudOn) this.el('touch').style.display = '';
    for (const [id, scr] of [['screen-menu', 'menu'], ['screen-garage', 'garage'], ['screen-levels', 'levels'], ['screen-ach', 'ach'], ['screen-help', 'help'], ['screen-settings', 'settings'], ['screen-pause', 'pause'], ['screen-results', 'results'], ['screen-store', 'store'], ['screen-builder', 'builder']] as const) {
      this.el(id).classList.toggle('hidden', this.screen !== scr);
    }
  }

  private showScreen(scr: typeof this.screen) {
    this.screen = scr;
    this.storePreviewOverride = null;
    this.attachPreviewTo(scr === 'store' ? 'store-car-stage' : 'menu-car-stage');
    if (scr === 'menu') this.renderAllMenuPanels();
    if (scr === 'garage') this.renderGarage();
    if (scr === 'levels') this.renderLevels();
    if (scr === 'ach') this.renderAchievements();
    if (scr === 'store') this.renderStore();
    if (scr === 'builder') this.renderBuilder();
    this.refreshVisibility();
  }

  private attachPreviewTo(stageId: 'menu-car-stage' | 'store-car-stage') {
    if (!this.previewRenderer || !this.previewCam) return;
    const target = this.root.querySelector(`#${stageId}`) as HTMLElement | null;
    if (!target) return;
    const canvas = this.previewRenderer.domElement;
    if (canvas.parentElement !== target) target.appendChild(canvas);
    const w = Math.max(200, stageId === 'store-car-stage' ? 286 : 274);
    const h = Math.max(120, stageId === 'store-car-stage' ? 230 : 155);
    this.previewRenderer.setSize(w, h);
    this.previewCam.aspect = w / h;
    this.previewCam.updateProjectionMatrix();
    this.rebuildMenuPreview(true);
  }

  /* ---------------- UI binding ---------------- */

  private bindUI() {
    const click = (id: string, fn: () => void) => this.el(id).addEventListener('click', () => { this.audio.init(); fn(); });
    click('btn-continue', () => void this.startRace(this.save.level));
    click('btn-garage', () => this.showScreen('garage'));
    click('btn-store', () => this.showScreen('store'));
    click('btn-garage-builder', () => this.showScreen('builder'));
    click('btn-store-builder', () => this.showScreen('builder'));
    click('btn-levels', () => this.showScreen('levels'));
    click('btn-ach', () => this.showScreen('ach'));
    click('btn-settings', () => this.showScreen('settings'));
    click('btn-help', () => this.showScreen('help'));
    click('btn-reset-save', () => {
      if (!window.confirm('Erase all saved Apex GP progress, coins, unlocks, and achievements? This cannot be undone.')) return;
      this.resetArmed = false;
      this.save = defaultSave(); this.saveNow();
      this.previewLevel = 1; this.garageColor = PAINTS[0].color;
      this.renderAllMenuPanels();
      this.rebuildMenuPreview(true);
      void this.loadMenuScene(1);
      this.toast('Save erased', 'All progress has been reset.');
    });
    click('btn-pause', () => this.pauseRace());
    click('btn-resume', () => this.resumeRace());
    click('btn-restart', () => { if (this.raceCfg) void this.startRace(this.raceCfg.n); });
    click('btn-quit-menu', () => void this.quitToMenu());
    click('btn-retry', () => { if (this.raceCfg) void this.startRace(this.raceCfg.n); });
    click('btn-results-menu', () => void this.quitToMenu());
    click('btn-next-level', () => { if (this.raceCfg) void this.startRace(Math.min(10, this.raceCfg.n + 1)); });
    click('btn-weather', () => this.cycleWeather());
    click('btn-weather-pause', () => this.cycleWeather());
    click('btn-quality', () => this.cycleQuality());
    click('btn-quality-pause', () => this.cycleQuality());
    click('btn-shake', () => {
      const ord: ('normal' | 'reduced' | 'off')[] = ['normal', 'reduced', 'off'];
      this.save.camShake = ord[(ord.indexOf(this.save.camShake) + 1) % ord.length];
      this.saveNow();
      const sl = this.root.querySelector('#shake-label');
      if (sl) sl.textContent = this.save.camShake[0].toUpperCase() + this.save.camShake.slice(1);
    });
    click('btn-steer', () => {
      this.save.steerSens = this.save.steerSens < 0.85 ? 1.0 : this.save.steerSens < 1.15 ? 1.25 : 0.75;
      this.saveNow();
      const st = this.root.querySelector('#steer-label');
      if (st) st.textContent = this.save.steerSens < 0.85 ? 'Low' : this.save.steerSens > 1.15 ? 'High' : 'Normal';
    });
    click('btn-sound', () => this.toggleMute());
    click('btn-cam', () => this.cycleCamera());
    click('hud-unit', () => {
      this.save.speedUnit = this.save.speedUnit === 'kmh' ? 'mph' : 'kmh';
      this.saveNow();
      this.updateHUD();
    });
    this.root.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { this.audio.init(); this.showScreen('menu'); }));
    // touch controls
    this.root.querySelectorAll<HTMLElement>('.tbtn').forEach(btn => {
      const key = btn.dataset.touch as keyof typeof this.touch;
      const on = (e: Event) => { e.preventDefault(); this.touch[key] = true; this.audio.init(); };
      const off = (e: Event) => { e.preventDefault(); this.touch[key] = false; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('contextmenu', e => e.preventDefault());
    });
  }

  private resolveWeatherPreset(envId: EnvId): WeatherPreset {
    if (this.save.weather !== 'auto') return WEATHER_PRESETS[this.save.weather];
    return envId === 'city' ? WEATHER_PRESETS.night : envId === 'desert' ? WEATHER_PRESETS.sunset : WEATHER_PRESETS.sunny;
  }

  private cycleWeather() {
    const next = WEATHER_ORDER[(WEATHER_ORDER.indexOf(this.save.weather) + 1) % WEATHER_ORDER.length];
    this.save.weather = next;
    this.saveNow();
    this.applyWeather();
    const label = next === 'auto' ? 'Auto' : WEATHER_PRESETS[next].label;
    this.toast(`Weather: ${label}`, next === 'rainy' ? 'Wet reflections & rain active' : next === 'misty' ? 'Valley mist active' : '');
  }

  private applyWeather() {
    const ctx = this.ctx;
    const wLabel = this.save.weather === 'auto' ? 'Auto' : WEATHER_PRESETS[this.save.weather].label;
    const wl = this.root.querySelector('#weather-label');
    if (wl) wl.textContent = wLabel;
    const wp = this.root.querySelector('#btn-weather-pause');
    if (wp) wp.textContent = `Weather: ${wLabel}`;
    if (!ctx) return;

    const p = this.resolveWeatherPreset(ctx.env.id);
    this.activePreset = p;
    applyWeatherToSky(ctx.sky, p);
    if (ctx.scene.fog instanceof THREE.Fog) {
      ctx.scene.fog.color.setHex(p.fog);
      ctx.scene.fog.near = p.fogNear;
      ctx.scene.fog.far = p.fogFar;
    }
    ctx.sun.color.setHex(p.sunColor);
    ctx.sun.intensity = p.sunI;
    ctx.env.sunDir.copy(p.sunDir);
    ctx.hemi.color.setHex(p.hemiSky);
    ctx.hemi.groundColor.setHex(p.hemiGround);
    ctx.hemi.intensity = p.hemiI;
    this.renderer.toneMappingExposure = p.exposure;
    if (ctx.hazeGroup) {
      ctx.hazeGroup.children.forEach(ch => {
        const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (m && 'opacity' in m) m.opacity = p.valleyMistOpacity;
      });
    }
    if (ctx.sunShafts) {
      ctx.sunShafts.visible = this.save.quality !== 'low' && (p.id === 'sunny' || p.id === 'sunset' || p.id === 'misty');
    }
    if (ctx.td.roadMat) {
      const wet = p.wetness;
      ctx.td.roadMat.roughness = lerp(1.0, 0.24, wet);
      ctx.td.roadMat.envMapIntensity = lerp(0.38, 1.55, wet);
      // Wet asphalt softens micro-aggregate normal so specular puddle reflections read crisply
      ctx.td.roadMat.normalScale.setScalar(lerp(0.22, 0.08, wet));
      // NO needsUpdate = true here — avoids synchronous GLSL shader recompilation!
    }
    if (ctx.td.roadWetUniform) {
      ctx.td.roadWetUniform.value = p.wetness;
    }
    if (this.blurPass) {
      const gKey = p.id === 'rainy' ? 'wetNight' : p.id === 'night' ? 'night' : p.id === 'sunset' ? 'sunset' : (p.id === 'cloudy' || p.id === 'misty') ? 'overcast' : 'daylight';
      const grade = COLOR_GRADE_PRESETS[gKey];
      this.blurPass.uniforms.uContrast.value = grade.contrast;
      this.blurPass.uniforms.uSaturation.value = grade.saturation;
      this.blurPass.uniforms.uTint.value.set(grade.tint[0], grade.tint[1], grade.tint[2]);
      this.blurPass.uniforms.uVignette.value = grade.vignette;
      this.blurPass.uniforms.uLift.value = grade.lift;
    }
    if (ctx.cityExtras) {
      const glow = Math.max(0.25, p.nightGlow);
      for (const m of ctx.cityExtras.nightMats) {
        if (m.emissiveIntensity !== undefined) m.emissiveIntensity = lerp(0.18, 0.95, glow);
      }
    }
    // Keep scene.environment bound across quality changes to prevent 50s PBR shader recompilation!
    const pm = p.hdriKey ? this.pmremByWeather[p.hdriKey] : undefined;
    if (!pm && p.hdriKey) {
      const k = p.hdriKey;
      void this.loadHdriOnce(k, `/assets/hdri/${k}.hdr`).then(() => {
        if (this.ctx && this.activePreset.hdriKey === k && this.pmremByWeather[k]) {
          this.ctx.scene.environment = this.pmremByWeather[k]!;
        }
      });
    }
    const targetEnv = pm ?? this.ensureEnvPmrem(ctx.env.id);
    if (ctx.scene.environment !== targetEnv && targetEnv) ctx.scene.environment = targetEnv;
    (ctx.scene as any).environmentIntensity = this.save.quality === 'low' ? 0.14 : p.envIntensity;
    for (const r of this.racers) {
      r.vis.group.traverse(o => {
        if ((o as THREE.SpotLight).isSpotLight) (o as THREE.SpotLight).intensity = p.headlight;
      });
    }
  }

  private qualityQueued = false;

  private cycleQuality() {
    const order: Quality[] = ['ultra', 'high', 'medium', 'low'];
    const next = order[(order.indexOf(this.save.quality) + 1) % order.length];
    this.save.quality = next;
    this.saveNow();
    // Update labels immediately so UI feels instant, then apply settings on next frame (coalesces rapid clicks!)
    const label = next[0].toUpperCase() + next.slice(1);
    const ql = this.root.querySelector('#quality-label');
    if (ql) ql.textContent = label;
    const qp = this.root.querySelector('#btn-quality-pause');
    if (qp) qp.textContent = `Graphics: ${label}`;
    const desc = next === 'low' ? 'Low-cost FX & shadows' : next === 'medium' ? 'Balanced quality' : next === 'ultra' ? 'Max reflections & sharp shadows' : 'Full quality';
    this.toast(`Graphics: ${label}`, desc);
    if (!this.qualityQueued) {
      this.qualityQueued = true;
      requestAnimationFrame(() => {
        this.qualityQueued = false;
        this.applyQuality();
      });
    }
  }

  private shadowRefreshCounter = 0;
  private autoDprGoodWindows = 0;
  private detectInitialQuality(): Quality {
    const dpr = window.devicePixelRatio || 1;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    if (small || mem <= 2 || cores <= 2) return 'low';
    if (mem <= 4 || cores <= 4 || dpr >= 2.5) return 'medium';
    return 'high';
  }

  private applyQuality() {
    const q = this.save.quality;
    const dpr = window.devicePixelRatio || 1;
    this.pixelRatioCap =
      q === 'low' ? 0.75
      : q === 'medium' ? Math.min(dpr, 0.9)
      : q === 'ultra' ? Math.min(dpr, 1.5)
      : Math.min(dpr, 1.25);
    this.particleRate = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : q === 'ultra' ? 1.1 : 0.85;
    if (this.bloomPass) { this.bloomPass.enabled = q !== 'low'; this.bloomPass.strength = q === 'medium' ? 0.16 : q === 'ultra' ? 0.3 : 0.24; }
    if (this.blurPass) { this.blurPass.enabled = q !== 'low'; }
    if (this.renderer) {
      // On Low, throttle shadow map refreshes instead of every frame (~75% less shadow GPU cost).
      this.renderer.shadowMap.autoUpdate = q !== 'low';
      if (q === 'low') this.renderer.shadowMap.needsUpdate = true;
      const target = this.pixelRatioCap;
      // Only resize composer/bloom render targets when DPR actually changes!
      if (Math.abs(target - this.pixelRatio) > 0.01) {
        this.pixelRatio = target;
        this.renderer.setPixelRatio(target);
        this.onResize();
      }
    }
    const ctx = this.ctx;
    if (ctx) {
      // Real tiered shadow resolution: Low 512, Medium 1024, High 1536, Ultra 2048.
      const sh = q === 'low' ? 512 : q === 'medium' ? 1024 : q === 'ultra' ? 2048 : 1536;
      if (ctx.sun.shadow.mapSize.x !== sh) {
        requestAnimationFrame(() => {
          if (this.ctx !== ctx || ctx.sun.shadow.mapSize.x === sh) return;
          ctx.sun.shadow.mapSize.set(sh, sh);
          ctx.sun.shadow.map?.dispose();
          ctx.sun.shadow.map = null;
          if (q === 'low') this.renderer.shadowMap.needsUpdate = true;
        });
      }
      // Keep ground material & scene.environment bound — NEVER swap/null them (prevents 50s shader recompile!)
      for (const m of ctx.aoDecals) m.visible = q !== 'low';
      if (ctx.hazeGroup) ctx.hazeGroup.visible = q !== 'low';
      if (ctx.sunShafts) ctx.sunShafts.visible = q !== 'low';
      if (ctx.water) {
        if (ctx.water.reflector) ctx.water.reflector.visible = q !== 'low';
        ctx.water.fallback.visible = q === 'low';
      }
      if (ctx.forestExtras?.waterReflector) ctx.forestExtras.waterReflector.visible = q !== 'low';
      if (ctx.forestExtras?.waterFallback) ctx.forestExtras.waterFallback.visible = q === 'low';
      this.applyWeather();
    }
    if (this.tracks) this.tracks.mesh.visible = q !== 'low';
    const label = q[0].toUpperCase() + q.slice(1);
    const ql = this.root.querySelector('#quality-label');
    if (ql) ql.textContent = label;
    const qp = this.root.querySelector('#btn-quality-pause');
    if (qp) qp.textContent = `Graphics: ${label}`;
  }

  private toggleMute() {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    this.saveNow();
    this.toast(this.save.muted ? 'Sound off' : 'Sound on', '');
  }

  private cycleCamera() {
    this.cameraMode = (this.cameraMode + 1) % 5;
    const names = ['Chase Camera', 'Far Chase Camera', 'Hood Camera', 'Cockpit Camera', 'Cinematic Camera'];
    this.showMessage(names[this.cameraMode], '', 1.1);
    this.camInit = false;
  }

  private cycleHeadlights() {
    this.headlightMode = ((this.headlightMode + 1) % 3) as 0 | 1 | 2;
    const labels = ['Headlights: Off', 'Headlights: Low Beam', 'Headlights: High Beam'];
    this.showMessage(labels[this.headlightMode], '', 1.1);
  }

  private bindKeys() {
    const prevent = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
    window.addEventListener('keydown', e => {
      if (prevent.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (this.mode === 'race' && this.screen === 'pause') this.resumeRace();
          else if (this.mode === 'race' && this.screen === 'none') this.pauseRace();
          else if (this.mode === 'menu' && this.screen !== 'menu') this.showScreen('menu');
        }
        if (e.code === 'KeyM') this.toggleMute();
        if (e.code === 'KeyC' && this.mode === 'race') this.cycleCamera();
        if (e.code === 'KeyL' && this.mode === 'race') this.cycleHeadlights();
        if (e.code === 'KeyH' && this.mode === 'race') { this.hazardOn = !this.hazardOn; this.showMessage(this.hazardOn ? 'HAZARDS: ON' : 'HAZARDS: OFF', '', 1.0); }
        if (e.code === 'KeyK' && this.mode === 'race') {
          this.audio.beep(this.save.cosmetics.horn || 440, 0.22, 0.14, 'sawtooth');
          this.audio.beep((this.save.cosmetics.horn || 440) * 1.25, 0.22, 0.1, 'triangle');
        }
        if (e.code === 'KeyU' && this.mode === 'race') {
          this.save.speedUnit = this.save.speedUnit === 'kmh' ? 'mph' : 'kmh';
          this.saveNow();
          this.updateHUD();
        }
        if (e.code === 'KeyR' && this.mode === 'race' && this.raceState === 'running' && !this.paused) this.respawnPlayer();
        if (e.code === 'KeyT' && this.mode === 'race' && this.raceCfg && !this.paused) void this.startRace(this.raceCfg.n);
        if (e.code === 'Enter') {
          if (this.screen === 'menu' && this.mode === 'menu') void this.startRace(this.save.level);
          else if (this.screen === 'levels' && this.previewLevel <= this.save.unlockedLevel) void this.startRace(this.previewLevel);
          else if (this.screen === 'pause') this.resumeRace();
        }
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) this.audio.init();
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.touch = { left: false, right: false, gas: false, brake: false, hb: false, nitro: false };
      if (this.mode === 'race' && this.screen === 'none') this.pauseRace();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.touch = { left: false, right: false, gas: false, brake: false, hb: false, nitro: false };
        if (this.mode === 'race' && this.screen === 'none') this.pauseRace();
      }
    });
  }

  /* ---------------- menu panels ---------------- */

  private renderAllMenuPanels() {
    const s = this.save;
    this.el('ach-count').textContent = `${s.achievements.length}/${ACHIEVEMENTS.length}`;
    const cl = this.el('coins-label'); if (cl) cl.textContent = `${s.coins}c`;
    this.el('menu-stats').innerHTML = `
      <span class="chip hot">Level ${clamp(s.level, 1, 10)} · ${levelConfig(clamp(s.level, 1, 10)).name}</span>
      <span class="chip">${s.champPoints} PTS · ${s.xp} XP</span>
      <span class="chip">Unlocked ${s.unlockedLevel}/10</span>
      <span class="chip">Wins ${s.stats.wins}</span>
      <span class="chip">Races ${s.stats.races}</span>
      <span class="chip hot">${s.coins} coins</span>`;
    const cfg = levelConfig(clamp(s.level, 1, 10));
    const car = CARS[s.carId];
    this.el('menu-summary').innerHTML = `
      <div class="hud-label">Up next</div>
      <h3>${cfg.name}</h3>
      <div style="color:#ffb27a;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase">${ENVS[cfg.track].name} · ${cfg.laps} laps · ${1 + AI_DEFS.length} racers</div>
      <div class="rows">
        <div>Car <b>${car.name}</b></div>
        <div>Paint <b><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${hexCss(s.color)};vertical-align:-1px"></span> ${PAINTS.find(p => p.color === s.color)?.name ?? 'Custom'}</b></div>
        <div>AI difficulty <b>${'●'.repeat(Math.round(cfg.aiSkill * 5))}${'○'.repeat(5 - Math.round(cfg.aiSkill * 5))}</b></div>
        <div>Traffic / hazards <b>${cfg.traffic} / ${cfg.obstacleGroups}</b></div>
      </div>
      <button class="big-cta" id="summary-start">Start Race</button>`;
    this.el('summary-start')?.addEventListener('click', () => { this.audio.init(); void this.startRace(clamp(this.save.level, 1, 10)); });
    this.el('btn-sound').innerHTML = this.save.muted ? '&#215;' : '&#9834;';
  }

  private renderGarage() {
    const s = this.save;
    const cards = CAR_ORDER.map(id => {
      const c = CARS[id]; const locked = !carUnlocked(s, id); const sel = s.carId === id;
      const bar = (label: string, v: number) => `<div class="specrow"><span>${label}</span><div class="stat-bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
      return `<div class="car-card-wrap"><button class="car-card ${sel ? 'selected' : ''} ${locked ? 'locked' : ''}" data-car="${id}">
        <div class="chip ${locked ? '' : 'hot'}">${locked ? `Unlock: finish Lv ${c.unlockLevel}` : sel ? 'Selected' : 'Select'}</div>
        <h3>${c.name}</h3><p>${c.desc}</p>
        ${bar('Speed', c.statSpeed)}${bar('Accel', c.statAccel)}${bar('Handling', c.statHandling)}${bar('Drift', c.statDrift)}
        <div style="margin-top:10px;font-size:11px;color:#8fa2b8">Top ${Math.round(c.maxSpeed * 3.6)} km/h · Race in every level once unlocked</div>
      </button></div>`;
    }).join('');
    this.el('garage-cards').innerHTML = cards;
    this.el('garage-colors').innerHTML = `<span>Paint</span>` + PAINTS.map(p =>
      `<button class="swatch ${this.garageColor === p.color ? 'sel' : ''}" data-paint="${p.color}" title="${p.name}" style="background:${hexCss(p.color)}"></button>`).join('');
    const RIM_COLORS = [
      { name: 'Silver', value: 0xffffff }, { name: 'Graphite', value: 0x8a8f96 },
      { name: 'Black', value: 0x3d4046 }, { name: 'Gold', value: 0xd8a94e }, { name: 'Bronze', value: 0xa9713d },
    ];
    this.el('garage-wheels').innerHTML = `<span>Wheels</span>` + WHEEL_STYLES.map((w2, i) =>
      `<button class="chip ${s.wheelStyle === i ? 'hot' : ''}" data-wheel="${i}" style="cursor:pointer">${w2.name}</button>`).join('')
      + `<span style="margin-left:8px">Rim</span>` + RIM_COLORS.map(rc =>
      `<button class="swatch ${s.wheelColor === rc.value ? 'sel' : ''}" data-rim="${rc.value}" title="${rc.name}" style="background:${hexCss(rc.value)}"></button>`).join('');
    const cur = CARS[s.carId];
    this.el('garage-name').textContent = cur.name;
    this.el('garage-car-chip').textContent = `${cur.name} · ${PAINTS.find(p => p.color === this.garageColor)?.name ?? ''}`;
    this.el('garage-note').textContent = '';
    this.root.querySelectorAll<HTMLElement>('[data-car]').forEach(elx => elx.addEventListener('click', () => this.selectGarageCar(elx.dataset.car as CarId)));
    this.root.querySelectorAll<HTMLElement>('[data-paint]').forEach(elx => elx.addEventListener('click', () => {
      this.garageColor = Number(elx.dataset.paint);
      this.save.color = this.garageColor; this.saveNow();
      if (this.player && this.mode === 'menu') setCarPaint(this.player.vis, this.garageColor);
      this.renderGarage();
    }));
    this.root.querySelectorAll<HTMLElement>('[data-wheel]').forEach(elx => elx.addEventListener('click', () => {
      this.save.wheelStyle = Number(elx.dataset.wheel); this.saveNow();
      this.refreshShowcaseCar();
      this.renderGarage();
    }));
    this.root.querySelectorAll<HTMLElement>('[data-rim]').forEach(elx => elx.addEventListener('click', () => {
      this.save.wheelColor = Number(elx.dataset.rim); this.saveNow();
      this.refreshShowcaseCar();
      this.renderGarage();
    }));
  }

  private ensureEnvPmrem(envId: EnvId): THREE.Texture | null {
    const cached = this.envTexByEnv[envId];
    if (cached) return cached;
    const t0 = performance.now();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      const tex = pmrem.fromScene(buildEnvironmentScene(ENVS[envId]), 0.06).texture;
      this.envTexByEnv[envId] = tex;
      this.perfLog(`PMREM fallback ${envId}`, t0);
      return tex;
    } catch {
      try {
        const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        this.envTexByEnv[envId] = tex;
        this.perfLog(`PMREM RoomEnvironment ${envId}`, t0);
        return tex;
      } catch {
        return null;
      }
    } finally {
      pmrem.dispose();
    }
  }

  private setPreviewStatus(msg: string | null, isError = false) {
    for (const id of ['menu-car-sub', 'store-car-meta']) {
      const el = this.root.querySelector(`#${id}`) as HTMLElement | null;
      if (!el || msg === null) continue;
      el.textContent = msg;
      el.style.color = isError ? '#ff8b8b' : '';
    }
  }

  private refreshShowcaseCar() {
    if (!this.player || this.mode !== 'menu' || !this.ctx) return;
    const old = this.player;
    const targetId = this.save.carId;
    const finish = this.save.cosmetics.finish;
    // Fast in-place paint/finish update when the car model itself didn't change (0ms, zero stutter!)
    if (old.spec.id === targetId) {
      const pm = old.vis.paintMat;
      pm.color.setHex(this.garageColor);
      applyCarPaintFinish(pm, targetId, finish);
      this.rebuildMenuPreview(false);
      return;
    }
    if (!realCarTemplates[targetId]) {
      // Load the exact selected car asynchronously instead of throwing or substituting another car!
      const gen = ++this.selectionGen;
      void this.loadCarAsset(targetId).then(() => {
        if (gen !== this.selectionGen || this.save.carId !== targetId) return;
        if (!realCarTemplates[targetId]) {
          this.setPreviewStatus(`Could not load ${CARS[targetId].name}`, true);
          return;
        }
        this.refreshShowcaseCar();
      }).catch(() => {
        if (gen !== this.selectionGen) return;
        this.setPreviewStatus(`Could not load ${CARS[targetId].name}`, true);
      });
      this.rebuildMenuPreview(true);
      return;
    }
    const vis = this.makePlayerVisual(CARS[targetId], this.garageColor);
    vis.group.rotation.order = 'YXZ';
    this.ctx.scene.remove(old.vis.group);
    this.disposeObject(old.vis.group);
    this.ctx.scene.add(vis.group);
    // keep contact-shadow registration pointing at the new blob
    const ci = this.ctx.aoDecals.indexOf(old.vis.contactShadow);
    if (ci >= 0) this.ctx.aoDecals[ci] = vis.contactShadow;
    old.vis = vis; old.spec = CARS[targetId];
    old.vis.group.position.set(old.pos.x, old.visY, old.pos.z);
    old.vis.group.rotation.y = old.yaw;
    this.rebuildMenuPreview(true);
  }

  /* ---------------- bottom-right 3D car turntable preview ---------------- */

  private initMenuPreview() {
    const stage = this.root.querySelector('#menu-car-stage') as HTMLElement | null;
    if (!stage) return;
    try {
      const w = Math.max(200, stage.clientWidth || 274);
      const h = Math.max(120, stage.clientHeight || 155);
      // Lightweight low-power context isolated inside #menu-car-stage (keeps CSS blur/z-index clean, capped DPR 1.0, ~30 FPS).
      const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      r.setPixelRatio(1);
      r.setSize(w, h);
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.18;
      stage.innerHTML = '';
      stage.appendChild(r.domElement);

      const s = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
      cam.position.set(0, 1.85, 6.2);
      cam.lookAt(0, 0.55, 0);

      // Overhead spotlight + soft rim light + subtle hemisphere fill
      const hemi = new THREE.HemisphereLight(0xdce8ff, 0x22262e, 0.9);
      s.add(hemi);
      const spot = new THREE.SpotLight(0xfff5e6, 55, 22, 0.58, 0.55, 1.2);
      spot.position.set(0.6, 5.2, 1.8);
      spot.target.position.set(0, 0, 0);
      s.add(spot, spot.target);
      const rim = new THREE.DirectionalLight(0x7cc4ff, 1.9);
      rim.position.set(-4, 2.2, -3.5);
      s.add(rim);
      const warmRim = new THREE.DirectionalLight(0xff9452, 0.95);
      warmRim.position.set(4.5, 1.4, -2.5);
      s.add(warmRim);

      // Round brushed-metal turntable platform with glowing accent ring
      const tt = new THREE.Group();
      const plat = new THREE.Mesh(
        new THREE.CylinderGeometry(2.65, 2.8, 0.16, 48),
        new THREE.MeshStandardMaterial({ color: 0x161b24, metalness: 0.68, roughness: 0.34 }),
      );
      plat.position.y = -0.08;
      tt.add(plat);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.67, 0.024, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xff6a26 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.0;
      tt.add(ring);
      s.add(tt);

      this.previewRenderer = r;
      this.previewScene = s;
      this.previewCam = cam;
      this.previewTurntable = tt;
      this.previewReady = true;
      // Do NOT call rebuildMenuPreview() here before GLBs are loaded — update metadata & show loading status cleanly.
      const nameEl = this.root.querySelector('#menu-car-name');
      if (nameEl) nameEl.textContent = CARS[this.save.carId].name;
      this.setPreviewStatus(`Loading ${CARS[this.save.carId].name}…`, false);
    } catch (err) {
      console.warn('[Apex GP] Failed to initialize 3D preview renderer:', err);
      this.previewReady = false;
    }
  }

  private rebuildMenuPreview(force = false) {
    if (!this.previewReady || !this.previewTurntable) return;
    const ov = this.storePreviewOverride;
    const carId = ov?.carId ?? this.save.carId;
    const color = ov?.color ?? this.save.color;
    const rimCol = ov?.rimColor ?? this.save.wheelColor;
    const finish = ov?.finish ?? this.save.cosmetics.finish;
    const key = `${carId}|${color}|${this.save.wheelStyle}|${rimCol}|${finish}|${realCarTemplates[carId] ? 1 : 0}`;
    const nameEl = this.root.querySelector('#menu-car-name');
    const subEl = this.root.querySelector('#menu-car-sub') as HTMLElement | null;
    const sNameEl = this.root.querySelector('#store-car-name');
    const sMetaEl = this.root.querySelector('#store-car-meta') as HTMLElement | null;
    const pName = PAINTS.find(p => p.color === color)?.name ?? 'Custom Paint';
    if (nameEl) nameEl.textContent = CARS[carId].name;
    if (sNameEl) sNameEl.textContent = CARS[carId].name;

    // Never throw or substitute another car when the requested GLB isn't loaded yet.
    if (!realCarTemplates[carId]) {
      const gen = ++this.selectionGen;
      const pGen = ++this.previewGen;
      this.previewCarKey = key;
      const old = this.previewTurntable.getObjectByName('previewCar');
      if (old) { this.previewTurntable.remove(old); this.disposeObject(old); }
      this.setPreviewStatus(`Loading ${CARS[carId].name}…`, false);
      void this.loadCarAsset(carId).then(() => {
        if (pGen !== this.previewGen) return;
        if (!realCarTemplates[carId]) {
          this.setPreviewStatus(`Could not load ${CARS[carId].name}`, true);
          return;
        }
        void gen;
        this.rebuildMenuPreview(true);
      }).catch(() => {
        if (pGen !== this.previewGen) return;
        this.setPreviewStatus(`Could not load ${CARS[carId].name}`, true);
      });
      return;
    }

    if (subEl) { subEl.textContent = `${pName} · ${finish.toUpperCase()}`; subEl.style.color = ''; }
    if (sMetaEl) { sMetaEl.textContent = `${pName} · ${finish.toUpperCase()}${ov ? ' (Preview)' : ''}`; sMetaEl.style.color = ''; }
    if (!force && key === this.previewCarKey && this.previewTurntable.getObjectByName('previewCar')) return;
    this.previewCarKey = key;
    this.previewGen++;

    const old = this.previewTurntable.getObjectByName('previewCar');
    if (old) {
      this.previewTurntable.remove(old);
      this.disposeObject(old);
    }
    const vis = buildGlbCar(carId, color, this.save.wheelStyle, rimCol);
    if (!vis) {
      this.setPreviewStatus(`Could not load ${CARS[carId].name}`, true);
      return;
    }
    // Apply paint finish as a controlled modifier over the car's calibrated base profile
    applyCarPaintFinish(vis.paintMat, carId, finish);
    vis.group.name = 'previewCar';
    vis.group.position.set(0, 0, 0);
    vis.contactShadow.position.y = 0.015;
    this.previewTurntable.add(vis.group);

    // Auto-frame the preview camera from the actual vehicle bounding box so all 4 cars fit cleanly.
    if (this.previewCam) {
      vis.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(vis.group);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const ctr = new THREE.Vector3(); box.getCenter(ctr);
      const maxDim = Math.max(sz.x, sz.z, 2.5);
      const dist = maxDim * 1.28;
      this.previewCam.position.set(0, Math.max(1.55, sz.y * 1.25), dist);
      this.previewCam.lookAt(0, Math.max(0.45, ctr.y * 0.85), 0);
    }
    if (this.previewScene) {
      const envMap = this.pmremByWeather.forest ?? this.pmremByWeather.night ?? this.envTexByEnv.mountain ?? this.envTexByEnv.city ?? null;
      if (envMap) this.previewScene.environment = envMap;
    }
    // Render an immediate crisp frame so the preview updates instantly when switched.
    if (this.previewRenderer && this.previewScene && this.previewCam) {
      this.previewRenderer.render(this.previewScene, this.previewCam);
    }
  }

  private tickMenuPreview(dt: number) {
    if (!this.previewReady || (this.screen !== 'menu' && this.screen !== 'store') || !this.previewRenderer || !this.previewScene || !this.previewCam || !this.previewTurntable) return;
    this.previewAngle += dt * 0.42;
    this.previewTurntable.rotation.y = this.previewAngle;
    // Throttle preview renders to ~30 FPS to cut integrated GPU contention while keeping rotation smooth.
    this.previewFrameAcc += dt;
    if (this.previewFrameAcc < 1 / 30) return;
    this.previewFrameAcc = 0;
    this.previewRenderer.render(this.previewScene, this.previewCam);
  }

  private selectGarageCar(id: CarId) {
    if (!carUnlocked(this.save, id)) {
      this.el('garage-note').textContent = `${CARS[id].name} is locked — finish Level ${CARS[id].unlockLevel} to unlock it.`;
      return;
    }
    const gen = ++this.selectionGen;
    const prevId = this.save.carId;
    if (realCarTemplates[id]) {
      this.save.carId = id; this.saveNow();
      this.el('garage-note').textContent = '';
      this.refreshShowcaseCar();
      this.audio.beep(660, 0.1, 0.08, 'sine');
      this.renderGarage();
      return;
    }
    this.el('garage-note').textContent = `Loading ${CARS[id].name}…`;
    this.setPreviewStatus(`Loading ${CARS[id].name}…`, false);
    void this.loadCarAsset(id).then(() => {
      // Latest-selection-wins: ignore stale async completions if the player picked another car.
      if (gen !== this.selectionGen) return;
      if (!realCarTemplates[id]) {
        this.save.carId = prevId;
        this.el('garage-note').textContent = `Could not load ${CARS[id].name}. Kept previous selection.`;
        this.setPreviewStatus(`Could not load ${CARS[id].name}`, true);
        return;
      }
      this.save.carId = id; this.saveNow();
      this.el('garage-note').textContent = '';
      this.refreshShowcaseCar();
      this.audio.beep(660, 0.1, 0.08, 'sine');
      this.renderGarage();
    }).catch(() => {
      if (gen !== this.selectionGen) return;
      this.save.carId = prevId;
      this.el('garage-note').textContent = `Could not load ${CARS[id].name}. Kept previous selection.`;
      this.setPreviewStatus(`Could not load ${CARS[id].name}`, true);
    });
  }

  private renderLevels() {
    this.el('levels-chip').textContent = `Progress ${Object.keys(this.save.completed).length}/10 complete`;
    const grid = Array.from({ length: 10 }, (_, i) => i + 1).map(n => {
      const cfg = levelConfig(n); const comp = this.save.completed[n];
      const locked = n > this.save.unlockedLevel;
      return `<button class="level-card ${locked ? 'locked' : ''} ${n === this.previewLevel ? 'selected' : ''}" data-level="${n}">
        <div class="level-thumb ${cfg.track}"><span class="env">${ENVS[cfg.track].name.split('·')[0]}</span><span class="num">${n}</span></div>
        <div class="level-body">
          <h3>${cfg.name}</h3>
          <div>${comp ? starsHtml(comp.stars) : locked ? '<span style="color:#64768c;font-size:12px">LOCKED</span>' : '<span style="color:#8fa2b8;font-size:12px">NOT COMPLETED</span>'}</div>
          <div class="meta">${ENVS[cfg.track].name}<br>${cfg.laps} laps · AI ${Math.round(cfg.aiSkill * 100)}% · ${cfg.traffic} traffic · ${cfg.obstacleGroups} hazards${comp ? `<br>Best: ${ordinal(comp.bestPos)} · ${fmtTime(comp.bestTime)}` : ''}</div>
        </div></button>`;
    }).join('');
    this.el('levels-grid').innerHTML = grid;
    this.root.querySelectorAll<HTMLElement>('[data-level]').forEach(elx => elx.addEventListener('click', () => {
      this.previewLevel = Number(elx.dataset.level);
      this.renderLevels();
      // rebuild the backdrop scene for the previewed track
      void this.loadMenuScene(this.previewLevel);
    }));
    const cfg = levelConfig(this.previewLevel);
    const locked = this.previewLevel > this.save.unlockedLevel;
    const unlockHint = CAR_ORDER.map(id => CARS[id]).filter(c => c.unlockLevel === this.previewLevel).map(c => ` Finishing unlocks the ${c.name}.`).join('');
    this.el('level-detail').innerHTML = `
      <div class="info"><b>Level ${cfg.n} — ${cfg.name}</b>
      <span>${ENVS[cfg.track].name} · ${cfg.laps} laps against 5 AI drivers · ${cfg.traffic} traffic cars · ${cfg.obstacleGroups} hazard zones.${unlockHint}${locked ? ' Complete the previous level to unlock.' : ''}</span></div>
      <button id="level-start" ${locked ? 'disabled' : ''}>${locked ? 'Locked' : 'Race Level ' + cfg.n}</button>`;
    this.el('level-start')?.addEventListener('click', () => { this.audio.init(); void this.startRace(this.previewLevel); });
  }

  private renderAchievements() {
    const has = new Set(this.save.achievements);
    this.el('ach-chip').textContent = `${has.size}/${ACHIEVEMENTS.length} unlocked`;
    this.el('ach-grid').innerHTML = ACHIEVEMENTS.map(a => {
      const un = has.has(a.id);
      return `<div class="ach ${un ? '' : 'locked'}"><div class="medal">${a.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div>
        <div><h4>${a.name}</h4><p>${a.desc}</p></div><div class="state">${un ? 'Unlocked' : 'Locked'}</div></div>`;
    }).join('');
  }

  private partModsText(m: PartMods): string {
    const bits: string[] = [];
    const pc = (v: number) => `${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`;
    if (m.top !== 1) bits.push(`Top ${pc(m.top)}`);
    if (m.acc !== 1) bits.push(`Accel ${pc(m.acc)}`);
    if (m.brk !== 1) bits.push(`Brake ${pc(m.brk)}`);
    if (m.grip !== 1) bits.push(`Grip ${pc(m.grip)}`);
    if (m.turn !== 1) bits.push(`Handling ${pc(m.turn)}`);
    if (m.heat !== 0) bits.push(m.heat > 0 ? `Heat +${m.heat}` : `Heat ${m.heat}`);
    return bits.length ? bits.join(' · ') : 'Stock';
  }

  private buyOrEquipPart(slotId: string, tier: number) {
    const slot = PART_SLOTS.find(s2 => s2.id === slotId);
    if (!slot) return;
    const opt = slot.options[tier];
    const owned = this.save.ownedParts[slotId] || 0;
    if (tier >= 2 && this.save.unlockedLevel < partTierUnlockLevel(tier)) {
      this.toast('Still locked', `${opt.name} unlocks at Level ${partTierUnlockLevel(tier)}.`);
      return;
    }
    if (owned >= tier) {
      this.save.build[slotId] = tier;
      this.saveNow();
      this.toast(`${opt.name} installed`, slot.name);
      this.audio.beep(760, 0.1, 0.08, 'sine');
    } else {
      if (this.save.coins < opt.price || this.save.coins - opt.price < 0) {
        this.toast('Not enough coins', `Earn coins from races, drifts, jumps and tasks.`);
        this.audio.beep(180, 0.14, 0.09, 'square');
        return;
      }
      if (!window.confirm(`Buy ${opt.name} for ${opt.price} coins? (Balance after: ${this.save.coins - opt.price}c)`)) return;
      if ((this.save.ownedParts[slotId] || 0) >= tier) return; // double-purchase guard
      this.save.coins = Math.max(0, this.save.coins - opt.price);
      this.save.ownedParts[slotId] = tier;
      this.save.build[slotId] = tier;
      this.saveNow();
      this.toast(`${opt.name} purchased`, `−${opt.price} coins · installed`);
      this.audio.beep(1046, 0.14, 0.09, 'sine');
    }
    if (this.screen === 'store') this.renderStore();
    if (this.screen === 'builder') this.renderBuilder();
    this.renderAllMenuPanels();
  }

  private claimTask(id: string) {
    const task = TASKS.find(t => t.id === id);
    if (!task || this.save.claimedTasks.includes(id) || !task.check(this.save)) return;
    this.save.claimedTasks.push(id);
    this.save.coins += task.reward;
    this.saveNow();
    this.toast(`Task complete: ${task.name}`, `+${task.reward} coins`);
    this.audio.beep(1175, 0.16, 0.09, 'sine');
    this.renderStore();
    this.renderAllMenuPanels();
  }

  private buyOrEquipCar(carId: CarId) {
    const spec = CARS[carId];
    const owned = this.save.ownedCars.includes(carId) || spec.unlockLevel <= Math.max(0, this.save.unlockedLevel - 1);
    if (owned) {
      if (!this.save.ownedCars.includes(carId)) this.save.ownedCars.push(carId);
      this.save.carId = carId;
      this.saveNow();
      this.refreshShowcaseCar();
      this.rebuildMenuPreview(true);
      this.toast(`${spec.name} selected`, 'Ready to race');
      this.renderStore();
      this.renderAllMenuPanels();
      return;
    }
    const price = CAR_PRICES[carId];
    if (this.save.coins < price) {
      this.toast('Not enough coins', `Need ${price}c — earn coins from racing & tasks.`);
      this.audio.beep(180, 0.14, 0.09, 'square');
      return;
    }
    if (!window.confirm(`Buy ${spec.name} for ${price} coins? (Balance after: ${this.save.coins - price}c)`)) return;
    if (this.save.ownedCars.includes(carId)) return; // double-purchase guard
    this.save.coins = Math.max(0, this.save.coins - price);
    this.save.ownedCars.push(carId);
    this.save.carId = carId;
    this.saveNow();
    this.refreshShowcaseCar();
    this.rebuildMenuPreview(true);
    this.audio.beep(1046, 0.15, 0.09, 'sine');
    this.toast(`${spec.name} purchased!`, `−${price}c · equipped`);
    this.renderStore();
    this.renderAllMenuPanels();
  }

  private isCosmeticEquipped(item: CosmeticItem): boolean {
    if (item.slot === 'paint') return this.save.color === item.value;
    if (item.slot === 'rim') return this.save.wheelColor === item.value;
    return this.save.cosmetics[item.slot] === item.value;
  }

  private buyOrEquipCosmetic(itemId: string) {
    const item = COSMETIC_CATALOG.find(i => i.id === itemId);
    if (!item) return;
    const owned = item.price === 0 || this.save.ownedCosmetics.includes(item.id);
    if (!owned) {
      if (this.save.coins < item.price) {
        this.toast('Not enough coins', `Need ${item.price}c — earn coins from racing & tasks.`);
        this.audio.beep(180, 0.14, 0.09, 'square');
        return;
      }
      if (!window.confirm(`Buy ${item.name} for ${item.price} coins? (Balance after: ${this.save.coins - item.price}c)`)) return;
      if (this.save.ownedCosmetics.includes(item.id)) return; // double-purchase guard
      this.save.coins = Math.max(0, this.save.coins - item.price);
      this.save.ownedCosmetics.push(item.id);
      this.audio.beep(1046, 0.14, 0.09, 'sine');
    }
    if (item.slot === 'paint') { this.save.color = Number(item.value); this.garageColor = this.save.color; }
    else if (item.slot === 'rim') this.save.wheelColor = Number(item.value);
    else if (item.slot === 'finish') this.save.cosmetics.finish = item.value as 'gloss' | 'matte' | 'metallic';
    else if (item.slot === 'interior') this.save.cosmetics.interior = String(item.value);
    else this.save.cosmetics[item.slot] = Number(item.value);
    this.smokeColor.setHex(this.save.cosmetics.smoke);
    this.storePreviewOverride = null;
    this.saveNow();
    this.refreshShowcaseCar();
    this.rebuildMenuPreview(true);
    this.toast(`${item.name} ${owned ? 'equipped' : 'purchased & equipped'}`, item.slot.toUpperCase());
    this.renderStore();
    this.renderAllMenuPanels();
  }

  private renderStore() {
    const s = this.save;
    this.el('store-coins').textContent = `${s.coins} coins`;
    const catsEl = this.root.querySelector('#store-cats');
    if (catsEl) {
      catsEl.innerHTML = STORE_CATEGORIES.map(c =>
        `<button class="store-cat-btn ${this.storeCategory === c.id ? 'active' : ''}" data-scat="${c.id}"><span>${c.icon}</span><span>${c.label}</span></button>`,
      ).join('');
      catsEl.querySelectorAll<HTMLElement>('[data-scat]').forEach(b => b.addEventListener('click', () => {
        this.storeCategory = b.dataset.scat as StoreCategory;
        this.storePreviewOverride = null;
        this.rebuildMenuPreview(true);
        this.renderStore();
      }));
    }

    let gridHtml = '';
    if (this.storeCategory === 'cars') {
      gridHtml = CAR_ORDER.map(id => {
        const spec = CARS[id];
        const owned = s.ownedCars.includes(id) || spec.unlockLevel <= Math.max(0, s.unlockedLevel - 1);
        const eq = s.carId === id;
        const price = CAR_PRICES[id];
        const btn = eq
          ? `<button class="part-btn installed" disabled>Equipped</button>`
          : owned
            ? `<button class="part-btn" data-car-buy="${id}">Equip</button>`
            : `<button class="part-btn" data-car-buy="${id}">Buy ${price}c</button>`;
        return `<div class="store-card ${eq ? 'equipped' : ''}">
          <div class="store-swatch" style="background:linear-gradient(135deg,#1e293b,${hexCss(spec.defaultColor)})">🏎</div>
          <b>${spec.name}</b>
          <div class="sc-desc">${spec.desc}</div>
          <div class="sc-mods">SPD ${spec.statSpeed} · ACC ${spec.statAccel} · HND ${spec.statHandling}</div>
          <div class="sc-actions"><button class="part-btn" data-car-prev="${id}">Preview</button>${btn}</div>
        </div>`;
      }).join('');
    } else if (this.storeCategory === 'engines' || this.storeCategory === 'performance') {
      const perfIds = new Set(['tyres', 'nitro', 'brakes', 'suspension']);
      const slots = PART_SLOTS.filter(sl => this.storeCategory === 'performance' ? perfIds.has(sl.id) : !perfIds.has(sl.id));
      gridHtml = slots.flatMap(slot => {
        const owned = s.ownedParts[slot.id] || 0;
        const equipped = s.build[slot.id] || 0;
        return slot.options.map((opt, tier) => {
          const locked = tier >= 2 && s.unlockedLevel < partTierUnlockLevel(tier);
          const isOwned = owned >= tier;
          const isEq = equipped === tier;
          const btn = isEq
            ? `<button class="part-btn installed" disabled>Equipped</button>`
            : locked
              ? `<button class="part-btn" disabled>Locked (Lv${partTierUnlockLevel(tier)})</button>`
              : isOwned
                ? `<button class="part-btn" data-buy="${slot.id}:${tier}">Equip</button>`
                : `<button class="part-btn" data-buy="${slot.id}:${tier}">Buy ${opt.price}c</button>`;
          return `<div class="store-card ${isEq ? 'equipped' : ''}">
            <div class="store-swatch" style="background:linear-gradient(135deg,#161b24,#2b3445);font-size:13px;letter-spacing:.1em;color:#ffb27a">${slot.name.toUpperCase()} · T${tier + 1}</div>
            <b>${opt.name}</b>
            <div class="sc-desc">${opt.blurb}</div>
            <div class="sc-mods">${this.partModsText(opt.mods) || 'Factory baseline'}</div>
            <div class="sc-actions">${btn}</div>
          </div>`;
        });
      }).join('');
    } else {
      const items = COSMETIC_CATALOG.filter(i => i.cat === this.storeCategory);
      gridHtml = items.map(item => {
        const owned = item.price === 0 || s.ownedCosmetics.includes(item.id);
        const eq = this.isCosmeticEquipped(item);
        const btn = eq
          ? `<button class="part-btn installed" disabled>Equipped</button>`
          : owned
            ? `<button class="part-btn" data-cos-buy="${item.id}">Equip</button>`
            : `<button class="part-btn" data-cos-buy="${item.id}">Buy ${item.price}c</button>`;
        const canPrev = item.slot === 'paint' || item.slot === 'rim' || item.slot === 'finish';
        return `<div class="store-card ${eq ? 'equipped' : ''}">
          <div class="store-swatch" style="background:${item.swatch}"></div>
          <b>${item.name}</b>
          <div class="sc-desc">${item.desc}</div>
          <div class="sc-mods">${item.price === 0 ? 'Included' : owned ? 'Owned' : `${item.price} coins`}</div>
          <div class="sc-actions">${canPrev ? `<button class="part-btn" data-cos-prev="${item.id}">Preview</button>` : ''}${btn}</div>
        </div>`;
      }).join('');
    }

    this.el('store-list').innerHTML = gridHtml;
    this.el('tasks-list').innerHTML = TASKS.map(t => {
      const claimed = s.claimedTasks.includes(t.id);
      const done = t.check(s);
      const btn = claimed
        ? `<button class="part-btn installed" disabled>Claimed</button>`
        : done
          ? `<button class="part-btn" data-claim="${t.id}">Claim ${t.reward}c</button>`
          : `<button class="part-btn" disabled>${t.reward}c</button>`;
      return `<div class="part-opt" style="margin-bottom:8px"><div class="po-info"><b>${t.name}</b><span>${t.desc}</span></div>${btn}</div>`;
    }).join('');

    this.root.querySelectorAll<HTMLElement>('[data-car-buy]').forEach(b => b.addEventListener('click', () => this.buyOrEquipCar(b.dataset.carBuy as CarId)));
    this.root.querySelectorAll<HTMLElement>('[data-car-prev]').forEach(b => b.addEventListener('click', () => {
      const cid = b.dataset.carPrev as CarId;
      this.storePreviewOverride = { carId: cid, color: CARS[cid].defaultColor };
      this.rebuildMenuPreview(true);
    }));
    this.root.querySelectorAll<HTMLElement>('[data-cos-buy]').forEach(b => b.addEventListener('click', () => this.buyOrEquipCosmetic(b.dataset.cosBuy || '')));
    this.root.querySelectorAll<HTMLElement>('[data-cos-prev]').forEach(b => b.addEventListener('click', () => {
      const item = COSMETIC_CATALOG.find(i => i.id === b.dataset.cosPrev);
      if (!item) return;
      this.storePreviewOverride = {
        color: item.slot === 'paint' ? Number(item.value) : undefined,
        rimColor: item.slot === 'rim' ? Number(item.value) : undefined,
        finish: item.slot === 'finish' ? item.value as 'gloss' | 'matte' | 'metallic' : undefined,
      };
      this.rebuildMenuPreview(true);
    }));
    this.root.querySelectorAll<HTMLElement>('[data-buy]').forEach(b => b.addEventListener('click', () => {
      const [sid, tier] = (b.dataset.buy || '').split(':');
      this.buyOrEquipPart(sid, Number(tier));
    }));
    this.root.querySelectorAll<HTMLElement>('[data-claim]').forEach(b => b.addEventListener('click', () => this.claimTask(b.dataset.claim || '')));
  }

  private renderBuilder() {
    const s = this.save;
    const base = CARS[s.carId];
    const cur = effectiveSpec(base, s.build);
    const bStats = displayStats(base);
    const cStats = displayStats(cur);
    this.el('builder-car').textContent = base.name;
    this.el('builder-coins').textContent = `${s.coins} coins`;
    const row = (label: string, cap: number, b: number, c: number, unit: string) => {
      const d = c - b;
      const delta = d === 0 ? '' : `<span class="delta ${d < 0 ? 'neg' : ''}">${d > 0 ? '+' : ''}${d}${unit}</span>`;
      return `<div class="stat-compare"><span>${label}</span><div class="stat-bar"><i style="width:${clamp(c / cap * 100, 2, 100)}%"></i></div><b>${c}${unit} ${delta}</b></div>`;
    };
    this.el('builder-stats').innerHTML = `
      <div class="hud-label">Build stats — ${base.name}</div>
      ${row('Top speed', 330, bStats.top, cStats.top, ' km/h')}
      ${row('Accel', 75, bStats.accel, cStats.accel, '')}
      ${row('Handling', 150, bStats.handling, cStats.handling, '')}
      ${row('Braking', 130, bStats.brake, cStats.brake, '')}
      ${row('Heat', 45, bStats.heat, cStats.heat, '')}
      <p style="font-size:12px;color:#8fa2b8;line-height:1.55;margin:14px 0 0">Heat-soak: hard builds run hot. Cooling parts shed heat; over 85% the ECU pulls power. Excess heat cancels out big turbos on long races.</p>`;
    const html = PART_SLOTS.map(slot => {
      const owned = s.ownedParts[slot.id] || 0;
      const equipped = s.build[slot.id] || 0;
      const rows = slot.options.map((opt, tier) => {
        const locked = tier >= 2 && s.unlockedLevel < partTierUnlockLevel(tier);
        const isOwned = owned >= tier;
        const isEq = equipped === tier;
        const btn = isEq
          ? `<button class="part-btn installed" disabled>Installed</button>`
          : locked
            ? `<button class="part-btn" disabled>Level ${partTierUnlockLevel(tier)}</button>`
            : isOwned
              ? `<button class="part-btn" data-buy="${slot.id}:${tier}">Equip</button>`
              : `<button class="part-btn" data-buy="${slot.id}:${tier}">Buy ${opt.price}c</button>`;
        return `<div class="part-opt ${isEq ? 'equipped' : ''}">
          <div class="po-info"><b>${opt.name}</b><span>${opt.blurb}</span></div>
          <div class="po-mods">${this.partModsText(opt.mods)}</div>${btn}</div>`;
      }).join('');
      return `<div class="part-slot panel"><h4>${slot.name}</h4><p class="slot-desc">Tier ${equipped + 1} of 4 installed</p>${rows}</div>`;
    }).join('');
    this.el('builder-list').innerHTML = html;
    this.root.querySelectorAll<HTMLElement>('#builder-list [data-buy]').forEach(b => b.addEventListener('click', () => {
      const [sid, tier] = (b.dataset.buy || '').split(':');
      this.buyOrEquipPart(sid, Number(tier));
    }));
  }

  private toast(title: string, sub: string) {
    const wrap = this.el('toasts');
    const div = document.createElement('div');
    div.className = 'toast';
    div.innerHTML = `<div class="medal">&#9733;</div><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    wrap.appendChild(div);
    setTimeout(() => { div.style.opacity = '0'; div.style.transition = 'opacity .4s'; setTimeout(() => div.remove(), 450); }, 3600);
    while (wrap.children.length > 3) wrap.firstChild?.remove();
  }

  private unlockAchievement(id: string): boolean {
    if (this.save.achievements.includes(id)) return false;
    this.save.achievements.push(id);
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (def) {
      this.newAchievements.push(def.name);
      this.toast('Achievement unlocked', `${def.name} — ${def.desc}`);
      this.audio.beep(880, 0.12, 0.1, 'sine');
      setTimeout(() => this.audio.beep(1320, 0.16, 0.09, 'sine'), 120);
    }
    this.saveNow();
    return true;
  }

  private showMessage(big: string, sub: string, dur = 2) {
    const token = ++this.msgToken;
    this.msgUntil = this.timeNow + dur * 1000;
    const elx = this.el('center-msg');
    elx.innerHTML = `${big.includes('cd-lights') ? big : `<div class="big">${big}</div>`}${sub ? `<div class="sub">${sub}</div>` : ''}`;
    elx.classList.remove('hidden');
    setTimeout(() => { if (this.msgToken === token) elx.classList.add('hidden'); }, dur * 1000 + 30);
  }

  /* ---------------- scene lifecycle ---------------- */

  private disposeObject(obj: THREE.Object3D) {
    obj.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.geometry && !m.geometry.userData?.__sharedTemplate) m.geometry.dispose();
      const disposeMat = (x: any) => {
        if (!x || x.userData?.__sharedTemplate) return;
        x.dispose?.();
      };
      const mat = (m as any).material;
      if (Array.isArray(mat)) mat.forEach(disposeMat);
      else disposeMat(mat);
    });
  }

  private teardownScene() {
    this.playerSpot = null;
    this.playerVolBeams = [];
    this.underglowLight = null;
    this.lastCubePos.set(1e9, 0, 0);
    if (this.tracks) { this.tracks.dispose(); this.tracks = null; }
    if (this.ctx) { disposeScene(this.ctx.scene); this.ctx = null; }
    this.racers = []; this.player = null; this.traffic = []; this.obstacles = []; this.oils = [];
    this.smoke = null; this.sparks = null; this.camInit = false;
  }

  private setupSceneContext(level: number): SceneContext {
    const cfg = levelConfig(level);
    const waterRes = this.save.quality === 'low' ? 0 : this.save.quality === 'medium' ? 512 : 1024;
    const ctx = buildScene(cfg.track, waterRes);
    if (this.renderPass) this.renderPass.scene = ctx.scene;
    if (cfg.track === 'mountain' && this.hdriTex) {
      ctx.scene.background = this.hdriTex;
      const dome = ctx.scene.getObjectByName('skyDome');
      if (dome) dome.visible = false;
    }
    this.renderer.toneMappingExposure = ENVS[cfg.track].exposure;
    this.smoke = new ParticleSystem(900, false);
    this.sparks = new ParticleSystem(500, true);
    const pScale = (this.renderer.domElement.height || window.innerHeight) * 0.82;
    this.smoke.setScale(pScale); this.sparks.setScale(pScale);
    ctx.scene.add(this.smoke.points, this.sparks.points);
    this.ctx = ctx;
    this.applyQuality();
    return ctx;
  }

  private sharedDraco: DRACOLoader | null = null;
  private sharedGltf: GLTFLoader | null = null;
  private sharedHdr: HDRLoader | null = null;
  private carLoadPromises: Partial<Record<CarId, Promise<void>>> = {};
  private hdriLoadPromises: Partial<Record<'forest' | 'cloudy' | 'sunset' | 'night', Promise<void>>> = {};
  private envLoadPromises: Partial<Record<EnvId, Promise<void>>> = {};
  private envAssetsLoaded: Partial<Record<EnvId, boolean>> = {};
  private destroyedShown = false;

  private getDraco(): DRACOLoader {
    if (!this.sharedDraco) {
      this.sharedDraco = new DRACOLoader();
      this.sharedDraco.setDecoderPath('/draco/');
    }
    return this.sharedDraco;
  }

  private getGltf(): GLTFLoader {
    if (!this.sharedGltf) {
      this.sharedGltf = new GLTFLoader();
      this.sharedGltf.setDRACOLoader(this.getDraco());
    }
    return this.sharedGltf;
  }

  private getHdr(): HDRLoader {
    if (!this.sharedHdr) this.sharedHdr = new HDRLoader();
    return this.sharedHdr;
  }

  private perfTimings: Record<string, number> = {};
  private raceLoading = false;

  private perfLog(label: string, startMs: number) {
    if (!import.meta.env.DEV) return;
    const dur = +(performance.now() - startMs).toFixed(1);
    this.perfTimings[label] = dur;
    try {
      (window as unknown as Record<string, unknown>).__APEX_PERF__ = this.perfTimings;
      performance.mark?.(`apex:${label}`);
    } catch { /* ignore */ }
    console.info(`[Apex GP Perf] ${label}: ${dur.toFixed(1)} ms`);
  }

  private scheduleIdleCarPrefetch(queue: CarId[]) {
    if (queue.length === 0) return;
    const next = queue[0];
    const run = () => {
      // Deprioritize background work while a race is loading or actively running (no mid-race Draco stutter!).
      if (this.raceLoading || this.mode === 'race') {
        setTimeout(() => this.scheduleIdleCarPrefetch(queue), 1500);
        return;
      }
      if (realCarTemplates[next]) {
        if (this.mode === 'menu' && this.ctx) this.populateMissingMenuAi(this.ctx);
        this.scheduleIdleCarPrefetch(queue.slice(1));
        return;
      }
      void this.loadCarAsset(next)
        .catch(() => { /* optional idle prefetch: retry on next explicit selection */ })
        .finally(() => {
          if (this.mode === 'menu' && this.ctx) this.populateMissingMenuAi(this.ctx);
          this.scheduleIdleCarPrefetch(queue.slice(1));
        });
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
    if (typeof ric === 'function') ric(run, { timeout: 2500 });
    else setTimeout(run, 300);
  }

  private withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer = 0;
    const timeout = new Promise<never>((_, rej) => {
      timer = window.setTimeout(() => rej(new Error(`Timeout after ${ms}ms: ${label}`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timer));
  }

  private async init() {
    const t0 = performance.now();
    // Record HTML/JS startup offset when Navigation Timing API is available
    if (import.meta.env.DEV) {
      this.perfTimings['startup offset (ms since navigation)'] = +t0.toFixed(1);
    }
    // Priority 1 & 2: Load ONLY the selected approved GLB car + active menu track assets in parallel.
    // Real weighted progress + timeouts prevent indefinite 3% stalls.
    const startEnv = levelConfig(this.previewLevel).track;
    this.showLoading('Loading selected vehicle & track', 5);
    const tAssets = performance.now();
    let carDone = false;
    let envPct = 0;
    const syncPct = (msg: string) => {
      const pct = Math.min(85, Math.round(5 + (carDone ? 40 : 0) + envPct * 0.4));
      this.setLoadingProgress(msg, pct);
    };
    await Promise.allSettled([
      this.loadCarAsset(this.save.carId).then(() => { carDone = true; syncPct(`Loaded ${CARS[this.save.carId].name}`); }),
      this.ensureEnvAssets(startEnv, (stage, pct) => { envPct = pct; syncPct(stage); }),
    ]);
    if (!realCarTemplates[this.save.carId]) {
      this.showLoadingError(`Failed to load ${CARS[this.save.carId].name} — check connection and retry.`, () => { void this.init(); });
      return;
    }
    this.perfLog('initial car + env assets', tAssets);
    this.setLoadingProgress('Preparing scene & lighting', 90);
    const tScene = performance.now();
    await this.loadMenuScene(this.previewLevel, true);
    this.perfLog('menu scene build', tScene);
    if (this.ctx) {
      this.applyWeather();
      this.setLoadingProgress('Compiling shaders', 95);
      // Compile only active menu shaders behind the loading screen (prefer compileAsync when supported).
      const tCompile = performance.now();
      try {
        const rAny = this.renderer as unknown as { compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void> };
        if (typeof rAny.compileAsync === 'function') await rAny.compileAsync(this.ctx.scene, this.camera);
        else this.renderer.compile(this.ctx.scene, this.camera);
      } catch { /* ignore */ }
      this.perfLog('initial shader compile', tCompile);
    }
    this.rebuildMenuPreview(true);
    this.setLoadingProgress('Ready', 100);
    this.hideLoading();
    this.perfLog('TOTAL time to interactive menu', t0);

    // Priority 3: Sequentially prefetch remaining 3 approved GLBs during browser idle time (no burst contention!).
    const rest = CAR_ORDER.filter(id => id !== this.save.carId);
    this.scheduleIdleCarPrefetch(rest);
  }

  private async loadCarAsset(carId?: CarId): Promise<void> {
    const targetId = carId ?? this.save.carId;
    if (realCarTemplates[targetId]) return;
    const inflight = this.carLoadPromises[targetId];
    if (inflight) return inflight;
    const url = CAR_GLB_PATHS[targetId];
    const t0 = performance.now();
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 20000);
    const p = (async () => {
      try {
        // Stage 1 & 2: AbortController genuinely cancels network fetch + body download on timeout.
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
        this.perfLog(`car GLB ${targetId} fetch`, t0);
        const tDl = performance.now();
        const buf = await res.arrayBuffer();
        window.clearTimeout(timer); // Clear network timeout before parsing (parse/Draco cannot be aborted mid-flight).
        this.perfLog(`car GLB ${targetId} download`, tDl);
        // Stage 3 & 4: Parse GLB & decode Draco geometry (non-cancellable once bytes arrive).
        const tParse = performance.now();
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          this.getGltf().parse(buf, '', resolve, reject);
        });
        markSharedTemplate(gltf.scene);
        realCarTemplates[targetId] = gltf.scene;
        this.perfLog(`car GLB ${targetId} parse+decode`, tParse);
      } catch (err) {
        delete this.carLoadPromises[targetId];
        const msg = err instanceof DOMException && err.name === 'AbortError'
          ? `Network timeout after 20000ms loading ${url}`
          : err instanceof Error ? err.message : String(err);
        console.warn(`[Apex GP] Failed to load car GLB (${url}): ${msg}`);
        throw new Error(msg);
      } finally {
        window.clearTimeout(timer);
      }
    })();
    this.carLoadPromises[targetId] = p;
    return p;
  }

  private async loadHdriOnce(key: 'forest' | 'cloudy' | 'sunset' | 'night', url: string): Promise<void> {
    if (this.pmremByWeather[key]) return;
    const inflight = this.hdriLoadPromises[key];
    if (inflight) return inflight;
    const t0 = performance.now();
    const p = this.withTimeout(this.getHdr().loadAsync(url), 15000, url)
      .then(tex => {
        this.perfLog(`HDRI ${key} download`, t0);
        const tPm = performance.now();
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const pm = new THREE.PMREMGenerator(this.renderer);
        const baked = pm.fromEquirectangular(tex).texture;
        pm.dispose();
        // Single PMREM bake reused everywhere (no duplicate GPU bake!)
        this.pmremByWeather[key] = baked;
        if (key === 'forest') { this.hdriTex = tex; this.envTexByEnv.mountain = baked; }
        if (key === 'sunset') this.envTexByEnv.desert = baked;
        if (key === 'night') this.envTexByEnv.city = baked;
        this.perfLog(`HDRI ${key} PMREM`, tPm);
      })
      .catch((err) => {
        delete this.hdriLoadPromises[key];
        console.warn(`[Apex GP] HDRI unavailable (${url}) — procedural sky used:`, err);
      });
    this.hdriLoadPromises[key] = p;
    return p;
  }

  /** Loads ONLY the textures, models, and HDRI required for the selected track — deduplicated & in parallel! */
  private async ensureEnvAssets(envId: EnvId, onProgress?: (stage: string, pct: number) => void): Promise<void> {
    if (this.envAssetsLoaded[envId]) { onProgress?.('Ready', 100); return; }
    const inflight = this.envLoadPromises[envId];
    if (inflight) return inflight;
    const promise = this.loadEnvAssetsImpl(envId, onProgress);
    this.envLoadPromises[envId] = promise;
    try { await promise; } finally { delete this.envLoadPromises[envId]; }
  }

  private async loadEnvAssetsImpl(envId: EnvId, onProgress?: (stage: string, pct: number) => void) {
    const tl = new THREE.TextureLoader();
    const loadTex = (url: string, srgb: boolean) => new Promise<THREE.Texture | null>((res) => {
      tl.load(url, t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 8;
        res(t);
      }, undefined, () => res(null));
    });
    const B = '/assets/textures/';
    const gltfLoader = this.getGltf();

    const tasks: Promise<void>[] = [];
    // Shared asphalt PBR maps
    if (!realTextures.asphalt.normal) {
      tasks.push(Promise.all([
        loadTex(`${B}asphalt/Asphalt001_1K-JPG_NormalGL.jpg`, false),
        loadTex(`${B}asphalt/Asphalt001_1K-JPG_Roughness.jpg`, false),
      ]).then(([n, r]) => { realTextures.asphalt = { normal: n ?? undefined, roughness: r ?? undefined }; }));
    }
    if (envId === 'city') {
      onProgress?.('Loading city textures', 35);
      if (!realTextures.concrete.color) {
        tasks.push(Promise.all([
          loadTex(`${B}concrete/Concrete034_1K-JPG_Color.jpg`, true),
          loadTex(`${B}concrete/Concrete034_1K-JPG_NormalGL.jpg`, false),
          loadTex(`${B}concrete/Concrete034_1K-JPG_Roughness.jpg`, false),
          loadTex(`${B}facade/Facade001_1K-JPG_Color.jpg`, true),
        ]).then(([c, n, r, f]) => {
          realTextures.concrete = { color: c ?? undefined, normal: n ?? undefined, roughness: r ?? undefined };
          realTextures.facade = { color: f ?? undefined };
        }));
      }
      tasks.push(this.loadHdriOnce('night', '/assets/hdri/night.hdr'));
    } else if (envId === 'desert') {
      onProgress?.('Loading desert lighting', 45);
      tasks.push(this.loadHdriOnce('sunset', '/assets/hdri/sunset.hdr'));
    } else {
      onProgress?.('Loading forest textures & foliage', 30);
      if (!realTextures.forestGround.color) {
        tasks.push(Promise.all([
          loadTex(`${B}forest-ground/Grass001_1K-JPG_Color.jpg`, true),
          loadTex(`${B}forest-ground/Grass001_1K-JPG_NormalGL.jpg`, false),
          loadTex(`${B}forest-ground/Grass001_1K-JPG_Roughness.jpg`, false),
          loadTex(`${B}bark/Bark002_1K-JPG_Color.jpg`, true),
          loadTex(`${B}bark/Bark002_1K-JPG_NormalGL.jpg`, false),
          loadTex(`${B}bark/Bark002_1K-JPG_Roughness.jpg`, false),
          loadTex(`${B}gravel/Gravel001_1K-JPG_Color.jpg`, true),
          loadTex(`${B}cliff/Rock028_1K-JPG_Color.jpg`, true),
        ]).then(([fgC, fgN, fgR, bkC, bkN, bkR, grC, clC]) => {
          realTextures.forestGround = { color: fgC ?? undefined, normal: fgN ?? undefined, roughness: fgR ?? undefined };
          for (const t of [bkC, bkN, bkR]) t?.repeat.set(2, 2);
          realTextures.bark = { color: bkC ?? undefined, normal: bkN ?? undefined, roughness: bkR ?? undefined };
          realTextures.gravel = { color: grC ?? undefined };
          realTextures.cliff = { color: clC ?? undefined };
        }));
      }
      const loadRock = async (url: string): Promise<THREE.Object3D> => {
        const g = await gltfLoader.loadAsync(url);
        const root = g.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const wrap = new THREE.Group();
        root.position.set(-center.x, -box.min.y, -center.z);
        wrap.add(root);
        wrap.scale.setScalar(2 / (Math.max(size.x, size.y, size.z) || 1));
        return wrap;
      };
      if (!realRockTemplates.rock07) tasks.push(loadRock('/assets/models/rock_07/rock_07_1k.gltf').then(r => { markSharedTemplate(r); realRockTemplates.rock07 = r; }).catch(() => {}));
      if (!realRockTemplates.stone01) tasks.push(loadRock('/assets/models/stone_01/stone_01_1k.gltf').then(r => { markSharedTemplate(r); realRockTemplates.stone01 = r; }).catch(() => {}));
      if (!realTreeTemplate.scene) {
        tasks.push(gltfLoader.loadAsync('/assets/models/pine-tree.glb').then(g => {
          const root = g.scene;
          const box = new THREE.Box3().setFromObject(root);
          const tsize = new THREE.Vector3(); box.getSize(tsize);
          const tcenter = new THREE.Vector3(); box.getCenter(tcenter);
          const wrap = new THREE.Group();
          root.position.set(-tcenter.x, -box.min.y, -tcenter.z);
          wrap.add(root);
          wrap.scale.setScalar(1 / Math.max(tsize.y, 0.001));
          markSharedTemplate(wrap);
          realTreeTemplate.scene = wrap;
        }).catch(() => { console.warn('[Apex GP] pine-tree.glb missing — procedural pines used.'); }));
      }
      if (!realBushTemplate.scene) tasks.push(gltfLoader.loadAsync('/assets/models/bush/anthurium_botany_01_1k.gltf').then(g => { markSharedTemplate(g.scene); realBushTemplate.scene = g.scene; }).catch(() => {}));
      if (!realFernTemplate.scene) tasks.push(gltfLoader.loadAsync('/assets/models/fern/fern_02_1k.gltf').then(g => { markSharedTemplate(g.scene); realFernTemplate.scene = g.scene; }).catch(() => {}));
      tasks.push(this.loadHdriOnce('forest', '/assets/hdri/forest.hdr'));
    }

    let done = 0;
    const total = Math.max(1, tasks.length);
    await Promise.all(tasks.map(t => t.finally(() => {
      done++;
      onProgress?.(`Loading ${ENVS[envId].name} assets`, 20 + (done / total) * 60);
    })));
    this.envAssetsLoaded[envId] = true;
    onProgress?.('Preparing racing environment', 85);
  }

  private async loadMenuScene(level: number, first = false) {
    if (!first) this.showLoading('Building track');
    await this.nextFrame();
    this.teardownScene();
    const ctx = this.setupSceneContext(level);
    this.mode = 'menu';
    this.createGrid(ctx, true);
    this.hideLoading();
    this.refreshVisibility();
    void level;
  }

  /* ---------------- racers ---------------- */

  private makePlayerVisual(spec: CarSpec, color: number): CarVisual {
    const glb = buildGlbCar(spec.id, color, this.save.wheelStyle, this.save.wheelColor);
    if (glb) return glb;
    // STRICT: Never substitute another car model or legacy placeholder.
    throw new Error(`[Apex GP] Selected GLB car model is not loaded: ${CAR_GLB_PATHS[spec.id]}`);
  }

  private makeRacer(name: string, isPlayer: boolean, spec: CarSpec, color: number, css: string, style: DriverStyle | 'player', scene: THREE.Scene): Racer {
    const RIM_TINTS = [0xffffff, 0x8a8f96, 0x3d4046, 0xd8a94e];
    const ws = isPlayer ? this.save.wheelStyle : Math.floor(Math.random() * 4);
    const wc = isPlayer ? this.save.wheelColor : RIM_TINTS[Math.floor(Math.random() * 4)];
    const vis = buildGlbCar(spec.id, color, ws, wc) ?? this.makePlayerVisual(spec, color);
    scene.add(vis.group);
    const g = vis.group;
    g.rotation.order = 'YXZ';
    return {
      name, isPlayer, spec, vis, style, cssColor: css,
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0,
      vf: 0, vr: 0, yawRate: 0, longAccel: 0, steerAngle: 0, steerSmooth: 0,
      lastIdx: 0, cum: 0, lat: 0, onRoad: true, onShoulder: false, groundY: 0, visY: 0, slope: 0, oilT: 0,
      damage: 0, collisionsLap: 0, damageAtLapStart: 0, collisionsTotal: 0,
      lapStart: null, lastLap: null, bestLap: null, lapsDone: 0, nextBoundary: 0,
      finished: false, finishTime: 0, position: 6,
      nitro: isPlayer ? 55 : 40 + Math.random() * 30, nitroActive: false,
      drifting: false, driftTime: 0, driftChain: 0,
      skill: 1, topSpeedMul: 1, accelMul: 1,
      desiredLat: 0, mistakeT: 5 + Math.random() * 6, mistakeUntil: 0, mistakeLane: 0,
      stuckT: 0, reverseUntil: 0, driftSkillT: 4 + Math.random() * 6, handbrakeUntil: 0, nitroUntil: 0, aiTimer: 0,
      smokeAcc: 0, exhaustAcc: 0, dustAcc: 0, brakeAcc: 0, flameAcc: 0, damageAcc: 0, sandAcc: 0,
      heat: 0, airborne: false, airY: 0, vy: 0, splashed: false, inWater: false, wasInWater: false, defend: false,
      bodyRoll: 0, bodyPitch: 0, brakeVis: 0, lastHitT: -9, wrongT: 0, seed: Math.random() * 100,
      input: zeroInput(), aiInputObj: zeroInput(),
    };
  }

  private placeOnGrid(r: Racer, slot: number, td: TrackData) {
    const back = 16 + Math.floor(slot / 2) * 9;
    const idx = ((td.count - back) % td.count + td.count) % td.count;
    const lateral = slot % 2 === 0 ? -3.3 : 3.3; // positive = left
    const c = td.pts[idx], nv = td.nor[idx];
    r.pos.set(c.x + nv.x * lateral, c.y, c.z + nv.z * lateral);
    r.yaw = td.heading[idx];
    r.vel.set(0, 0, 0);
    r.lastIdx = idx; r.cum = -back;
    r.lat = lateral; r.onRoad = true; r.groundY = c.y; r.visY = c.y;
    r.nextBoundary = td.count;
    r.desiredLat = lateral;
    r.vis.group.position.copy(r.pos);
    r.vis.group.rotation.set(0, r.yaw, 0);
  }

  private populateMissingMenuAi(ctx: SceneContext) {
    const td = ctx.td;
    const aiSlots = PLAYER_GRID_SLOTS.filter(s => s !== PLAYER_SLOT);
    const existing = new Set(this.racers.filter(r => !r.isPlayer).map(r => r.name));
    AI_DEFS.forEach((def, i) => {
      if (existing.has(def.name) || !realCarTemplates[def.car]) return;
      const r = this.makeRacer(def.name, false, CARS[def.car], def.color, def.css, def.style, ctx.scene);
      this.placeOnGrid(r, aiSlots[i], td);
      this.racers.push(r);
      ctx.aoDecals.push(r.vis.contactShadow);
    });
  }

  private createGrid(ctx: SceneContext, menu: boolean) {
    const td = ctx.td;
    this.racers = [];
    const aiSlots = PLAYER_GRID_SLOTS.filter(s => s !== PLAYER_SLOT);
    const player = this.makeRacer('You', true, effectiveSpec(CARS[this.save.carId], this.save.build), this.garageColor, '#ff6a26', 'player', ctx.scene);
    this.placeOnGrid(player, PLAYER_SLOT, td);
    this.racers.push(player);
    this.player = player;
    AI_DEFS.forEach((def, i) => {
      // On initial menu load, spawn only AI cars whose approved GLB is already loaded (never substitute fakes).
      if (menu && !realCarTemplates[def.car]) return;
      const r = this.makeRacer(def.name, false, CARS[def.car], def.color, def.css, def.style, ctx.scene);
      this.placeOnGrid(r, aiSlots[i], td);
      this.racers.push(r);
    });
    for (const r of this.racers) ctx.aoDecals.push(r.vis.contactShadow);
    if (menu) {
      // parked: keep physics state inert
      for (const r of this.racers) { r.vis.group.position.set(r.pos.x, r.pos.y, r.pos.z); r.vis.group.rotation.set(0, r.yaw, 0); }
    }
  }

  /* ---------------- race setup ---------------- */

  private async startRace(level: number) {
    const t0 = performance.now();
    this.raceLoading = true;
    try {
      const cfg = levelConfig(level);
      this.audio.init();
      this.showLoading(`Preparing ${ENVS[cfg.track].name}`, 12);
      // Load only the player's car + unique AI car models actually on this race grid + selected track assets.
      const requiredCars = Array.from(new Set<CarId>([this.save.carId, ...AI_DEFS.map(d => d.car)]));
      const results = await Promise.allSettled([
        ...requiredCars.map(id => this.loadCarAsset(id)),
        this.ensureEnvAssets(cfg.track, (stage, pct) => this.setLoadingProgress(stage, pct)),
      ]);
      const missingCar = requiredCars.find(id => !realCarTemplates[id]);
      if (missingCar) {
        const failed = results.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined;
        console.warn('[Apex GP] Race load failed:', failed?.reason ?? missingCar);
        this.showLoadingError(`Failed to load ${CARS[missingCar].name} — check connection and retry.`, () => { void this.startRace(level); });
        return;
      }
      this.setLoadingProgress('Building track & physics', 90);
      await this.nextFrame();
      this.teardownScene();
      const ctx = this.setupSceneContext(level);
      this.perfLog(`race init (${cfg.track})`, t0);
      this.setupRaceState(ctx, cfg);
    } finally {
      this.raceLoading = false;
    }
  }

  private setupRaceState(ctx: SceneContext, cfg: LevelCfg) {
    this.mode = 'race';
    this.raceCfg = cfg;
    this.raceState = 'countdown';
    this.countdownT = 3.2; this.lastBeep = 99;
    this.raceTime = 0; this.paused = false;
    this.resultsDone = false; this.finishDelay = 0;
    this.destroyedShown = false;
    this.newAchievements = []; this.newUnlockNotes = [];
    this.stDriftScore = 0; this.stNitroTime = 0; this.stOvertakes = 0; this.stTopSpeed = 0;
    this.stCleanLaps = 0; this.stJumps = 0; this.stuckPlayerT = 0; this.lastGear = '';
    this.prevPlayerPos = 6;
    this.createGrid(ctx, false);
    // AI skill from level
    for (const r of this.racers) {
      if (r.isPlayer) continue;
      const def = AI_DEFS.find(d => d.name === r.name)!;
      const styleVar = r.style === 'aggressive' ? 1.015 : r.style === 'careful' ? 0.99 : 1.0;
      r.skill = clamp(cfg.aiSkill * def.skillVar * styleVar, 0.5, 1.12);
      r.defend = !!def.defend;
      r.topSpeedMul = r.skill;
      r.accelMul = 0.62 + r.skill * 0.42;
      r.mistakeT = 4 + Math.random() * 8 / Math.max(0.5, cfg.aiSkill);
    }
    if (this.player) {
      this.player.skill = 1; this.player.topSpeedMul = 1; this.player.accelMul = 1;
      // Apply equipped Store cosmetics (paint finish, smoke color, headlight tint, underglow)
      const cos = this.save.cosmetics;
      this.smokeColor.setHex(cos.smoke || 0xb8bcc2);
      const pm = this.player.vis.paintMat;
      applyCarPaintFinish(pm, this.player.spec.id, cos.finish);
      // Projector headlight SpotLight + volumetric beam cones (cached to avoid per-frame traverse!)
      const spot = new THREE.SpotLight(cos.headlight || 0xffe8bf, ENVS[cfg.track].headlight, 150, 0.5, 0.55, 1.35);
      spot.position.set(0, 0.9, 1.6);
      spot.target.position.set(0, 0, 26);
      this.player.vis.group.add(spot, spot.target);
      this.playerSpot = spot;
      this.playerVolBeams = [];
      if (cos.underglow) {
        const ug = new THREE.PointLight(cos.underglow, 18, 8.5, 1.4);
        ug.position.set(0, 0.22, 0);
        this.player.vis.group.add(ug);
        this.underglowLight = ug;
      } else {
        this.underglowLight = null;
      }
      for (const hx of [-0.62, 0.62]) {
        const beam = createVolumetricBeamCone(24, 2.75);
        beam.position.set(hx, 0.68, 2.05);
        beam.rotation.x = 0.08; // gently aimed down toward road surface
        this.player.vis.group.add(beam);
        this.playerVolBeams.push(beam);
      }
    }
    this.buildRaceObstacles(ctx, cfg);
    this.buildTraffic(ctx, cfg);
    this.tracks = new TyreTracks(900);
    this.tracks.mesh.visible = this.save.quality !== 'low';
    this.trackAcc = 0;
    ctx.scene.add(this.tracks.mesh);
    this.screen = 'none';
    this.camInit = false;
    this.el('hud-lap').textContent = `1/${cfg.laps}`;
    this.refreshVisibility();
    this.hideLoading();
    this.updateCountdownUI(true);
  }

  private buildRaceObstacles(ctx: SceneContext, cfg: LevelCfg) {
    const td = ctx.td; const scene = ctx.scene;
    const rnd = mulberry32(cfg.n * 7919 + 13);
    const grp = new THREE.Group(); scene.add(grp);
    const stripeTex = (() => {
      // diagonal hazard stripes
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const c = cv.getContext('2d')!;
      c.fillStyle = '#e8b400'; c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#16181c';
      for (let i = -2; i < 6; i++) { c.save(); c.translate(i * 36, 0); c.rotate(Math.PI / 5); c.fillRect(-9, -40, 18, 220); c.restore(); }
      // patchy rust and grime over the paint
      const rr = mulberry32(88);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(${120 + rr() * 60},${62 + rr() * 34},30,${0.12 + rr() * 0.3})`;
        c.beginPath(); c.ellipse(rr() * 128, rr() * 128, 1 + rr() * 5, 1 + rr() * 3, rr() * 3, 0, 7); c.fill();
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    })();
    const rustTex = (() => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const c = cv.getContext('2d')!;
      const rr = mulberry32(123);
      c.fillStyle = '#969ca1'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(${110 + rr() * 60},${112 + rr() * 55},${108 + rr() * 50},${0.1 + rr() * 0.16})`; c.beginPath(); c.ellipse(rr() * 256, rr() * 256, 4 + rr() * 22, 3 + rr() * 12, rr() * 3, 0, 7); c.fill(); }
      for (let i = 0; i < 90; i++) { // rust patches
        c.fillStyle = `rgba(${128 + rr() * 55},${64 + rr() * 34},28,${0.18 + rr() * 0.4})`;
        c.beginPath(); c.ellipse(rr() * 256, rr() * 256, 2 + rr() * 13, 1.5 + rr() * 7, rr() * 3, 0, 7); c.fill();
      }
      for (let i = 0; i < 42; i++) { // rust streaks running down
        c.fillStyle = `rgba(122,66,32,${0.1 + rr() * 0.22})`;
        const x = rr() * 256; c.fillRect(x, rr() * 150, 1.5 + rr() * 3, 30 + rr() * 90);
      }
      for (let i = 0; i < 2600; i++) { const v = 70 + Math.floor(rr() * 110); c.fillStyle = `rgba(${v},${v},${v},0.18)`; c.fillRect(rr() * 256, rr() * 256, 1.4, 1.4); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    })();
    const concreteMat = new THREE.MeshStandardMaterial({ map: rustTex, bumpMap: rustTex, bumpScale: 0.5, roughness: 0.94 });
    const stripeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.82 });
    addFresnelRim(concreteMat, 0xffe0b8, 0.22);
    addFresnelRim(stripeMat, 0xffffff, 0.3);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.95 });
    const tirePaintMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, roughness: 0.8 });
    const coneGeo = new THREE.ConeGeometry(0.34, 0.78, 12); coneGeo.translate(0, 0.39, 0);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xd8541e, roughness: 0.7, emissive: 0x521d00, emissiveIntensity: 0.35 });
    addFresnelRim(coneMat, 0xffb36b, 0.45);
    const coneBandGeo = new THREE.CylinderGeometry(0.2, 0.26, 0.18, 12); coneBandGeo.translate(0, 0.42, 0);
    const coneBandMat = new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: 0.5 });
    const rockMat = addFresnelRim(rockMaterial.clone(), 0xffd9a8, 0.3);
    this.constructionMat = new THREE.MeshStandardMaterial({ color: 0x331a00, emissive: 0xff9a1e, emissiveIntensity: 2 });

    const addObstacle = (pos: THREE.Vector3, radius: number, damageMul: number, idxF: number, lat: number, along = 0) => {
      const rawIdx = Math.round(idxF + along / td.spacing);
      const idx = ((rawIdx % td.count) + td.count) % td.count;
      this.obstacles.push({ pos: pos.clone(), radius, damageMul, idx, lat });
    };
    const place = (idxF: number, lateral: number, along = 0) => {
      const p = this.t3, t = this.t4;
      td.sampleAt(idxF, p, t, this.t1);
      const pos = new THREE.Vector3(p.x + this.t1.x * lateral + t.x * along, p.y, p.z + this.t1.z * lateral + t.z * along);
      return { pos, heading: Math.atan2(t.x, t.z) };
    };

    const groups = cfg.obstacleGroups;
    for (let k = 0; k < groups; k++) {
      let idxF = ((k + 0.35 + rnd() * 0.5) / groups) * td.count;
      if (idxF < 60 || idxF > td.count - 60) idxF = (idxF + 130) % td.count;
      const idx = Math.floor(idxF) % td.count;
      const curv = td.curvature[idx];
      const kind = k % 4;
      if (kind === 0) {
        // tyre stack on the outside of the apex (or a random edge in the city)
        const side = Math.abs(curv) > 0.004 ? (curv > 0 ? -1 : 1) : (k % 2 ? 1 : -1);
        const lat = side * (td.halfWidth + 2.1); // runoff only — nothing on the racing surface
        for (const along of [-2.6, 0, 2.6]) {
          const { pos } = place(idxF, lat, along);
          for (let s = 0; s < 3; s++) {
            const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.24, 10, 20), s === 2 ? tirePaintMat : tireMat);
            tire.rotation.x = Math.PI / 2; tire.position.set(pos.x, pos.y + 0.24 + s * 0.42, pos.z);
            tire.castShadow = true; tire.receiveShadow = true; grp.add(tire);
          }
          addObstacle(pos, 0.95, 1, idxF, lat, along);
        }
      } else if (kind === 1) {
        // concrete barrier jutting into one lane
        const lat = (k % 8 < 4 ? -1 : 1) * (td.halfWidth + 3.4);
        const { pos, heading } = place(idxF, lat);
        const barrier = new THREE.Group();
        const block = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.6), concreteMat);
        block.position.y = 0.48; block.castShadow = true; block.receiveShadow = true; barrier.add(block);
        const face = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 0.06), stripeMat);
        face.position.set(0, 0.55, 0.33); barrier.add(face);
        const face2 = face.clone(); face2.position.z = -0.33; face2.rotation.y = Math.PI; barrier.add(face2);
        barrier.position.copy(pos); barrier.rotation.y = heading - Math.PI / 2;
        grp.add(barrier);
        addObstacle(pos, 1.3, 1.15, idxF, lat);
      } else if (kind === 2) {
        // construction zone: cone chicane + blinking barrier
        const laneSide = k % 8 < 4 ? -1 : 1;
        for (let j = 0; j < 5; j++) {
          const lat = laneSide * (td.halfWidth + 1.3 + j * 0.9);
          const { pos } = place(idxF, lat, -4 + j * 2);
          const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.set(pos.x, pos.y, pos.z); cone.castShadow = true; grp.add(cone);
          const band = new THREE.Mesh(coneBandGeo, coneBandMat); band.position.set(pos.x, pos.y, pos.z); grp.add(band);
          addObstacle(pos, 0.48, 0.12, idxF, lat, -4 + j * 2);
        }
        const { pos, heading } = place(idxF, laneSide * (td.halfWidth + 4.6), 5);
        const b = new THREE.Group();
        const block = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.55), stripeMat);
        block.position.y = 0.45; block.castShadow = true; b.add(block);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), this.constructionMat!);
        lamp.position.y = 1.25; b.add(lamp);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), concreteMat); post.position.y = 0.95; b.add(post);
        b.position.copy(pos); b.rotation.y = heading - Math.PI / 2; grp.add(b);
        addObstacle(pos, 1.15, 0.9, idxF, laneSide * (td.halfWidth + 4.6), 5);
      } else {
        // rock fall (mountain/desert) or extra tyre wall (city)
        const lat = (k % 8 < 4 ? -1 : 1) * (td.halfWidth + 3.0);
        const { pos } = place(idxF, lat);
        if (cfg.track === 'city') {
          const block = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.6), concreteMat);
          block.position.set(pos.x, pos.y + 0.45, pos.z); block.rotation.y = td.heading[idx] - Math.PI / 2; block.castShadow = true; grp.add(block);
          addObstacle(pos, 1.3, 1.1, idxF, lat);
        } else {
          const rock = new THREE.Mesh(makeRockGeometry(300 + k * 7, 1, cfg.track === 'desert' ? 'desert' : 'mountain'), rockMat);
          rock.position.set(pos.x, pos.y + 0.55, pos.z); rock.rotation.set(0, rnd() * 3, 0);
          rock.scale.set(1.5 * (1 + rnd() * 0.4), 1.25 * (0.9 + rnd() * 0.4), 1.5);
          rock.castShadow = true; rock.receiveShadow = true; grp.add(rock);
          addObstacle(pos, 1.25, 1.25, idxF, lat);
        }
      }
    }
    // lake jump ramp (desert): wedge + warning sign, aimed across the pool to the far shelf
    if (cfg.track === 'desert' && td.ramp) {
      const ramp = td.ramp;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(6.5, 0); shape.lineTo(6.5, 1.5); shape.closePath();
      const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false });
      wedgeGeo.translate(0, 0, -2.5);
      const wedge = new THREE.Mesh(wedgeGeo, stripeMat);
      wedge.position.set(ramp.x - Math.sin(ramp.yaw) * 6.5, ramp.y - 0.05, ramp.z - Math.cos(ramp.yaw) * 6.5);
      wedge.rotation.y = ramp.yaw - Math.PI / 2;
      wedge.castShadow = true; wedge.receiveShadow = true;
      grp.add(wedge);
      const signTex = (() => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
        const c = cv.getContext('2d')!;
        c.fillStyle = '#e8760f'; c.fillRect(0, 0, 256, 128);
        c.strokeStyle = '#14161a'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 120);
        c.fillStyle = '#14161a'; c.textAlign = 'center';
        c.font = '700 34px Rajdhani, sans-serif'; c.fillText('LAKE', 128, 52); c.fillText('JUMP', 128, 92);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
      })();
      const sx = ramp.x - Math.sin(ramp.yaw) * 9 + Math.cos(ramp.yaw) * 5.5;
      const sz = ramp.z - Math.cos(ramp.yaw) * 9 - Math.sin(ramp.yaw) * 5.5;
      const signGrp = new THREE.Group();
      signGrp.position.set(sx, td.groundHeightAt(sx, sz), sz);
      signGrp.rotation.y = ramp.yaw + Math.PI;
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.08), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }));
      signBoard.position.y = 1.6; signBoard.castShadow = true; signGrp.add(signBoard);
      for (const px of [-0.8, 0.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 7), concreteMat);
        post.position.set(px, 0.85, 0); signGrp.add(post);
      }
      grp.add(signGrp);
    }
    // oil spills
    const oilCount = Math.min(3 + Math.floor(cfg.n / 2), 7);
    const oilMat = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = 0; i < oilCount; i++) {
      const idxF = ((i + 0.6 + rnd() * 0.4) / oilCount) * td.count;
      const lat = (rnd() < 0.5 ? -1 : 1) * (td.halfWidth + 1.7 + rnd() * 1.5); // slicks live on the runoff edge, not the racing line
      const { pos, heading } = place(idxF, lat);
      const g = new THREE.CircleGeometry(2.1 + rnd() * 0.7, 22); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, oilMat);
      m.position.set(pos.x, pos.y + 0.04, pos.z); m.rotation.y = heading; m.receiveShadow = true; grp.add(m);
      // rainbow sheen blob
      const g2 = new THREE.CircleGeometry(1.1, 18); g2.rotateX(-Math.PI / 2);
      const m2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: 0x2a3d66, transparent: true, opacity: 0.22, depthWrite: false }));
      m2.position.set(pos.x + 0.4, pos.y + 0.05, pos.z - 0.3); m2.rotation.y = heading; grp.add(m2);
      this.oils.push({ pos: new THREE.Vector3(pos.x, 0, pos.z), radius: 2.5, idx: ((Math.round(idxF) % td.count) + td.count) % td.count, lat });
    }
  }

  private buildTraffic(ctx: SceneContext, cfg: LevelCfg) {
    const td = ctx.td;
    const rnd = mulberry32(cfg.n * 31 + 7);
    const palette = [0x8b939c, 0x5c6670, 0x707882, 0x9c8f7a, 0x4e5a66, 0xa8adb3];
    const types: CarId[] = ['sports', 'muscle', 'truck', 'sports'];
    for (let i = 0; i < cfg.traffic; i++) {
      const type = types[i % types.length];
      const spec = CARS[type];
      const vis = buildGlbCar(spec.id, palette[i % palette.length], i % 4, 0x8a8f96)
        ?? buildGlbCar('sports', palette[i % palette.length], i % 4, 0x8a8f96);
      if (!vis) continue;
      vis.group.rotation.order = 'YXZ';
      ctx.scene.add(vis.group);
      const idxF = 90 + ((i + rnd() * 0.6) / Math.max(1, cfg.traffic)) * (td.count - 180);
      const lane = i % 2 === 0 ? 5.0 : -5.0; // traffic keeps to the edge lanes
      const speed = type === 'truck' ? 9 + rnd() * 2.5 : 11 + rnd() * 4.5;
      const car: TrafficCar = { vis, spec, idxF, lane, speed, pos: new THREE.Vector3(), yaw: 0, vel: new THREE.Vector3(), seed: rnd() * 100 };
      this.positionTrafficCar(car, td);
      ctx.aoDecals.push(vis.contactShadow);
      this.traffic.push(car);
    }
  }

  private positionTrafficCar(car: TrafficCar, td: TrackData) {
    const p = this.t1, t = this.t2, nv = this.t3;
    td.sampleAt(car.idxF, p, t, nv);
    const wander = Math.sin(car.idxF * 0.01 + car.seed) * 0.5;
    car.pos.set(p.x + nv.x * (car.lane + wander), p.y, p.z + nv.z * (car.lane + wander));
    car.yaw = Math.atan2(t.x, t.z);
    car.vel.copy(t).multiplyScalar(car.speed);
    car.vis.group.position.copy(car.pos);
    car.vis.group.rotation.set(0, car.yaw, 0);
    const spin = car.speed * 0.016 * 2;
    car.vis.wheelSpin.forEach(w => { w.rotation.x += spin; });
  }

  /* ---------------- track info / physics ---------------- */

  private updateTrackInfo(r: Racer) {
    const td = this.ctx!.td;
    const prevCum = r.cum;
    const idx = td.nearestIndex(r.pos, r.lastIdx);
    let delta = idx - r.lastIdx;
    if (delta > td.count / 2) delta -= td.count;
    if (delta < -td.count / 2) delta += td.count;
    r.cum += delta;
    r.lastIdx = idx;
    const c = td.pts[idx], nv = td.nor[idx], tv = td.tan[idx];
    r.lat = (r.pos.x - c.x) * nv.x + (r.pos.z - c.z) * nv.z;
    const along = ((r.pos.x - c.x) * tv.x + (r.pos.z - c.z) * tv.z) / td.spacing;
    r.onRoad = Math.abs(r.lat) <= td.halfWidth + 0.4;
    r.onShoulder = !r.onRoad && Math.abs(r.lat) <= td.halfWidth + 9.0; // wide flat runoff zone
    const pAhead = td.pts[(((idx + 3) % td.count) + td.count) % td.count];
    const pBack = td.pts[(((idx - 3) % td.count) + td.count) % td.count];
    const run = Math.hypot(pAhead.x - pBack.x, pAhead.z - pBack.z) || 1;
    r.slope = (pAhead.y - pBack.y) / run;
    if (r.onShoulder || r.onRoad) r.groundY = c.y;
    else {
      const gy = td.groundHeightAt(r.pos.x, r.pos.z);
      const t = clamp((Math.abs(r.lat) - (td.halfWidth + 9.0)) / 6, 0, 1);
      r.groundY = lerp(c.y, gy, t * t * (3 - 2 * t));
    }
    // pool/lake water contact (desert)
    r.inWater = false;
    if (td.pool) {
      const pdx = r.pos.x - td.pool.x, pdz = r.pos.z - td.pool.z;
      r.inWater = !r.airborne && (pdx * pdx + pdz * pdz) < td.pool.r * td.pool.r;
    }
    // oil check
    r.oilT = Math.max(0, r.oilT - 0.016);
    for (const oil of this.oils) {
      const dx = r.pos.x - oil.pos.x, dz = r.pos.z - oil.pos.z;
      if (dx * dx + dz * dz < oil.radius * oil.radius) { r.oilT = 0.3; break; }
    }
    if (!this.ctx) return;
    // lap / boundary events (player messaging)
    if (prevCum < 0 && r.cum >= 0 && this.raceState === 'running') {
      r.lapStart = this.raceTime;
    }
    if (r.cum >= r.nextBoundary && prevCum < r.nextBoundary) {
      const lapNo = Math.round(r.nextBoundary / td.count);
      r.nextBoundary += td.count;
      if (r.lapStart !== null && this.raceState !== 'countdown') {
        const lt = this.raceTime - r.lapStart;
        if (lt > 5) {
          r.lastLap = lt;
          const isBest = r.bestLap === null || lt < r.bestLap;
          if (isBest) r.bestLap = lt;
          r.lapsDone = lapNo;
          if (r.isPlayer && this.raceState === 'running') {
            const clean = r.collisionsLap === 0 && (r.damage - r.damageAtLapStart) < 0.5;
            const total = this.raceCfg!.laps;
            if (lapNo >= total) { /* finish handled below */ }
            else if (lapNo === total - 1) this.showMessage('FINAL LAP', clean ? 'Clean lap! Keep it tidy' : fmtTime(lt), 2.2);
            else this.showMessage(`LAP ${lapNo + 1}`, `${fmtTime(lt)}${clean ? ' · clean lap' : ''}`, 2);
            if (isBest && lapNo >= 1) this.audio.beep(990, 0.12, 0.08, 'sine');
            if (clean) { this.unlockAchievement('clean-lap'); this.save.stats.cleanLaps++; this.stCleanLaps++; }
          }
          r.lapStart = this.raceTime;
          r.collisionsLap = 0; r.damageAtLapStart = r.damage;
        }
      }
    }
    // finished?
    if (this.raceCfg && r.cum >= this.raceCfg.laps * td.count && !r.finished && this.raceState === 'running') {
      r.finished = true; r.finishTime = this.raceTime;
      if (r.isPlayer) {
        this.raceState = 'finished';
        this.finishDelay = 1.7;
        this.showMessage('FINISH', `${ordinal(r.position)} place`, 2.4);
        this.audio.beep(880, 0.16, 0.1, 'square');
        setTimeout(() => this.audio.beep(1174, 0.2, 0.1, 'square'), 150);
      }
    }
  }

  private stepRacer(r: Racer, input: RaceInput, dt: number) {
    const td = this.ctx!.td;
    this.updateTrackInfo(r);
    const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
    // decompose velocity: forward (sin,cos), right (-cos,sin) in xz
    let vf = r.vel.x * sin + r.vel.z * cos;
    let vr = r.vel.x * -cos + r.vel.z * sin;
    const spec = r.spec;
    const dmgMul = 1 - r.damage * 0.0032;
    let maxSpeed = spec.maxSpeed * (r.isPlayer ? 1 : r.topSpeedMul) * dmgMul;
    r.nitroActive = false;
    if (input.nitro && r.nitro > 1 && input.throttle > 0) {
      r.nitroActive = true;
      r.nitro = Math.max(0, r.nitro - 34 * dt);
      maxSpeed += 11;
      if (r.isPlayer) this.stNitroTime += dt;
    } else if (r.isPlayer && r.drifting) {
      r.nitro = Math.min(100, r.nitro + 17 * dt);
    } else {
      r.nitro = Math.min(100, r.nitro + (r.isPlayer ? 1.2 : 4) * dt);
    }
    let heatFactor = 1;
    if (spec.heatGen) {
      const rate = input.throttle * (5 + spec.heatGen * 0.45) - (spec.coolRate ?? 9);
      r.heat = clamp(r.heat + rate * dt, 0, 100);
      if (r.heat > 85) heatFactor = 1 - ((r.heat - 85) / 15) * 0.45;
    }
    let longA = 0;
    if (input.throttle > 0 && vf < maxSpeed) {
      const f = clamp(1 - Math.pow(Math.max(vf, 0) / maxSpeed, 1.5), 0, 1);
      const a = spec.accel * r.accelMul * (0.12 + 0.88 * f) * input.throttle * (r.nitroActive ? 1.45 : 1) * heatFactor;
      vf += a * dt; longA += a;
    }
    if (input.brake > 0) {
      if (vf > 0.5) {
        const d = spec.brake * input.brake * dt;
        vf = Math.max(0, vf - d); longA -= spec.brake * input.brake;
      } else if (vf > -13) {
        vf -= 11 * input.brake * dt; longA -= 11 * input.brake;
      }
    }
    if (input.handbrake && Math.abs(vf) > 6) { vf *= Math.exp(-0.5 * dt); longA -= Math.sign(vf) * 4; }
    // drag
    vf -= vf * 0.014 * dt;
    vf -= vf * Math.abs(vf) * 0.00035 * dt;
    // slope gravity
    vf -= r.slope * 6.5 * dt;
    // offroad: wide runoff slows only slightly; open terrain slows more; water drags hard
    if (!r.onRoad && !r.airborne) {
      if (r.onShoulder) {
        vf *= Math.exp(-spec.offroadDrag * 0.16 * dt * 1.4);
        const rtop = spec.maxSpeed * 0.88;
        if (Math.abs(vf) > rtop) vf -= Math.sign(vf) * (Math.abs(vf) - rtop) * 1.2 * dt;
      } else {
        vf *= Math.exp(-spec.offroadDrag * dt * 1.4);
        const top = spec.offroadTop;
        if (Math.abs(vf) > top) vf -= Math.sign(vf) * (Math.abs(vf) - top) * 1.6 * dt;
      }
    }
    if (r.inWater && !r.airborne) vf *= Math.exp(-1.6 * dt);
    if (r.airborne) vf *= Math.exp(-0.06 * dt);
    // steering (bicycle-ish with progressive ramp, speed-sensitive curve & crisp return-to-center)
    const isPlayerCar = r.isPlayer;
    if (isPlayerCar) {
      // Player: progressive attack ramp prevents tap-snaps; faster release returns smoothly to center.
      const sens = clamp(this.save.steerSens || 1.0, 0.6, 1.4);
      const shaped = Math.sign(input.steer) * Math.pow(Math.abs(clamp(input.steer, -1, 1)), 1.25) * clamp(sens, 0.65, 1.15);
      const releasing = Math.abs(input.steer) < 0.05 || (Math.sign(input.steer) !== Math.sign(r.steerSmooth) && Math.abs(r.steerSmooth) > 0.05);
      const rate = releasing ? 10.5 : 4.8;
      r.steerSmooth = lerp(r.steerSmooth, shaped, 1 - Math.exp(-rate * dt));
    } else {
      r.steerSmooth = lerp(r.steerSmooth, input.steer, 1 - Math.exp(-9 * dt));
    }
    const speedAbs = Math.abs(vf);
    const steerMax = isPlayerCar
      ? 0.50 / (1 + speedAbs * 0.072 + speedAbs * speedAbs * 0.0005)
      : 0.62 / (1 + speedAbs * 0.045);
    const targetAngle = r.steerSmooth * steerMax;
    r.steerAngle = lerp(r.steerAngle, targetAngle, 1 - Math.exp(-(isPlayerCar ? 8.5 : 11) * dt));
    let desiredYaw = (vf / spec.wheelbase) * Math.tan(r.steerAngle);
    if (r.airborne) desiredYaw *= 0.25;
    const hbBoost = input.handbrake && speedAbs > 7 ? 1.5 : 1;
    const hiSpeedScale = (isPlayerCar && !input.handbrake) ? 1 / (1 + Math.max(0, speedAbs - 18) * 0.018) : 1;
    const maxYaw = spec.turnRate * hbBoost * hiSpeedScale * (0.45 + 0.55 * clamp(speedAbs / 9, 0, 1));
    desiredYaw = clamp(desiredYaw, -maxYaw, maxYaw);
    r.yawRate = desiredYaw;
    r.yaw += desiredYaw * dt;
    if (r.oilT > 0 && Math.abs(input.steer) > 0.4 && speedAbs > 12) {
      r.yaw += input.steer * dt * 0.55; // oil makes it twitchy
    }
    // lateral grip: kill sideways velocity (less when drifting / on oil / offroad)
    let grip = spec.grip;
    if (!r.onRoad) grip *= r.spec.id === 'truck' ? 0.85 : 0.55;
    if (r.oilT > 0) grip *= 0.22;
    if (input.handbrake && speedAbs > 7) grip *= spec.driftGripMul;
    if (r.inWater) grip *= 0.55;
    if (!r.airborne) vr *= Math.exp(-grip * dt);
    // recompose with the NEW heading (this preserves slip -> drift)
    const nsin = Math.sin(r.yaw), ncos = Math.cos(r.yaw);
    r.vel.x = nsin * vf + -ncos * vr;
    r.vel.z = ncos * vf + nsin * vr;
    r.pos.x += r.vel.x * dt;
    r.pos.z += r.vel.z * dt;
    if (r.airborne) {
      r.vy -= 18 * dt;
      r.airY += r.vy * dt;
      const pool = td.pool;
      let pdx = 0, pdz = 0, inPoolNow = false;
      if (pool) {
        pdx = r.pos.x - pool.x; pdz = r.pos.z - pool.z;
        inPoolNow = (pdx * pdx + pdz * pdz) < pool.r * pool.r;
      }
      if (pool && inPoolNow && !r.splashed && r.groundY + r.airY <= pool.waterY + 0.3) {
        r.splashed = true;
        this.spawnSplash(r, 14);
        if (r.isPlayer) { this.audio.crash(3); this.shakeKick = Math.min(1, this.shakeKick + 0.3); }
      }
      if (r.airY <= 0) {
        r.airY = 0; r.airborne = false;
        if (pool && inPoolNow) {
          vf *= 0.55; vr *= 0.35;
          r.vel.x = nsin * vf + -ncos * vr;
          r.vel.z = ncos * vf + nsin * vr;
          this.spawnSplash(r, 30);
          if (r.isPlayer) {
            this.stJumps++; this.save.stats.jumps++; this.saveNow();
            const cd = Math.hypot(pdx, pdz);
            if (cd < pool.r * 0.5) {
              this.showMessage('SPLASHDOWN', 'Resetting to track…', 1.4);
              this.respawnPlayer();
            } else {
              this.showMessage('LAKE LANDING', '', 1.4);
            }
          }
        } else if (r.isPlayer) {
          this.stJumps++; this.save.stats.jumps++; this.saveNow();
          this.shakeKick = Math.min(1, this.shakeKick + 0.4);
          this.audio.crash(5);
        }
      }
      r.pos.y = r.groundY + r.airY;
    } else {
      r.pos.y = r.groundY;
      const ramp = td.ramp;
      if (ramp && vf > 9) {
        const rdx = r.pos.x - ramp.x, rdz = r.pos.z - ramp.z;
        if (rdx * rdx + rdz * rdz < 5.8) {
          const hd = wrapAngle(r.yaw - ramp.yaw);
          if (Math.abs(hd) < 0.65) {
            r.airborne = true; r.airY = 0.55; r.vy = vf * 0.42; r.splashed = false;
            if (r.isPlayer) {
              this.showMessage('AIRBORNE!', '', 1.1);
              this.audio.beep(1200, 0.18, 0.1, 'square');
            }
          }
        }
      }
    }
    if (r.inWater && !r.wasInWater && Math.abs(vf) > 6) this.spawnSplash(r, 12);
    r.wasInWater = r.inWater;
    r.vf = vf; r.vr = vr;
    r.longAccel = lerp(r.longAccel, longA, 1 - Math.exp(-6 * dt));
    r.brakeVis = lerp(r.brakeVis, input.brake > 0 && vf > 0.5 ? 1 : 0, 1 - Math.exp(-10 * dt));
    // drift state
    const latSpeed = Math.abs(vr);
    const wasDrifting = r.drifting;
    r.drifting = speedAbs > 9 && latSpeed > 3.4 && Math.atan2(latSpeed, speedAbs) > 0.17;
    if (r.drifting) {
      r.driftTime += dt;
      r.driftChain += speedAbs * dt * 3.2;
      if (r.isPlayer) {
        this.stTopSpeed = Math.max(this.stTopSpeed, speedAbs * 3.6);
        if (r.driftTime >= 3 && !this.save.achievements.includes('drift-3')) this.unlockAchievement('drift-3');
        if (r.driftTime >= 10 && !this.save.achievements.includes('drift-10')) this.unlockAchievement('drift-10');
      }
    } else {
      if (wasDrifting && r.isPlayer && r.driftChain > 60) {
        this.stDriftScore += Math.round(r.driftChain);
        this.save.stats.driftScore += Math.round(r.driftChain);
      }
      r.driftChain = 0; r.driftTime = 0;
    }
    if (r.isPlayer) {
      const kmh = speedAbs * 3.6;
      if (kmh >= 200 && !this.save.achievements.includes('speed-200')) this.unlockAchievement('speed-200');
      if (this.stNitroTime >= 5 && !this.save.achievements.includes('nitro-5')) this.unlockAchievement('nitro-5');
    }
    // wrong way
    const tv = td.tan[r.lastIdx];
    const dotT = (r.vel.x * tv.x + r.vel.z * tv.z);
    if (speedAbs > 4 && dotT < -0.3 * speedAbs) r.wrongT += dt; else r.wrongT = Math.max(0, r.wrongT - dt * 2);
    r.input = input;
    void td;
  }

  private playerInput(): RaceInput {
    const k = this.keys;
    const left = k.has('ArrowLeft') || k.has('KeyA') || this.touch.left;
    const right = k.has('ArrowRight') || k.has('KeyD') || this.touch.right;
    return {
      throttle: (k.has('ArrowUp') || k.has('KeyW') || this.touch.gas) ? 1 : 0,
      brake: (k.has('ArrowDown') || k.has('KeyS') || this.touch.brake) ? 1 : 0,
      // Strictly normalized [-1, +1]; sensitivity & progressive ramp are applied inside stepRacer() for player only.
      steer: clamp((left ? 1 : 0) - (right ? 1 : 0), -1, 1),
      handbrake: k.has('Space') || this.touch.hb,
      nitro: k.has('ShiftLeft') || k.has('ShiftRight') || this.touch.nitro,
    };
  }

  private aiInput(r: Racer, dt: number): RaceInput {
    const td = this.ctx!.td;
    const inp = r.aiInputObj;
    const cfg = this.raceCfg!;
    const style = r.style as DriverStyle;
    const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
    const fx = sin, fz = cos;
    const lx = cos, lz = -sin; // left vector
    const speed = Math.abs(r.vf);
    // racing-line target lateral (absolute, left-positive)
    const lookSamples = clamp((speed * 0.5 + 7) / td.spacing, 7, 46);
    const targetIdxF = r.lastIdx + lookSamples;
    const tIdx = Math.floor(targetIdxF) % td.count;
    const lineUse = style === 'aggressive' ? 1.0 : style === 'careful' ? 0.72 : 0.9;
    let desiredLat = td.raceOffset[tIdx] * lineUse;
    if (style === 'careful') desiredLat += Math.sin(this.timeNow * 0.0001 + r.seed) * 0.8;
    // mistakes
    r.mistakeT -= dt;
    const mistakeInterval = (style === 'aggressive' ? 6 : style === 'careful' ? 16 : 10) / Math.max(0.45, cfg.aiSkill);
    if (r.mistakeT <= 0 && this.raceState === 'running') {
      r.mistakeUntil = this.timeNow + (700 + Math.random() * 1100);
      r.mistakeLane = (Math.random() * 4.4 - 2.2);
      r.mistakeT = mistakeInterval * (0.6 + Math.random() * 0.9);
    }
    const inMistake = this.timeNow < r.mistakeUntil;
    if (inMistake) desiredLat += r.mistakeLane;
    // obstacle / traffic / racer avoidance: pass on the opposite side of the
    // obstacle from the intended line (never steer toward the obstacle side).
    let trafficAheadSpeed = Infinity;
    let slowObstacleFwd = Infinity;
    let avoidanceActive = false;
    const avoidDist = 14 + speed * 0.95;
    // avoidance is evaluated in track coordinates (distance along the centreline
    // + lateral offset) so it stays correct around hairpins where a straight-line
    // "ahead" test would misjudge both distance and side.
    const considerCore = (fwd: number, obsLat: number, orad: number, ospeed: number) => {
      const side = obsLat - r.lat;
      // directly behind another vehicle: match its pace instead of rear-ending it
      if (ospeed < Infinity && fwd > 0 && fwd < 16 && Math.abs(side) < 2.3) {
        trafficAheadSpeed = Math.min(trafficAheadSpeed, ospeed + fwd * 0.32);
      }
      if (Math.abs(obsLat - desiredLat) < orad + 2.5) {
        avoidanceActive = true;
        // choose a passing side that actually fits on the road, closest to our current line
        const clearance = orad + 2.9;
        const candL = obsLat + clearance, candR = obsLat - clearance;
        const maxLat = td.halfWidth - 1.6;
        const feasL = Math.abs(candL) <= maxLat, feasR = Math.abs(candR) <= maxLat;
        const cost = (c: number) => Math.abs(c - desiredLat) + 0.5 * Math.abs(c - r.lat);
        let chosen: number;
        if (feasL && feasR) chosen = cost(candL) <= cost(candR) ? candL : candR;
        else if (feasL) chosen = candL;
        else if (feasR) chosen = candR;
        else chosen = clamp(cost(candL) <= cost(candR) ? candL : candR, -maxLat, maxLat);
        desiredLat = chosen;
        // only slow down if the pass is still not clear; otherwise overtake at pace
        if (Math.abs(desiredLat - obsLat) < orad + 1.7) {
          slowObstacleFwd = Math.min(slowObstacleFwd, fwd);
          if (ospeed < Infinity) trafficAheadSpeed = Math.min(trafficAheadSpeed, ospeed);
        }
      }
    };
    const trackDist = (idx: number) => {
      let d = idx - r.lastIdx;
      if (d > td.count / 2) d -= td.count;
      if (d < -td.count / 2) d += td.count;
      return d * td.spacing;
    };
    const considerTrack = (idx: number, lat: number, orad: number, ospeed: number) => {
      const fwd = trackDist(idx);
      if (fwd < -2 || fwd > avoidDist) return;
      considerCore(fwd, lat, orad, ospeed);
    };
    for (const o of this.obstacles) considerTrack(o.idx, o.lat, o.radius, Infinity);
    for (const t of this.traffic) {
      const tLat = t.lane + Math.sin(t.idxF * 0.01 + t.seed) * 0.5;
      considerTrack(Math.floor(t.idxF) % td.count, tLat, 2.1, t.speed);
    }
    // defenders shadow the player's line when the player is closing from behind
    if (r.defend && this.player && this.player !== r) {
      let pd = this.player.lastIdx - r.lastIdx;
      if (pd > td.count / 2) pd -= td.count;
      if (pd < -td.count / 2) pd += td.count;
      pd *= td.spacing;
      if (pd > -20 && pd < 0 && Math.abs(this.player.lat - r.lat) < 3.5) {
        desiredLat = lerp(desiredLat, clamp(this.player.lat, -5.5, 5.5), 0.55);
      }
    }
    for (const other of this.racers) {
      if (other === r) continue;
      considerTrack(other.lastIdx, other.lat, 1.7, Math.abs(other.vf));
    }
    // oil avoidance (soft): don't aim straight through the slick
    for (const oil of this.oils) {
      const fwd = trackDist(oil.idx);
      if (fwd > 0 && fwd < 30) {
        const obsLat = oil.lat;
        if (Math.abs(obsLat - desiredLat) < 3.4) {
          avoidanceActive = true;
          const maxLat = td.halfWidth - 1.6;
          const candL = obsLat + 4.1, candR = obsLat - 4.1;
          const feasL = Math.abs(candL) <= maxLat, feasR = Math.abs(candR) <= maxLat;
          if (feasL && feasR) desiredLat = Math.abs(candL - desiredLat) <= Math.abs(candR - desiredLat) ? candL : candR;
          else if (feasL) desiredLat = candL;
          else if (feasR) desiredLat = candR;
          else desiredLat = clamp(Math.abs(candL - desiredLat) <= Math.abs(candR - desiredLat) ? candL : candR, -maxLat, maxLat);
        }
      }
    }
    desiredLat = clamp(desiredLat, -td.halfWidth + 1.4, td.halfWidth - 1.4);
    const latRate = (style === 'aggressive' ? 2.3 : style === 'careful' ? 1.5 : 1.9) * (avoidanceActive ? 1.8 : 1);
    r.desiredLat = lerp(r.desiredLat, desiredLat, 1 - Math.exp(-latRate * dt));
    // target point on the racing line (shorter lookahead while swerving around something)
    const effLook = avoidanceActive ? clamp((speed * 0.32 + 6) / td.spacing, 6, 26) : lookSamples;
    td.sampleAt(r.lastIdx + effLook, this.t1, this.t2, this.t3);
    const txp = this.t1.x + this.t3.x * r.desiredLat;
    const tzp = this.t1.z + this.t3.z * r.desiredLat;
    const dx = txp - r.pos.x, dz = tzp - r.pos.z;
    const desiredYaw = Math.atan2(dx, dz);
    const yawErr = wrapAngle(desiredYaw - r.yaw);
    const steerGain = style === 'aggressive' ? 2.3 : style === 'careful' ? 1.55 : 1.9;
    let steer = clamp(yawErr * steerGain, -1, 1);
    if (inMistake) steer += Math.sin(this.timeNow * 0.011 + r.seed) * 0.18;
    // target cornering speed ahead (braking profile)
    const baseMax = r.spec.maxSpeed * r.topSpeedMul;
    let targetSpeed = baseMax;
    const skillCorner = 0.55 + 0.45 * r.skill; // lower levels brake earlier and carry less corner speed
    const latAcc = r.spec.grip * (style === 'aggressive' ? 1.85 : style === 'careful' ? 1.58 : 1.72) * skillCorner;
    const brakeFac = style === 'aggressive' ? 0.74 : style === 'careful' ? 0.58 : 0.66;
    const brakeDist = (speed * speed) / (2 * r.spec.brake * brakeFac) + 26;
    const scanSteps = Math.min(52, Math.floor(brakeDist / (td.spacing * 4)) + 2);
    for (let sIdx = 2; sIdx <= scanSteps; sIdx++) {
      const fi = (r.lastIdx + sIdx * 4) % td.count;
      const curv = Math.abs(td.curvature[fi]);
      if (curv < 0.0008) continue;
      let cornerV = clamp(Math.sqrt(latAcc / curv), 11, baseMax * 1.04);
      if (r.oilT > 0) cornerV *= 0.7;
      const distAhead = sIdx * 4 * td.spacing;
      const allowed = Math.sqrt(cornerV * cornerV + 2 * r.spec.brake * brakeFac * distAhead);
      if (allowed < targetSpeed) targetSpeed = allowed;
    }
    if (inMistake) targetSpeed *= 1.06;
    if (r.oilT > 0) targetSpeed *= 0.75;
    if (trafficAheadSpeed < Infinity) targetSpeed = Math.min(targetSpeed, Math.max(6, trafficAheadSpeed - 1));
    if (slowObstacleFwd < Infinity) targetSpeed = Math.min(targetSpeed, Math.max(7, speed * (slowObstacleFwd < 14 ? 0.5 : 0.75)));
    // gentle rubber-banding around the player
    if (this.player && this.raceState === 'running') {
      const diffM = (this.player.cum - r.cum) * td.spacing;
      if (diffM > 75) targetSpeed = Math.min(baseMax * 1.03, targetSpeed * 1.05);
      else if (diffM < -95) targetSpeed *= 0.97;
    }
    // stuck recovery
    if (speed < 2.2 && this.raceState === 'running' && this.raceTime > 4) r.stuckT += dt; else r.stuckT = 0;
    if (r.stuckT > 0.9) { r.reverseUntil = this.timeNow + 1000; r.stuckT = 0; }
    if (this.timeNow < r.reverseUntil) {
      inp.throttle = 0; inp.brake = 1; inp.steer = clamp(-yawErr * 2, -1, 1); inp.handbrake = false; inp.nitro = false;
      return inp;
    }
    // occasional handbrake flick into hairpins (aggressive)
    r.driftSkillT -= dt;
    if (style === 'aggressive' && r.driftSkillT <= 0) {
      const curvAhead = Math.abs(td.curvature[tIdx]);
      if (curvAhead > 0.02 && speed > 17) { r.handbrakeUntil = this.timeNow + 650; r.driftSkillT = 6 + Math.random() * 7; }
      else r.driftSkillT = 1.2;
    }
    inp.handbrake = this.timeNow < r.handbrakeUntil;
    // nitro on straights
    const curvNear = Math.abs(td.curvature[tIdx]);
    if (curvNear < 0.004 && targetSpeed > speed + 6 && r.nitro > 35 && this.timeNow > r.nitroUntil - 4000) {
      if (Math.random() < dt * 0.25) r.nitroUntil = this.timeNow + 1100;
    }
    inp.nitro = this.timeNow < r.nitroUntil && r.nitro > 5;
    inp.throttle = speed < targetSpeed - 0.4 ? 1 : 0;
    inp.brake = speed > targetSpeed + 1.2 ? clamp((speed - targetSpeed) / 9, 0.25, 1) : 0;
    if (inp.brake > 0 && inp.nitro) inp.nitro = false;
    inp.steer = clamp(steer, -1, 1);
    return inp;
  }

  /* ---------------- collisions ---------------- */

  private spawnSplash(r: Racer, n: number) {
    if (!this.smoke || !this.ctx) return;
    const poolY = this.ctx.td.pool?.waterY ?? r.groundY;
    for (let i = 0; i < n; i++) {
      this.t1.set(r.pos.x + (Math.random() - 0.5) * 1.8, poolY + 0.25, r.pos.z + (Math.random() - 0.5) * 1.8);
      this.t2.set((Math.random() - 0.5) * 3.6 - r.vel.x * 0.12, 2.2 + Math.random() * 3.2, (Math.random() - 0.5) * 3.6 - r.vel.z * 0.12);
      this.smoke.spawn({
        pos: this.t1, vel: this.t2, life: 0.45 + Math.random() * 0.4,
        size: 0.24, sizeEnd: 0.75, color: this.waterSprayColor, alpha: 0.65, gravity: -7, drag: 0.6,
      });
    }
  }

  private spawnSparks(pos: THREE.Vector3, n: number, power: number) {
    if (!this.sparks) return;
    for (let i = 0; i < n; i++) {
      this.t1.set((Math.random() - 0.5) * 2, Math.random() * 1.4 - 0.2, (Math.random() - 0.5) * 2)
        .multiplyScalar(power * (0.5 + Math.random()));
      this.sparks.spawn({
        pos, vel: this.t1, life: 0.25 + Math.random() * 0.4,
        size: 0.12 + Math.random() * 0.12, sizeEnd: 0.02,
        color: this.sparkColor, alpha: 0.95, gravity: -9, drag: 1.2,
      });
    }
  }

  private applyDamage(r: Racer, amount: number, atPos: THREE.Vector3, sparkPower: number) {
    amount = clamp(amount, 0, 30);
    if (amount <= 1) return;
    if (this.raceTime - r.lastHitT < 0.3) return; // rate-limit repeated grinding hits
    r.lastHitT = this.raceTime;
    r.damage = clamp(r.damage + amount, 0, 100);
    r.collisionsLap++; r.collisionsTotal++;
    this.spawnSparks(atPos, Math.round(6 + amount), sparkPower);
    if (r.isPlayer) {
      this.audio.crash(amount);
      this.shakeKick = Math.min(1, this.shakeKick + amount / 26);
    }
  }
  private shakeKick = 0;

  private collideAll() {
    const racers = this.racers;
    // racers vs obstacles
    for (const r of racers) {
      for (const o of this.obstacles) {
        const dx = r.pos.x - o.pos.x, dz = r.pos.z - o.pos.z;
        const minD = o.radius + 1.25;
        const d2 = dx * dx + dz * dz;
        if (d2 >= minD * minD || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, nz = dz / d;
        const push = minD - d;
        r.pos.x += nx * push; r.pos.z += nz * push;
        const into = r.vel.x * nx + r.vel.z * nz;
        if (into < 0) {
          r.vel.x -= nx * into * 1.3; r.vel.z -= nz * into * 1.3;
          const impact = -into;
          if (impact > 3) {
            this.t4.copy(r.pos);
            this.applyDamage(r, impact * 0.95 * o.damageMul, this.t4, 5);
          }
        }
      }
    }
    // car vs car (oriented boxes, approx)
    const hitPair = (aPos: THREE.Vector3, aVel: THREE.Vector3, aYaw: number, aLen: number, aWid: number,
      bPos: THREE.Vector3, bVel: THREE.Vector3, bYaw: number, bLen: number, bWid: number, aStatic: boolean) => {
      const dx = aPos.x - bPos.x, dz = aPos.z - bPos.z;
      const sin = Math.sin(aYaw), cos = Math.cos(aYaw);
      const lx = dx * cos - dz * sin;          // left axis of A: (cos,-sin) -> dot = dx*cos + dz*(-sin)
      const lz = dx * sin + dz * cos;          // forward axis of A
      const ox = (aWid + bWid) / 2 - Math.abs(lx);
      const oz = (aLen + bLen) / 2 - Math.abs(lz);
      if (ox <= 0 || oz <= 0) return 0;
      let nx: number, nz: number, pen: number;
      if (ox < oz) { const s = lx >= 0 ? 1 : -1; nx = cos * s; nz = -sin * s; pen = ox; }
      else { const s = lz >= 0 ? 1 : -1; nx = sin * s; nz = cos * s; pen = oz; }
      if (aStatic) { bPos.x -= nx * pen; bPos.z -= nz * pen; }
      else { aPos.x += nx * pen * 0.5; aPos.z += nz * pen * 0.5; bPos.x -= nx * pen * 0.5; bPos.z -= nz * pen * 0.5; }
      const rvx = aVel.x - bVel.x, rvz = aVel.z - bVel.z;
      const rel = rvx * nx + rvz * nz;
      if (rel < 0) {
        const imp = -rel;
        if (aStatic) { bVel.x += nx * rel * 1.2; bVel.z += nz * rel * 1.2; }
        else {
          aVel.x -= nx * rel * 0.62; aVel.z -= nz * rel * 0.62;
          bVel.x += nx * rel * 0.62; bVel.z += nz * rel * 0.62;
        }
        return imp;
      }
      return 0;
    };
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i], b = racers[j];
        const da = CAR_DIMS[a.spec.id], db = CAR_DIMS[b.spec.id];
        const imp = hitPair(a.pos, a.vel, a.yaw, da.len, da.wid, b.pos, b.vel, b.yaw, db.len, db.wid, false);
        if (imp > 4.5) {
          this.t4.lerpVectors(a.pos, b.pos, 0.5); this.t4.y = a.groundY + 0.7;
          this.applyDamage(a, imp * 0.65, this.t4, 6);
          this.applyDamage(b, imp * 0.65, this.t4, 6);
        } else if (imp > 2.5) {
          this.t4.lerpVectors(a.pos, b.pos, 0.5); this.t4.y = a.groundY + 0.6;
          this.spawnSparks(this.t4, 5, 3.5);
        }
      }
      // vs traffic
      const a = racers[i]; const da = CAR_DIMS[a.spec.id];
      for (const t of this.traffic) {
        const dt2 = CAR_DIMS[t.spec.id];
        const imp = hitPair(a.pos, a.vel, a.yaw, da.len, da.wid, t.pos, t.vel, t.yaw, dt2.len, dt2.wid, false);
        if (imp > 4.5) {
          this.t4.copy(a.pos); this.t4.y = a.groundY + 0.7;
          this.applyDamage(a, imp * 0.7, this.t4, 6);
          if (t.speed > 4) t.speed = Math.max(3, t.speed * 0.7);
        } else if (imp > 2.5) {
          this.t4.copy(a.pos); this.t4.y = a.groundY + 0.6;
          this.spawnSparks(this.t4, 4, 3);
        }
      }
    }
  }

  private respawnPlayer() {
    const p = this.player; if (!p || !this.ctx) return;
    const td = this.ctx.td;
    const idx = p.lastIdx;
    const c = td.pts[idx];
    p.pos.set(c.x, c.y, c.z);
    p.yaw = td.heading[idx];
    p.vel.set(0, 0, 0);
    p.cum = Math.floor(p.cum / td.count) * td.count + idx;
    p.damage = clamp(p.damage + 4, 0, 100);
    this.showMessage('RESET', 'Back on track · +4 damage', 1.4);
    this.audio.beep(440, 0.12, 0.09, 'sine');
    this.camInit = false;
  }

  /* ---------------- visuals ---------------- */

  private localToWorld(r: Racer, lx: number, ly: number, lz: number, out: THREE.Vector3) {
    const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
    out.set(
      r.pos.x + cos * lx + sin * lz,
      r.visY + ly,
      r.pos.z - sin * lx + cos * lz,
    );
    return out;
  }

  private updateRacerVisual(r: Racer, dt: number, t: number) {
    const g = r.vis.group;
    r.visY = lerp(r.visY, r.pos.y, 1 - Math.exp(-18 * Math.max(dt, 0.001)));
    g.position.set(r.pos.x, r.visY, r.pos.z);
    g.rotation.set(0, r.yaw, 0);
    // road pitch from spline height ahead/behind
    if (this.ctx) {
      const td = this.ctx.td;
      const ia = (((r.lastIdx + 4) % td.count) + td.count) % td.count;
      const ib = (((r.lastIdx - 4) % td.count) + td.count) % td.count;
      const pa = td.pts[ia], pb = td.pts[ib];
      const run = Math.hypot(pa.x - pb.x, pa.z - pb.z) || 1;
      const roadPitch = -Math.atan2(pa.y - pb.y, run);
      let offPitch = 0;
      if (!r.onRoad) {
        const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
        const hA = td.groundHeightAt(r.pos.x + sin * 2.4, r.pos.z + cos * 2.4);
        const hB = td.groundHeightAt(r.pos.x - sin * 2.4, r.pos.z - cos * 2.4);
        offPitch = -Math.atan2(hA - hB, 4.8);
      }
      const targetPitch = r.airborne ? clamp(-r.vy * 0.018, -0.5, 0.35) : (r.onRoad ? roadPitch : offPitch);
      g.rotation.x = lerp(g.rotation.x, targetPitch, 1 - Math.exp(-8 * Math.max(dt, 0.001)));
    }
    // body lean under cornering / accel
    const targetRoll = clamp(r.yawRate * r.vf * 0.012, -0.13, 0.13);
    const targetPitchB = clamp(-r.longAccel * 0.0032, -0.055, 0.08);
    r.bodyRoll = lerp(r.bodyRoll, targetRoll, 1 - Math.exp(-7 * Math.max(dt, 0.001)));
    r.bodyPitch = lerp(r.bodyPitch, targetPitchB, 1 - Math.exp(-7 * Math.max(dt, 0.001)));
    r.vis.body.rotation.z = r.bodyRoll;
    const bob = !r.onRoad && Math.abs(r.vf) > 3
      ? Math.sin(t * 21 + r.seed) * 0.035 * clamp(Math.abs(r.vf) / 22, 0, 1.4)
      : Math.sin(t * 13 + r.seed) * 0.006 * clamp(Math.abs(r.vf) / 40, 0, 1);
    r.vis.body.rotation.x = r.bodyPitch;
    r.vis.body.position.y = bob;
    // wheels (spin pivot rotates rim+tyre+disc; knuckle steers & handles suspension with stationary caliper!)
    const radii = [r.spec.wheelFr, r.spec.wheelFr, r.spec.wheelRr, r.spec.wheelRr];
    r.vis.wheelSpin.forEach((w, i) => {
      w.rotation.x += (r.vf / Math.max(0.2, radii[i])) * dt;
      if (w.userData.heroWheel && !w.userData.isFrontSteer) {
        const baseY = (w.userData.baseY as number) ?? 0.34;
        const bump = !r.onRoad
          ? Math.sin(t * 23 + r.seed + i * 1.7) * 0.045 * clamp(Math.abs(r.vf) / 18, 0, 1.4)
          : Math.sin(t * 9 + r.seed + i * 2.1) * 0.006 * clamp(Math.abs(r.vf) / 30, 0, 1);
        w.position.y = baseY + bump;
      }
    });
    // Physics-driven suspension travel (longitudinal dive/squat + lateral load transfer + surface bump)
    r.vis.wheelSteer.forEach((knuckle, i) => {
      const isFront = knuckle.userData.isFrontSteer !== false;
      if (isFront) knuckle.rotation.y = r.steerAngle;
      const baseY = (knuckle.userData.baseY as number) ?? 0.34;
      const sideSign = (i % 2 === 0 ? 1 : -1); // L vs R
      const frontSign = isFront ? 1 : -1;
      const diveLoad = clamp(-r.longAccel * 0.0022 * frontSign, -0.04, 0.04);
      const rollLoad = clamp(r.yawRate * r.vf * 0.0014 * sideSign, -0.035, 0.035);
      const bump = !r.onRoad
        ? Math.sin(t * 23 + r.seed + i * 1.7) * 0.042 * clamp(Math.abs(r.vf) / 18, 0, 1.4)
        : Math.sin(t * 9 + r.seed + i * 2.1) * 0.005 * clamp(Math.abs(r.vf) / 30, 0, 1);
      knuckle.position.y = baseY + diveLoad + rollLoad + bump;
    });
    // Real steering wheel animation synced with steer input
    if (r.vis.steeringPivot) {
      r.vis.steeringPivot.rotation.z = lerp(r.vis.steeringPivot.rotation.z, r.steerAngle * 2.2, 1 - Math.exp(-12 * Math.max(dt, 0.001)));
    }
    // Tail / brake / reverse illumination (respects Store tail light tint)
    const isReversing = r.vf < -0.5;
    r.vis.tailMat.emissive.setHex(isReversing ? 0xeef5ff : (r.isPlayer ? (this.save.cosmetics.taillight || 0xff1818) : 0xff1818));
    r.vis.tailMat.emissiveIntensity = isReversing ? 2.4 : (1.1 + r.brakeVis * 2.8);
    // Hero car headlights (smooth LED ramp-up, low/high beam), turn/hazard signals, thermal brake disc glow
    if (r.isPlayer) {
      const targetHL = this.headlightMode === 2 ? 3.8 : this.headlightMode === 1 ? 1.85 : 0.0;
      if (r.vis.headlightMat) {
        r.vis.headlightMat.emissiveIntensity = lerp(r.vis.headlightMat.emissiveIntensity, targetHL, 1 - Math.exp(-8 * Math.max(dt, 0.001)));
      }
      const spotBase = this.headlightMode === 2 ? 520 : this.headlightMode === 1 ? Math.max(180, this.activePreset.headlight) : 0;
      const spotDist = this.headlightMode === 2 ? 220 : 135;
      const volBase = this.headlightMode === 0 ? 0 : (this.activePreset.id === 'night' ? 0.14 : (this.activePreset.rain > 0.2 || this.activePreset.id === 'misty') ? 0.10 : 0.025) * (this.headlightMode === 2 ? 1.55 : 1.0);
      const damp = 1 - Math.exp(-7 * Math.max(dt, 0.001));
      if (this.playerSpot) {
        this.playerSpot.intensity = lerp(this.playerSpot.intensity, spotBase, damp);
        this.playerSpot.distance = spotDist;
      }
      const volTarget = this.save.quality === 'low' ? 0 : volBase;
      const volScale = this.headlightMode === 2 ? 1.35 : 0.92;
      for (const beam of this.playerVolBeams) {
        const sm = beam.material as THREE.ShaderMaterial;
        if (sm.uniforms?.uOpacity) sm.uniforms.uOpacity.value = lerp(sm.uniforms.uOpacity.value, volTarget, damp);
        beam.scale.z = volScale;
      }
      if (r.vis.signalMat) {
        const blink = Math.sin(t * 7.2) > 0;
        const activeSig = this.hazardOn || (Math.abs(r.steerAngle) > 0.28 && Math.abs(r.vf) > 8);
        r.vis.signalMat.emissiveIntensity = activeSig && blink ? 2.6 : 0.0;
      }
      // Thermal brake disc glow under sustained hard braking
      if (r.input.brake > 0 && r.vf > 12) this.brakeHeat = Math.min(1, this.brakeHeat + dt * 0.65);
      else this.brakeHeat = Math.max(0, this.brakeHeat - dt * 0.28);
      if (r.vis.brakeDiscMat) {
        r.vis.brakeDiscMat.emissiveIntensity = Math.pow(this.brakeHeat, 1.8) * 2.4;
      }
    }
    // nitro exhaust flames + damage fire (layered shader cones, flicker-scaled)
    r.vis.exhaustFlames.forEach((m, i) => {
      m.visible = r.nitroActive;
      if (m.visible) {
        const bs = m.userData.baseScale as THREE.Vector3;
        const f = 1 + Math.sin(t * 31 + i * 2.1 + r.seed) * 0.16;
        m.scale.set(bs.x * (1.25 - f * 0.25), bs.y, bs.z * f);
      }
    });
    const hoodFire = r.damage > 72;
    r.vis.hoodFlames.forEach((m, i) => {
      m.visible = hoodFire;
      if (hoodFire) {
        const bs = m.userData.baseScale as THREE.Vector3;
        const f = 1 + Math.sin(t * 27 + i * 3.1 + r.seed) * 0.22;
        m.scale.set(bs.x, bs.y * (0.75 + f * 0.3), bs.z);
      }
    });
    if (r.fireLight) {
      if (r.nitroActive) {
        r.fireLight.intensity = 26 + Math.sin(t * 43) * 7 + Math.sin(t * 71) * 4;
        r.fireLight.position.set(r.vis.exhaustLocal.x, r.vis.exhaustLocal.y + 0.2, r.vis.exhaustLocal.z);
      } else if (hoodFire) {
        r.fireLight.intensity = 11 + Math.sin(t * 37) * 4;
        r.fireLight.position.set(r.vis.hoodLocal.x, r.vis.hoodLocal.y + 0.3, r.vis.hoodLocal.z);
      } else {
        r.fireLight.intensity = 0;
      }
    }
    this.spawnFx(r, dt);
  }

  private spawnFx(r: Racer, dt: number) {
    if (!this.smoke || !this.sparks || !this.ctx) return;
    const smoke = this.smoke, sparks = this.sparks;
    const env = this.ctx.env;
    const speedAbs = Math.abs(r.vf);
    const rearL = r.vis.wheelWorld[2], rearR = r.vis.wheelWorld[3];
    const pr = this.particleRate;
    // wet-road misty water spray kicked up behind tyres in rain/wet conditions
    if (this.activePreset.wetness > 0.25 && r.onRoad && speedAbs > 10 && Math.random() < this.activePreset.wetness * 0.72 * pr) {
      const src = Math.random() < 0.5 ? rearL : rearR;
      this.localToWorld(r, src.x, 0.16, src.z, this.t1);
      this.t2.set(-r.vel.x * 0.28 + (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.1, -r.vel.z * 0.28 + (Math.random() - 0.5) * 1.4);
      smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.45 + Math.random() * 0.35, size: 0.55 + Math.random() * 0.35, sizeEnd: 2.3, color: this.waterSprayColor, alpha: 0.22 * this.activePreset.wetness, gravity: 1.8, drag: 1.9 });
    }
    // dark rising smoke plume when engine is burning (damage > 72)
    if (r.damage > 72 && Math.random() < 0.55 * pr) {
      this.localToWorld(r, r.vis.hoodLocal.x, r.vis.hoodLocal.y + 0.15, r.vis.hoodLocal.z, this.t1);
      this.t2.set(-r.vel.x * 0.15 + (Math.random() - 0.5) * 1.1, 2.4 + Math.random() * 1.8, -r.vel.z * 0.15 + (Math.random() - 0.5) * 1.1);
      smoke.spawn({ pos: this.t1, vel: this.t2, life: 1.1 + Math.random() * 0.8, size: 0.65 + Math.random() * 0.45, sizeEnd: 2.8, color: Math.random() > 0.35 ? this.fireSmokeDark : this.fireSmokeMid, alpha: 0.58, gravity: -0.9, drag: 1.2 });
    }
    // tyre smoke when drifting
    if (r.drifting) {
      r.smokeAcc += dt * 46 * pr;
      while (r.smokeAcc >= 1) {
        r.smokeAcc -= 1;
        const src = Math.random() < 0.5 ? rearL : rearR;
        this.localToWorld(r, src.x, 0.15, src.z, this.t1);
        this.t2.set(-r.vel.x * 0.22 + (Math.random() - 0.5) * 1.6, 0.7 + Math.random() * 0.9, -r.vel.z * 0.22 + (Math.random() - 0.5) * 1.6);
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.9 + Math.random() * 0.9, size: 0.75 + Math.random() * 0.5, sizeEnd: 3.4, color: this.smokeColor, alpha: 0.32, gravity: 0.7, drag: 1.6 });
      }
    }
    // hard braking smoke
    if (r.input.brake > 0 && r.vf > 13 && !r.drifting) {
      r.brakeAcc += dt * 22 * pr;
      while (r.brakeAcc >= 1) {
        r.brakeAcc -= 1;
        const src = Math.random() < 0.5 ? rearL : rearR;
        this.localToWorld(r, src.x, 0.12, src.z, this.t1);
        this.t2.set(-r.vel.x * 0.15, 0.5 + Math.random() * 0.6, -r.vel.z * 0.15);
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.6 + Math.random() * 0.6, size: 0.55, sizeEnd: 2.2, color: this.smokeColor, alpha: 0.26, gravity: 0.5, drag: 1.5 });
      }
    }
    // dust off-road
    if (!r.onRoad && speedAbs > 4) {
      r.dustAcc += dt * (r.onShoulder ? 14 : 30) * pr;
      while (r.dustAcc >= 1) {
        r.dustAcc -= 1;
        const src = r.vis.wheelWorld[Math.floor(Math.random() * 4)];
        this.localToWorld(r, src.x, 0.15, src.z, this.t1);
        this.t2.set(-r.vel.x * 0.3 + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.4, -r.vel.z * 0.3 + (Math.random() - 0.5) * 2);
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.7 + Math.random() * 0.8, size: 0.7, sizeEnd: 2.8, color: env.id === 'desert' ? this.dustColor : this.smokeColor, alpha: 0.3, gravity: 0.4, drag: 1.4 });
      }
    }
    // sand/snow spray roosting from the rear wheels under power off the racing line
    if (env.id === 'desert' && r.input.throttle > 0 && speedAbs > 4 && (r.vf < 20 || !r.onRoad)) {
      r.sandAcc += dt * 34 * pr;
      while (r.sandAcc >= 1) {
        r.sandAcc -= 1;
        const src = Math.random() < 0.5 ? rearL : rearR;
        this.localToWorld(r, src.x, 0.12, src.z, this.t1);
        const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
        const back = 3 + Math.random() * 4;
        this.t2.set(-sin * back + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2.6, -cos * back + (Math.random() - 0.5) * 2);
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.45 + Math.random() * 0.4, size: 0.22, sizeEnd: 0.85, color: this.sandColor, alpha: 0.5, gravity: -6.5, drag: 1.2 });
      }
    }
    // exhaust
    if (r.input.throttle > 0 || this.raceState === 'countdown') {
      r.exhaustAcc += dt * 16 * pr;
      while (r.exhaustAcc >= 1) {
        r.exhaustAcc -= 1;
        const e = r.vis.exhaustLocal;
        this.localToWorld(r, e.x, e.y, e.z, this.t1);
        const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
        this.t2.set(-sin * (3 + Math.random() * 2) + (Math.random() - 0.5), 0.7 + Math.random() * 0.6, -cos * (3 + Math.random() * 2) + (Math.random() - 0.5));
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.35 + Math.random() * 0.3, size: 0.18, sizeEnd: 0.65, color: this.exhaustColor, alpha: 0.28, gravity: 1.2, drag: 2 });
      }
    }
    // nitro flames
    if (r.nitroActive) {
      r.flameAcc += dt * 60 * pr;
      while (r.flameAcc >= 1) {
        r.flameAcc -= 1;
        const e = r.vis.exhaustLocal;
        this.localToWorld(r, e.x, e.y, e.z, this.t1);
        const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
        this.t2.set(-sin * (11 + Math.random() * 5) + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.4, -cos * (11 + Math.random() * 5) + (Math.random() - 0.5) * 2);
        sparks.spawn({ pos: this.t1, vel: this.t2, life: 0.16 + Math.random() * 0.14, size: 0.4 + Math.random() * 0.25, sizeEnd: 0.06, color: Math.random() < 0.45 ? this.flameColor2 : this.flameColor, alpha: 0.95, drag: 1 });
      }
    }
    // damage smoke from the hood (+ embers once it actually catches fire)
    if (r.damage > 55) {
      r.damageAcc += dt * 12 * pr;
      while (r.damageAcc >= 1) {
        r.damageAcc -= 1;
        this.localToWorld(r, r.vis.hoodLocal.x, r.vis.hoodLocal.y + 0.15, r.vis.hoodLocal.z, this.t1);
        this.t2.set((Math.random() - 0.5) * 0.6, 1.6 + Math.random(), (Math.random() - 0.5) * 0.6);
        smoke.spawn({ pos: this.t1, vel: this.t2, life: 0.9 + Math.random() * 0.7, size: 0.5, sizeEnd: 2.2, color: this.exhaustColor, alpha: 0.4, gravity: 1.4, drag: 1 });
        if (r.damage > 72 && Math.random() < 0.5) {
          sparks.spawn({ pos: this.t1, vel: this.t2, life: 0.5 + Math.random() * 0.5, size: 0.14, sizeEnd: 0.03, color: this.flameColor, alpha: 0.95, gravity: 0.6, drag: 0.8 });
        }
      }
    }
  }

  /* ---------------- ranking / HUD ---------------- */

  private computePositions() {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.cum - a.cum;
    });
    sorted.forEach((r, i) => { r.position = i + 1; });
    if (this.player && this.raceState === 'running') {
      const pos = this.player.position;
      if (pos < this.prevPlayerPos) {
        this.stOvertakes += this.prevPlayerPos - pos;
        if (this.stOvertakes >= 5 && !this.save.achievements.includes('overtake-5')) this.unlockAchievement('overtake-5');
      }
      this.prevPlayerPos = pos;
    }
  }

  private updateCountdownUI(force = false) {
    const num = clamp(Math.ceil(this.countdownT), 1, 3);
    if (!force && num === this.lastBeep) return;
    this.lastBeep = num;
    const lights = [0, 1, 2].map(i => `<div class="cd-light ${i < 4 - num ? 'red' : ''}"></div>`).join('');
    if (this.countdownT > 0.2) {
      this.showMessage(`<div class="cd-lights">${lights}</div><div class="big" style="font-size:64px">${num}</div>`, this.raceCfg ? `${this.raceCfg.name} · ${this.raceCfg.laps} laps` : '', 10);
      this.audio.beep(440, 0.14, 0.1, 'square');
    }
  }

  private hudLast = { pos: '', lap: '', time: '', laptime: '', best: '', last: '', speed: '', unit: '', cond: '', gear: '', nitroVal: '', dmgVal: '', heatVal: '', rpmPct: -1, nitroPct: -1, dmgPct: -1, heatPct: -1, nitroLow: false, nitroFull: false, driftOn: false, driftTxt: '', wrongOn: false, fpsTxt: '' };
  private updateHUD() {
    const p = this.player; if (!p || !this.raceCfg) return;
    const h = this.hudLast;
    const totalRacers = this.racers.length || 8;
    const posKey = `${p.position}/${totalRacers}`;
    if (h.pos !== posKey) { h.pos = posKey; this.el('hud-pos').innerHTML = `${p.position}<small>/${totalRacers}</small>`; }
    const lapDisp = clamp(this.raceState === 'countdown' ? 1 : Math.floor(p.cum / this.ctx!.td.count) + 1, 1, this.raceCfg.laps);
    const lapKey = `${lapDisp}/${this.raceCfg.laps}`;
    if (h.lap !== lapKey) { h.lap = lapKey; this.el('hud-lap').textContent = lapKey; }
    const timeStr = fmtTime(this.raceTime);
    if (h.time !== timeStr) { h.time = timeStr; this.el('hud-time').textContent = timeStr; }
    const ltStr = p.lapStart !== null && this.raceState === 'running' ? fmtTime(this.raceTime - p.lapStart) : fmtTime(p.lastLap);
    if (h.laptime !== ltStr) { h.laptime = ltStr; this.el('hud-laptime').textContent = ltStr; }
    const bestStr = fmtTime(p.bestLap);
    if (h.best !== bestStr) { h.best = bestStr; this.el('hud-best').textContent = bestStr; }
    const lastStr = fmtTime(p.lastLap);
    if (h.last !== lastStr) { h.last = lastStr; this.el('hud-last').textContent = lastStr; }
    const kmh = Math.abs(p.vf) * 3.6;
    const isMph = this.save.speedUnit === 'mph';
    const spdStr = String(Math.round(isMph ? kmh * 0.621371 : kmh));
    if (h.speed !== spdStr) { h.speed = spdStr; this.el('hud-speed').textContent = spdStr; }
    const unitStr = isMph ? 'MPH' : 'KM/H';
    if (h.unit !== unitStr) { h.unit = unitStr; const unitEl = this.root.querySelector('#hud-unit'); if (unitEl) unitEl.textContent = unitStr; }
    const hl = this.headlightMode === 2 ? 'HIGH' : this.headlightMode === 1 ? 'LOW' : 'OFF';
    const condStr = `${this.activePreset.label.toUpperCase()} · ${hl}`;
    if (h.cond !== condStr) { h.cond = condStr; const condEl = this.root.querySelector('#hud-cond'); if (condEl) condEl.textContent = condStr; }
    const gearBand = 34;
    const gear = p.vf < -0.5 ? 'R' : kmh < 2 ? 'N' : String(clamp(Math.floor(kmh / gearBand) + 1, 1, 6));
    if (h.gear !== gear) { h.gear = gear; this.el('hud-gear').textContent = gear; }
    if (gear !== this.lastGear) {
      if (this.lastGear && kmh > 20 && this.raceState === 'running') this.audio.shift();
      this.lastGear = gear;
    }
    const rpm = kmh < 2 ? 0.12 + p.input.throttle * 0.25 : 0.22 + ((kmh / gearBand) % 1) * 0.72;
    const rpmPct = Math.round(clamp(rpm, 0, 1) * 200) * 0.5;
    if (h.rpmPct !== rpmPct) { h.rpmPct = rpmPct; this.el('hud-rpm').style.left = `${rpmPct}%`; }
    const nitroPct = Math.round(clamp(p.nitro, 0, 100) * 2) * 0.5;
    if (h.nitroPct !== nitroPct) { h.nitroPct = nitroPct; this.el('nitro-fill').style.width = `${nitroPct}%`; }
    const nvStr = `${Math.round(p.nitro)}%`;
    if (h.nitroVal !== nvStr) { h.nitroVal = nvStr; this.el('nitro-val').textContent = nvStr; }
    const nitroLow = p.nitro < 18;
    if (h.nitroLow !== nitroLow) { h.nitroLow = nitroLow; this.el('nitro-meter').classList.toggle('low', nitroLow); }
    const nitroFull = p.nitro >= 99;
    if (h.nitroFull !== nitroFull) { h.nitroFull = nitroFull; this.el('nitro-fill').classList.toggle('nitro-flash', nitroFull); }
    const dmgPct = Math.round(clamp(p.damage, 0, 100) * 2) * 0.5;
    if (h.dmgPct !== dmgPct) { h.dmgPct = dmgPct; this.el('damage-fill').style.width = `${dmgPct}%`; }
    const heatPct = Math.round(clamp(p.heat, 0, 100) * 2) * 0.5;
    if (h.heatPct !== heatPct) { h.heatPct = heatPct; this.el('heat-fill').style.width = `${heatPct}%`; }
    const hvStr = `${Math.round(p.heat)}%`;
    if (h.heatVal !== hvStr) { h.heatVal = hvStr; this.el('heat-val').textContent = hvStr; }
    const dvStr = `${Math.round(p.damage)}%`;
    if (h.dmgVal !== dvStr) { h.dmgVal = dvStr; this.el('damage-val').textContent = dvStr; }
    const showDrift = p.drifting && p.driftTime > 0.35;
    if (h.driftOn !== showDrift) { h.driftOn = showDrift; this.el('drift-banner').classList.toggle('show', showDrift); }
    if (showDrift) {
      const dtTxt = `${p.driftTime.toFixed(1)}s · ${Math.round(p.driftChain) + this.stDriftScore} pts`;
      if (h.driftTxt !== dtTxt) { h.driftTxt = dtTxt; this.el('drift-score').textContent = dtTxt; }
    }
    const wrongOn = p.wrongT > 0.7 && this.raceState === 'running';
    if (h.wrongOn !== wrongOn) { h.wrongOn = wrongOn; this.el('wrongway').classList.toggle('hidden', !wrongOn); }
    const fpsTxt = `${this.fps} FPS`;
    if (h.fpsTxt !== fpsTxt) { h.fpsTxt = fpsTxt; this.el('hud-fps').textContent = fpsTxt; }
  }

  private drawMinimap() {
    const cv = this.el('minimap') as HTMLCanvasElement;
    const td = this.ctx!.td;
    const c = cv.getContext('2d'); if (!c) return;
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    const pad = (Math.max(td.maxX - td.minX, td.maxZ - td.minZ)) * 0.09 || 10;
    const x0 = td.minX - pad, x1 = td.maxX + pad, z0 = td.minZ - pad, z1 = td.maxZ + pad;
    const sx = (x: number) => ((x - x0) / (x1 - x0)) * W;
    const sz = (z: number) => ((z - z0) / (z1 - z0)) * H;
    c.beginPath();
    for (let i = 0; i <= td.count; i += 6) {
      const p = td.pts[i % td.count];
      if (i === 0) c.moveTo(sx(p.x), sz(p.z)); else c.lineTo(sx(p.x), sz(p.z));
    }
    c.closePath();
    c.strokeStyle = 'rgba(230,238,248,0.75)'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,106,38,0.5)'; c.lineWidth = 1.6; c.stroke();
    // start tick
    const s0 = td.pts[0];
    c.fillStyle = '#fff'; c.fillRect(sx(s0.x) - 3, sz(s0.z) - 3, 6, 6);
    for (const r of this.racers) {
      c.beginPath();
      c.arc(sx(r.pos.x), sz(r.pos.z), r.isPlayer ? 8 : 6, 0, 7);
      c.fillStyle = r.cssColor; c.fill();
      if (r.isPlayer) { c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
    }
  }

  /* ---------------- race flow ---------------- */

  private pauseRace() {
    if (this.mode !== 'race' || this.screen === 'results') return;
    this.paused = true;
    this.screen = 'pause';
    if (this.raceCfg) this.el('pause-sub').textContent = `${this.raceCfg.name} · Level ${this.raceCfg.n} · ${this.player?.spec.name ?? ''}`;
    const ps = this.root.querySelector('#pause-stats');
    if (ps && this.player && this.raceCfg) {
      const dmg = Math.round(clamp(this.player.damage, 0, 100));
      const dmgCol = dmg >= 75 ? '#ff5555' : dmg >= 40 ? '#ffb247' : '#3ddc84';
      const lap = Math.min(this.raceCfg.laps, this.player.lapsDone + 1);
      ps.innerHTML = `
        <div><div style="font-size:10px;letter-spacing:.1em;color:#8fa3b8">POS</div><div style="font-size:20px;font-weight:700">${this.player.position}<small style="font-size:12px;color:#8fa3b8">/${this.racers.length}</small></div></div>
        <div><div style="font-size:10px;letter-spacing:.1em;color:#8fa3b8">LAP</div><div style="font-size:20px;font-weight:700">${lap}<small style="font-size:12px;color:#8fa3b8">/${this.raceCfg.laps}</small></div></div>
        <div><div style="font-size:10px;letter-spacing:.1em;color:#8fa3b8">TIME</div><div style="font-size:20px;font-weight:700">${fmtTime(this.raceTime)}</div></div>
        <div><div style="font-size:10px;letter-spacing:.1em;color:#8fa3b8">DMG</div><div style="font-size:20px;font-weight:700;color:${dmgCol}">${dmg}%</div></div>`;
    }
    this.audio.update(0, 0, 0, false);
    this.refreshVisibility();
  }
  private resumeRace() {
    if (this.screen !== 'pause') return;
    this.paused = false;
    this.screen = 'none';
    this.clockStartMs = performance.now();
    this.autoDprStartMs = 0;
    this.autoDprFrames = 0;
    this.refreshVisibility();
  }

  private async quitToMenu() {
    this.paused = false;
    this.mode = 'menu';
    this.screen = 'menu';
    this.save.level = clamp(this.save.unlockedLevel, 1, 10) === clamp(this.save.level, 1, 10) ? this.save.level : this.save.level;
    this.previewLevel = clamp(this.save.level, 1, 10);
    this.refreshVisibility();
    await this.loadMenuScene(this.previewLevel);
    this.renderAllMenuPanels();
    this.refreshVisibility();
  }

  private finalizeResults() {
    if (this.resultsDone || !this.player || !this.raceCfg) return;
    this.resultsDone = true;
    const p = this.player; const cfg = this.raceCfg;
    const td = this.ctx!.td;
    this.computePositions();
    const pos = p.position;
    // standings with projected times for unfinished drivers
    const standings = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.cum - a.cum;
    });
    const rows = standings.map(r => {
      let timeStr: string;
      if (r.finished) timeStr = fmtTime(r.finishTime);
      else {
        const remainM = Math.max(0, (cfg.laps * td.count - r.cum) * td.spacing);
        const proj = this.raceTime + remainM / Math.max(9, Math.abs(r.vf));
        timeStr = `+${(proj - (p.finishTime || this.raceTime)).toFixed(1)}s proj`;
      }
      return `<tr class="${r.isPlayer ? 'me' : ''}"><td>${r.position}</td><td>${r.name}</td><td>${r.spec.name.split('·')[0]}</td><td>${timeStr}</td><td>${Math.round(r.damage)}%</td></tr>`;
    }).join('');
    this.el('results-body').innerHTML = rows;
    this.el('results-sub').textContent = `Level ${cfg.n} · ${cfg.name} · ${ENVS[cfg.track].name}`;
    this.el('results-pos').innerHTML = `${pos}<small>${pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}</small>`;
    const stars = pos === 1 ? 3 : pos <= 3 ? 2 : 1;
    this.el('results-stars').innerHTML = `<div style="margin-top:6px">${starsHtml(stars)}</div>`;
    // progression
    const wasComplete = !!this.save.completed[cfg.n];
    const prev = this.save.completed[cfg.n];
    this.save.completed[cfg.n] = {
      stars: Math.max(prev?.stars ?? 0, stars),
      bestPos: Math.min(prev?.bestPos ?? 99, pos),
      bestTime: Math.min(prev?.bestTime ?? Infinity, p.finishTime || Infinity),
    };
    this.save.stats.races++;
    if (pos === 1) this.save.stats.wins++;
    this.save.stats.topSpeed = Math.max(this.save.stats.topSpeed, Math.round(this.stTopSpeed));
    // Race rewards: coins, XP & championship points (anti-duplicate via resultsDone + first-clear scaling)
    const PTS_TABLE = [25, 18, 15, 12, 10, 8];
    const COIN_TABLE = [450, 320, 240, 180, 150, 120];
    const XP_TABLE = [300, 220, 170, 130, 110, 90];
    const ptsEarned = PTS_TABLE[clamp(pos - 1, 0, 5)];
    const cleanBonus = p.damage < 0.5 ? 100 : 0;
    const driftBonus = Math.min(200, Math.floor(this.stDriftScore / 20));
    const coinsBase = COIN_TABLE[clamp(pos - 1, 0, 5)];
    const coinsEarned = Math.round((wasComplete ? coinsBase * 0.5 : coinsBase) + cleanBonus + driftBonus);
    const xpEarned = Math.round(wasComplete ? XP_TABLE[clamp(pos - 1, 0, 5)] * 0.4 : XP_TABLE[clamp(pos - 1, 0, 5)]);
    this.save.coins += coinsEarned;
    this.save.xp += xpEarned;
    this.save.champPoints += ptsEarned;
    const avgLap = p.finishTime && cfg.laps > 0 ? p.finishTime / cfg.laps : null;
    const notes: string[] = [
      `Rewards: +${coinsEarned}c${cleanBonus ? ' (incl. +100 clean)' : ''}${driftBonus ? ` (+${driftBonus} drift)` : ''} · +${xpEarned} XP · +${ptsEarned} PTS`,
      `Best Lap: ${fmtTime(p.bestLap)} · Avg Lap: ${fmtTime(avgLap)} · Championship: ${this.save.champPoints} PTS`,
    ];
    if (!wasComplete && cfg.n === this.save.unlockedLevel && cfg.n < 10) {
      this.save.unlockedLevel = cfg.n + 1;
      notes.push(`Level ${cfg.n + 1} unlocked — ${levelConfig(cfg.n + 1).name}.`);
      if (this.save.unlockedLevel >= 5) this.unlockAchievement('level-5');
    }
    for (const id of CAR_ORDER) {
      if (CARS[id].unlockLevel === cfg.n && !wasComplete) notes.push(`${CARS[id].name} unlocked in the Garage!`);
    }
    this.save.level = clamp(cfg.n + 1, 1, 10);
    if (this.save.level > this.save.unlockedLevel) this.save.level = this.save.unlockedLevel;
    // achievements
    this.unlockAchievement('first-race');
    if (pos === 1) { this.unlockAchievement('first-win'); if (cfg.n === 10) this.unlockAchievement('champion'); }
    if (p.damage < 0.5) this.unlockAchievement('clean-race');
    const achNotes = [...this.newAchievements];
    this.newUnlockNotes = notes;
    let notesHtml = '';
    for (const nt of notes) notesHtml += `<div class="unlock-note">${nt}</div>`;
    for (const an of achNotes) notesHtml += `<div class="new-ach">Achievement · ${an}</div>`;
    this.el('results-notes').innerHTML = notesHtml;
    this.el('btn-next-level').style.display = cfg.n >= 10 ? 'none' : '';
    this.saveNow();
    this.screen = 'results';
    this.refreshVisibility();
    this.audio.beep(pos === 1 ? 1046 : 659, 0.25, 0.1, 'sine');
  }

  /* ---------------- camera ---------------- */

  private updateRaceCamera(dt: number) {
    const p = this.player; if (!p) return;
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
    const speedAbs = Math.abs(p.vf);
    if (this.cameraMode === 4) {
      // Smooth sweeping low-angle cinematic tracking shot around the moving car
      const ang = p.yaw + Math.sin(this.timeNow * 0.00045) * 0.85 + 0.55;
      const dist = 7.4;
      this.t1.set(p.pos.x - Math.sin(ang) * dist, (p.visY ?? p.groundY) + 1.85, p.pos.z - Math.cos(ang) * dist);
      this.t1.y = Math.max(this.t1.y, p.groundY + 0.9);
      const k = this.camInit ? 1 - Math.exp(-4.2 * Math.max(dt, 0.001)) : 1;
      this.camPos.lerp(this.t1, k);
      this.camInit = true;
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(p.pos.x, p.visY + 0.95, p.pos.z);
    } else if (this.cameraMode === 3) {
      // Cockpit camera inside the hero cabin facing the animated steering wheel & road ahead
      this.localToWorld(p, 0.34, 1.06, -0.05, this.t1);
      const shake = this.computeShake(speedAbs, p).multiplyScalar(0.45);
      this.camera.position.copy(this.t1).add(shake);
      this.camera.lookAt(this.t1.x + sin * 26, this.t1.y - 0.55, this.t1.z + cos * 26);
      this.camPos.copy(this.camera.position);
    } else if (this.cameraMode === 2) {
      this.localToWorld(p, 0.42, 1.12, 0.25, this.t1);
      const shake = this.computeShake(speedAbs, p);
      this.camera.position.copy(this.t1).add(shake);
      this.camera.lookAt(this.t1.x + sin * 24, this.t1.y - 1.2, this.t1.z + cos * 24);
      this.camPos.copy(this.camera.position);
    } else {
      const dist = this.cameraMode === 1 ? 11.5 + speedAbs * 0.05 : 8.1 + speedAbs * 0.045;
      const height = this.cameraMode === 1 ? 4.4 : 2.55 + speedAbs * 0.008;
      this.t1.set(p.pos.x - sin * dist, (p.visY ?? p.groundY) + height, p.pos.z - cos * dist);
      this.t1.y = Math.max(this.t1.y, p.groundY + 1.1);
      const k = this.camInit ? 1 - Math.exp(-5.2 * Math.max(dt, 0.001)) : 1;
      this.camPos.lerp(this.t1, k);
      this.camInit = true;
      const shake = this.computeShake(speedAbs, p);
      this.camera.position.copy(this.camPos).add(shake);
      this.t2.set(p.pos.x + sin * 6.5, p.visY + 1.25, p.pos.z + cos * 6.5);
      this.camera.lookAt(this.t2);
    }
    this.shakeKick = Math.max(0, this.shakeKick - dt * 1.8);
    const targetFov = 62 + clamp(speedAbs / (p.spec.maxSpeed + 11), 0, 1) * 9 + (p.nitroActive ? 5 : 0);
    this.fov = lerp(this.fov, targetFov, 1 - Math.exp(-4 * Math.max(dt, 0.001)));
    if (Math.abs(this.camera.fov - this.fov) > 0.05) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }

  private computeShake(speedAbs: number, p: Racer): THREE.Vector3 {
    const t = this.timeNow * 0.001;
    let amp = 0;
    if (speedAbs > 34) amp += (speedAbs - 34) / 40 * 0.055;
    if (!p.onRoad && speedAbs > 5) amp += 0.06 * clamp(speedAbs / 20, 0, 1.6);
    const shakeMul = this.save.camShake === 'off' ? 0 : this.save.camShake === 'reduced' ? 0.4 : 1.0;
    amp = (amp + this.shakeKick * 0.22) * shakeMul;
    if (amp <= 0.0005) { this.t4.set(0, 0, 0); return this.t4; }
    const s = this.t4;
    s.set(
      Math.sin(t * 39.7) * amp * 0.7 + Math.sin(t * 61.3) * amp * 0.5,
      Math.sin(t * 47.1 + 1.3) * amp + Math.sin(t * 83.7) * amp * 0.5,
      Math.cos(t * 43.9 + 0.7) * amp * 0.7,
    );
    return s;
  }

  private updateMenuCamera(dt: number) {
    const focus = this.player ? this.player.pos : this.t1.set(0, 0, 0);
    const garage = this.screen === 'garage';
    const radius = garage ? 8.6 : 19;
    const height = garage ? 3.1 : 6.5;
    const a = this.menuAngle;
    this.t2.set(focus.x + Math.sin(a) * radius, Math.max(focus.y + height, 1.5), focus.z + Math.cos(a) * radius);
    const k = 1 - Math.exp(-2.4 * Math.max(dt, 0.001));
    this.camera.position.lerp(this.t2, this.camInit ? k : 1);
    this.camInit = true;
    this.camera.lookAt(focus.x, focus.y + (garage ? 0.0 : 1.4), focus.z);
    if (Math.abs(this.camera.fov - 55) > 0.05) { this.camera.fov = 55; this.camera.updateProjectionMatrix(); }
  }

  /* ---------------- main loop ---------------- */

  private onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer?.setSize(w, h);
    this.composer?.setSize(w, h);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    const bufferH = this.renderer?.domElement.height || h;
    const scale = bufferH * 0.82;
    this.smoke?.setScale(scale); this.sparks?.setScale(scale);
  }

  private physAcc = 0;
  private frameSamples: number[] = [];
  private tick() {
    const nowMs = performance.now();
    const rawDt = this.clockStartMs === 0 ? 0 : (nowMs - this.clockStartMs) / 1000;
    this.clockStartMs = nowMs;
    // Real wall-clock delta (capped at 0.25s so tab switches never jump minutes):
    // drives countdown, race timer, lap timer, finish delay & auto-DPR accurately even at 5-15 FPS!
    const wallDt = clamp(rawDt, 0, 0.25);
    // Clamped render/animation delta keeps visual effects & camera smoothing stable on spikes.
    const dt = clamp(rawDt, 0, 0.05);
    this.timeNow = nowMs;
    // FPS counter (single hysteretic dynamic resolution scaler lives below — avoids duplicate conflicting resizes!)
    this.fpsFrames++; this.fpsT += rawDt;
    if (this.fpsT >= 1.0) {
      this.fps = Math.round(this.fpsFrames / this.fpsT); this.fpsFrames = 0; this.fpsT = 0;
    }
    if (this.save.quality === 'low' && this.renderer && (++this.shadowRefreshCounter % 4 === 0)) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.ctx) {
      const ctx = this.ctx;
      // sun follows focus for tight shadows
      const focus = this.mode === 'race' && this.player ? this.player.pos : (this.player ? this.player.pos : this.t1.set(0, 0, 0));
      ctx.sun.position.copy(focus).addScaledVector(ctx.env.sunDir, 170);
      ctx.sun.target.position.copy(focus);
      ctx.sun.target.updateMatrixWorld();
      // animated graphics clocks: clouds, wind sway, flags, haze drift, water ripples/caustics, beacons, life, birds, leaves, rain, flames
      {
        const tSec = this.timeNow * 0.001;
        const pCar = this.player ? this.player.pos : null;
        const pSpeed = this.player ? Math.abs(this.player.vf) : 0;
        ctx.sky.mat.uniforms.uTime.value = tSec;
        if (ctx.flagMat) ctx.flagMat.uniforms.uTime.value = tSec;
        if (ctx.hazeTex) ctx.hazeTex.offset.x = (tSec * 0.004) % 1;
        if (ctx.forestExtras) {
          for (const u of ctx.forestExtras.swayUniforms) u.value = tSec;
          if (ctx.forestExtras.waterTimeUniform) ctx.forestExtras.waterTimeUniform.value = tSec;
          if (ctx.forestExtras.rippleTex) ctx.forestExtras.rippleTex.offset.set((tSec * 0.018) % 1, (tSec * 0.011) % 1);
        }
        if (ctx.cityExtras) {
          const blink = Math.sin(tSec * 3.1) > 0.25 ? 1 : 0.15;
          for (const bm of ctx.cityExtras.beaconMats) bm.color.setRGB(blink, 0.08 * blink, 0.08 * blink);
        }
        if (ctx.life && this.save.quality !== 'low') ctx.life.update(tSec, pCar);
        if (ctx.birds && this.save.quality !== 'low') ctx.birds.update(dt, tSec, pCar, pSpeed);
        if (ctx.drifters && this.save.quality !== 'low') ctx.drifters.update(dt, tSec, this.activePreset.wind);
        ctx.rain.update(dt, this.camera.position, this.save.quality === 'low' ? 0 : this.activePreset.rain);
        // Keep BMW paint reflections on clean PMREM-convolved scene.environment across ALL quality presets.
        // Binding a raw unconvolved CubeCamera texture directly distorted/darkened BMW door panels on High/Ultra
        // AND cost 6 extra full-scene renders every 12-18 frames.
        if (this.player && this.player.vis.paintMat.envMap !== null) {
          this.player.vis.paintMat.envMap = null;
        }
        // Single hysteretic dynamic resolution scaler using TRUE uncapped elapsed time.
        // Rejects invalid windows (tab switches / debugger pauses > 2s single-frame gap) so FPS is never overestimated.
        if (this.mode === 'race' && !this.paused && this.renderer && !document.hidden) {
          if (rawDt > 2.0 || this.autoDprStartMs === 0) {
            this.autoDprStartMs = nowMs;
            this.autoDprFrames = 0;
          } else {
            this.autoDprFrames++;
            const elapsedSec = (nowMs - this.autoDprStartMs) / 1000;
            if (elapsedSec >= 2.0) {
              const avgFps = this.autoDprFrames / elapsedSec;
              this.autoDprStartMs = nowMs;
              this.autoDprFrames = 0;
              const cur = this.pixelRatio;
              const minDpr = this.save.quality === 'low' ? 0.6 : 0.75;
              const lowThresh = this.save.quality === 'low' ? 30 : 42;
              if (avgFps < lowThresh && cur > minDpr + 0.02) {
                this.autoDprGoodWindows = 0;
                this.pixelRatio = Math.max(minDpr, Math.round((cur - 0.1) * 20) / 20);
                this.renderer.setPixelRatio(this.pixelRatio);
                this.onResize();
              } else if (avgFps > 54 && cur < this.pixelRatioCap - 0.02) {
                if (++this.autoDprGoodWindows >= 2) {
                  this.autoDprGoodWindows = 0;
                  this.pixelRatio = Math.min(this.pixelRatioCap, Math.round((cur + 0.05) * 20) / 20);
                  this.renderer.setPixelRatio(this.pixelRatio);
                  this.onResize();
                }
              } else {
                this.autoDprGoodWindows = 0;
              }
            }
          }
        } else {
          this.autoDprStartMs = 0;
          this.autoDprFrames = 0;
        }
        // God rays: visible ONLY when the sun is in view (and OFF on Low!)
        if (ctx.sunShafts) {
          if (this.save.quality === 'low') {
            ctx.sunShafts.visible = false;
          } else {
            this.camera.getWorldDirection(this.t3);
            const sunDot = this.t3.dot(ctx.env.sunDir);
            const rayGain = clamp((sunDot - 0.12) / 0.55, 0, 1);
            ctx.sunShafts.visible = rayGain > 0.02 && (this.activePreset.id === 'sunny' || this.activePreset.id === 'sunset' || this.activePreset.id === 'misty');
            if (ctx.sunShafts.visible) {
              ctx.sunShafts.children.forEach(ch => {
                const sm = (ch as THREE.Sprite).material as THREE.SpriteMaterial;
                if (sm) sm.opacity = 0.13 * rayGain;
              });
            }
          }
        }
        if (this.blurPass) {
          const speedNorm = this.mode === 'race' && this.player ? clamp((pSpeed - 22) / 48, 0, 1) : 0;
          this.blurPass.uniforms.uStrength.value = this.save.quality === 'low' ? 0 : (this.save.quality === 'high' || this.save.quality === 'ultra' ? speedNorm * 0.85 : speedNorm * 0.45);
          // Subtle cinematic edge depth-of-field ONLY in garage/showroom views (0 during gameplay!)
          const dofTarget = (this.save.quality !== 'low' && this.mode === 'menu' && this.screen === 'garage') ? 0.55 : 0.0;
          this.blurPass.uniforms.uMenuDof.value = lerp(this.blurPass.uniforms.uMenuDof.value, dofTarget, 1 - Math.exp(-6 * Math.max(dt, 0.001)));
          this.blurPass.uniforms.uTime.value = tSec;
          // Localized heat haze distortion behind exhausts / hood fire (OFF on Low!)
          const hazeOn = this.save.quality !== 'low' && this.mode === 'race' && this.player && (this.player.nitroActive || this.player.damage > 72);
          if (hazeOn && this.player) {
            const src = this.player.nitroActive ? this.player.vis.exhaustLocal : this.player.vis.hoodLocal;
            this.localToWorld(this.player, src.x, src.y + 0.15, src.z - (this.player.nitroActive ? 0.8 : 0), this.t4);
            this.t4.project(this.camera);
            this.blurPass.uniforms.uHazeUv.value.set(this.t4.x * 0.5 + 0.5, this.t4.y * 0.5 + 0.5);
            this.blurPass.uniforms.uHazeAmt.value = this.player.nitroActive ? 1.0 : 0.75;
          } else {
            this.blurPass.uniforms.uHazeAmt.value = 0.0;
          }
        }
        const w = ctx.water;
        if (w) {
          if (w.timeUniform) w.timeUniform.value = tSec;
          w.rippleTex.offset.set((tSec * 0.021) % 1, (tSec * 0.014) % 1);
          w.causticTexs.forEach((tx, i) => tx.offset.set(((i === 0 ? 1 : -1) * tSec * 0.012) % 1, (tSec * 0.009) % 1));
        }
        flameMatBack.uniforms.uTime.value = tSec;
        flameMatUp.uniforms.uTime.value = tSec;
      }
      if (this.constructionMat) this.constructionMat.emissiveIntensity = (Math.sin(this.timeNow * 0.008) > 0 ? 2.6 : 0.25);

      if (this.mode === 'menu') {
        this.menuAngle += wallDt * (this.screen === 'garage' ? 0.34 : 0.09);
        this.updateMenuCamera(dt);
        this.tickMenuPreview(wallDt);
        for (const r of this.racers) {
          r.vel.set(0, 0, 0);
          r.vis.group.position.set(r.pos.x, r.pos.y, r.pos.z);
          r.vis.group.rotation.set(0, r.yaw, 0);
          r.vis.body.rotation.set(0, 0, 0);
        }
        this.audio.update(0, 0, 0, false);
      } else if (this.mode === 'race') {
        const pl = this.player!;
        if (!this.paused) {
          if (this.raceState === 'countdown') {
            this.countdownT -= wallDt;
            this.updateCountdownUI();
            if (this.countdownT <= 0.2) {
              this.raceState = 'running';
              this.raceTime = 0;
              this.physAcc = 0;
              this.audio.beep(1175, 0.3, 0.11, 'square');
              this.showMessage('GO!', this.raceCfg ? `${this.raceCfg.name} · ${this.raceCfg.laps} laps` : '', 1.6);
            }
            // revving + visuals while locked on the grid
            pl.input = this.playerInput();
            for (const r of this.racers) {
              this.updateTrackInfo(r);
              r.input = r.isPlayer ? pl.input : zeroInput();
              r.vf = 0; r.vr = 0;
              r.steerAngle = lerp(r.steerAngle, r.input.steer * 0.4, 1 - Math.exp(-8 * dt));
            }
            for (const r of this.racers) this.updateRacerVisual(r, dt, this.timeNow * 0.001);
            this.computePositions();
            this.updateTraffic(dt);
          } else {
            // Accurate real-time wall-clock race timer (independent of frame-rate dips!)
            this.raceTime += wallDt;
            // Fixed-step physics accumulator (1/60s step, bounded catch-up max 4 steps = 0.067s)
            const FIXED_DT = 1 / 60;
            this.physAcc = Math.min(this.physAcc + wallDt, FIXED_DT * 4);
            while (this.physAcc >= FIXED_DT) {
              this.physAcc -= FIXED_DT;
              for (const r of this.racers) {
                let inp: RaceInput;
                if (r.isPlayer && this.raceState === 'running') inp = this.player === r ? this.playerInput() : zeroInput();
                else if (r.isPlayer) inp = this.playerInput();
                else inp = this.aiInput(r, FIXED_DT);
                if (r.isPlayer && this.raceState === 'finished') inp = this.aiInput(r, FIXED_DT);
                this.stepRacer(r, inp, FIXED_DT);
              }
              this.collideAll();
            }
            this.updateTraffic(dt);
            for (const r of this.racers) this.updateRacerVisual(r, dt, this.timeNow * 0.001);
            if (this.tracks) {
              if (Math.abs(pl.vf) > 3) {
                this.trackAcc += Math.abs(pl.vf) * dt;
                while (this.trackAcc > 0.85) {
                  this.trackAcc -= 0.85;
                  for (const wi of [2, 3]) {
                    const src = pl.vis.wheelWorld[wi];
                    this.localToWorld(pl, src.x, 0, src.z, this.t1);
                    const gy = pl.onRoad ? pl.groundY + 0.035 : ctx.td.groundHeightAt(this.t1.x, this.t1.z) + 0.035;
                    this.tracks.spawn(this.t1.x, gy, this.t1.z, pl.yaw, pl.onRoad);
                  }
                }
              }
              this.tracks.update(dt);
            }
            this.computePositions();
            // 100% damage destruction event: fiery burst, smoke, camera shake, clean restart prompt (progress preserved!)
            if (pl.damage >= 100 && !this.destroyedShown && this.raceState === 'running') {
              this.destroyedShown = true;
              pl.vf = 0; pl.vr = 0;
              this.shakeKick = Math.max(this.shakeKick, 1.8);
              this.audio.crash(16);
              if (this.sparks) {
                for (let k = 0; k < 28; k++) {
                  const a = Math.random() * Math.PI * 2;
                  const sp = 6 + Math.random() * 14;
                  this.sparks.spawn({
                    pos: pl.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.9, (Math.random() - 0.5) * 1.8)),
                    vel: new THREE.Vector3(Math.cos(a) * sp, 4 + Math.random() * 10, Math.sin(a) * sp),
                    life: 0.45 + Math.random() * 0.45,
                    size: 0.25 + Math.random() * 0.3,
                    sizeEnd: 0.05,
                    color: k % 2 === 0 ? this.explSparkA : this.explSparkB,
                    alpha: 1,
                    gravity: 16,
                  });
                }
              }
              if (this.smoke) {
                for (let k = 0; k < 18; k++) {
                  this.smoke.spawn({
                    pos: pl.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.8, 0.8 + Math.random() * 0.5, (Math.random() - 0.5) * 2.2)),
                    vel: new THREE.Vector3((Math.random() - 0.5) * 3, 2.5 + Math.random() * 4, (Math.random() - 0.5) * 3),
                    life: 1.6 + Math.random() * 1.4,
                    size: 1.2 + Math.random() * 1.1,
                    sizeEnd: 3.4,
                    color: k % 3 === 0 ? this.fireSmokeDark : this.fireSmokeMid,
                    alpha: 0.78,
                    gravity: -1.2,
                  });
                }
              }
              this.showMessage('VEHICLE DESTROYED', 'Press T to restart · R to recover (progress saved)', 5.0);
            }
            if (this.raceState === 'finished') {
              this.finishDelay -= wallDt;
              if (this.finishDelay <= 0 && !this.resultsDone) this.finalizeResults();
            }
          }
          this.smoke?.update(dt);
          this.sparks?.update(dt);
        }
        this.updateRaceCamera(dt);
        // audio + living ambient soundscape (crowd cheers near grandstands, birds, rain, city noise, wind)
        const pl2 = this.player!;
        const rpmN = clamp(Math.abs(pl2.vf) / pl2.spec.maxSpeed, 0, 1) * 0.75 + (this.raceState === 'countdown' ? pl2.input.throttle * 0.35 : 0);
        const slip = pl2.drifting ? clamp(Math.abs(pl2.vr) / 9, 0, 1) : 0;
        let crowdNear = 0;
        if (ctx.life) {
          for (const sc of ctx.life.standCenters) {
            const d = Math.hypot(pl2.pos.x - sc.x, pl2.pos.z - sc.z);
            if (d < 85) crowdNear = Math.max(crowdNear, 1 - d / 85);
          }
        }
        const ambient = {
          crowd: crowdNear,
          birds: ctx.env.id === 'city' ? 0.15 * this.activePreset.birds : this.activePreset.birds,
          rain: this.activePreset.rain,
          city: ctx.env.id === 'city' ? 1 : 0,
          windBase: this.activePreset.wind,
        };
        this.audio.update(rpmN, pl2.input.throttle, slip, !this.paused, Math.pow(clamp(Math.abs(pl2.vf) / pl2.spec.maxSpeed, 0, 1), 2) * 0.13, ambient, dt);
        if (this.screen === 'none' || this.screen === 'pause') this.updateHUD();
        this.minimapTick += dt;
        if (this.minimapTick > 0.05 && this.screen === 'none') { this.minimapTick = 0; this.drawMinimap(); }
      }
    }
    if (this.ctx) {
      const tRend = import.meta.env.DEV ? performance.now() : 0;
      if (this.composer && this.save.quality !== 'low') this.composer.render();
      else this.renderer.render(this.ctx.scene, this.camera);
      if (import.meta.env.DEV && rawDt > 0) {
        const frameMs = rawDt * 1000;
        const renderMs = performance.now() - tRend;
        this.frameSamples.push(frameMs);
        if (this.frameSamples.length > 120) this.frameSamples.shift();
        if (this.frameSamples.length % 30 === 0) {
          const sorted = [...this.frameSamples].sort((a, b) => a - b);
          const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
          const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
          const worst = sorted[sorted.length - 1];
          const info = this.renderer.info;
          (window as unknown as Record<string, unknown>).__APEX_PERF_LIVE__ = {
            fps: +(1000 / Math.max(avg, 0.1)).toFixed(1),
            avgFrameMs: +avg.toFixed(2),
            p95FrameMs: +p95.toFixed(2),
            worstFrameMs: +worst.toFixed(2),
            renderMs: +renderMs.toFixed(2),
            drawCalls: info.render.calls,
            triangles: info.render.triangles,
            geometries: info.memory.geometries,
            textures: info.memory.textures,
            pixelRatio: this.pixelRatio,
            quality: this.save.quality,
            countdownT: +this.countdownT.toFixed(2),
            raceTime: +this.raceTime.toFixed(2),
          };
        }
      }
    }
  }

  private updateTraffic(dt: number) {
    if (!this.ctx) return;
    const td = this.ctx.td;
    for (const car of this.traffic) {
      car.idxF = (car.idxF + (car.speed / td.spacing) * dt) % td.count;
      this.positionTrafficCar(car, td);
    }
  }
}
