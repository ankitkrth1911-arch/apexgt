export type StoreCategory = 'cars' | 'engines' | 'performance' | 'looks' | 'interior' | 'lights' | 'special';

export const STORE_CATEGORIES: { id: StoreCategory; label: string; icon: string }[] = [
  { id: 'cars', label: 'Buy Car', icon: '🏎' },
  { id: 'engines', label: 'Engines', icon: '⚙' },
  { id: 'performance', label: 'Performance', icon: '⚡' },
  { id: 'looks', label: 'Looks', icon: '🎨' },
  { id: 'interior', label: 'Interior', icon: '🪑' },
  { id: 'lights', label: 'Lights', icon: '💡' },
  { id: 'special', label: 'Special', icon: '🔥' },
];

export interface CosmeticItem {
  id: string;
  cat: Exclude<StoreCategory, 'cars' | 'engines' | 'performance'>;
  slot: 'finish' | 'paint' | 'rim' | 'interior' | 'headlight' | 'taillight' | 'underglow' | 'smoke' | 'flame' | 'horn';
  name: string;
  desc: string;
  price: number;
  swatch: string;
  value: string | number;
  unlockLevel?: number;
}

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Looks — Paint Finishes
  { id: 'fin-gloss', cat: 'looks', slot: 'finish', name: 'Showroom Gloss', desc: 'Deep wet-look clearcoat lacquer.', price: 0, swatch: 'linear-gradient(135deg,#fff,#4b5563)', value: 'gloss' },
  { id: 'fin-metallic', cat: 'looks', slot: 'finish', name: 'Metallic Flake', desc: 'High-metalness pearl flake sparkle.', price: 220, swatch: 'linear-gradient(135deg,#cbd5e1,#1e293b,#94a3b8)', value: 'metallic' },
  { id: 'fin-matte', cat: 'looks', slot: 'finish', name: 'Stealth Matte', desc: 'Satin-flat motorsport wrap finish.', price: 280, swatch: 'linear-gradient(135deg,#334155,#0f172a)', value: 'matte' },
  // Looks — Signature Paints
  { id: 'pt-crimson', cat: 'looks', slot: 'paint', name: 'Crimson Red', desc: 'Classic Italian racing red.', price: 0, swatch: '#b30f1d', value: 0xb30f1d },
  { id: 'pt-cobalt', cat: 'looks', slot: 'paint', name: 'Cobalt Racing Blue', desc: 'Rich metallic track blue.', price: 150, swatch: '#1446a0', value: 0x1446a0 },
  { id: 'pt-brg', cat: 'looks', slot: 'paint', name: 'British Racing Green', desc: 'Heritage endurance green.', price: 180, swatch: '#0f5b3a', value: 0x0f5b3a },
  { id: 'pt-solar', cat: 'looks', slot: 'paint', name: 'Solar Yellow', desc: 'High-visibility supercar yellow.', price: 200, swatch: '#d9910d', value: 0xd9910d },
  { id: 'pt-midnight', cat: 'looks', slot: 'paint', name: 'Midnight Carbon', desc: 'Obsidian black clearcoat.', price: 240, swatch: '#14171d', value: 0x14171d },
  { id: 'pt-pearl', cat: 'looks', slot: 'paint', name: 'Pearl White', desc: 'Tri-coat luminous white.', price: 210, swatch: '#d9dde2', value: 0xd9dde2 },
  // Looks — Rims
  { id: 'rim-silver', cat: 'looks', slot: 'rim', name: 'Alloy Silver', desc: 'Clean machined 5-spoke alloy.', price: 0, swatch: '#d8dde3', value: 0xd8dde3 },
  { id: 'rim-gold', cat: 'looks', slot: 'rim', name: 'Forged Gold', desc: 'Classic motorsport gold finish.', price: 260, swatch: '#d4a644', value: 0xd4a644 },
  { id: 'rim-bronze', cat: 'looks', slot: 'rim', name: 'Track Bronze', desc: 'Satin dark bronze racing rims.', price: 240, swatch: '#8c6844', value: 0x8c6844 },
  { id: 'rim-graphite', cat: 'looks', slot: 'rim', name: 'Gunmetal Dark', desc: 'Stealth dark titanium finish.', price: 220, swatch: '#3e444c', value: 0x3e444c },
  // Interior
  { id: 'int-stock', cat: 'interior', slot: 'interior', name: 'Stock Alcantara', desc: 'Factory cockpit trim & wheel.', price: 0, swatch: '#2b3038', value: 'stock' },
  { id: 'int-carbon', cat: 'interior', slot: 'interior', name: 'Carbon Race Pack', desc: 'Lightweight carbon dash & bucket seats.', price: 320, swatch: '#181c22', value: 'carbon' },
  { id: 'int-crimson', cat: 'interior', slot: 'interior', name: 'GT Crimson Stitch', desc: 'Red-stitched racing seats & steering.', price: 360, swatch: '#7f1d1d', value: 'crimson' },
  // Lights
  { id: 'hl-ice', cat: 'lights', slot: 'headlight', name: 'LED Ice White', desc: 'Crisp 6000K projector beams.', price: 0, swatch: '#eef5ff', value: 0xffe8bf },
  { id: 'hl-xenon', cat: 'lights', slot: 'headlight', name: 'Xenon Blue', desc: 'High-intensity 8000K cool tint.', price: 180, swatch: '#7cc4ff', value: 0x99d0ff },
  { id: 'hl-amber', cat: 'lights', slot: 'headlight', name: 'GT3 Yellow', desc: 'Endurance-spec amber lenses.', price: 210, swatch: '#ffd24d', value: 0xffd24d },
  { id: 'tl-red', cat: 'lights', slot: 'taillight', name: 'Factory Red', desc: 'Standard LED brake signature.', price: 0, swatch: '#ff1818', value: 0xff1818 },
  { id: 'tl-crimson', cat: 'lights', slot: 'taillight', name: 'Laser Crimson', desc: 'Ultra-bright deep laser tail bar.', price: 160, swatch: '#ff0044', value: 0xff0044 },
  { id: 'ug-none', cat: 'lights', slot: 'underglow', name: 'No Underglow', desc: 'Clean factory underbody.', price: 0, swatch: '#11151d', value: 0 },
  { id: 'ug-cyan', cat: 'lights', slot: 'underglow', name: 'Neon Cyan', desc: 'Cool cyan ground underglow.', price: 280, swatch: '#00e5ff', value: 0x00e5ff },
  { id: 'ug-orange', cat: 'lights', slot: 'underglow', name: 'Apex Orange', desc: 'Signature orange underglow.', price: 280, swatch: '#ff6a26', value: 0xff6a26 },
  { id: 'ug-purple', cat: 'lights', slot: 'underglow', name: 'Violet Pulse', desc: 'Deep street-night purple glow.', price: 320, swatch: '#a855f7', value: 0xa855f7 },
  // Special
  { id: 'smk-grey', cat: 'special', slot: 'smoke', name: 'Natural Grey', desc: 'Realistic rubber tyre smoke.', price: 0, swatch: '#b8bcc2', value: 0xb8bcc2 },
  { id: 'smk-red', cat: 'special', slot: 'smoke', name: 'Crimson Drift', desc: 'Tinted red drift smoke.', price: 240, swatch: '#ef4444', value: 0xef4444 },
  { id: 'smk-cyan', cat: 'special', slot: 'smoke', name: 'Ice Blue Drift', desc: 'Electric blue drift clouds.', price: 240, swatch: '#38bdf8', value: 0x38bdf8 },
  { id: 'flm-orange', cat: 'special', slot: 'flame', name: 'Nitro Amber', desc: 'Classic orange-white exhaust flame.', price: 0, swatch: '#ff7a22', value: 0xff7a22 },
  { id: 'flm-blue', cat: 'special', slot: 'flame', name: 'Titanium Blue', desc: 'High-heat blue afterburner flame.', price: 300, swatch: '#3b82f6', value: 0x3b82f6 },
  { id: 'hrn-std', cat: 'special', slot: 'horn', name: 'Dual-Tone GT', desc: 'Crisp factory dual-tone horn.', price: 0, swatch: '#94a3b8', value: 440 },
  { id: 'hrn-air', cat: 'special', slot: 'horn', name: 'Pit Air Horn', desc: 'High-pitched racing air horn.', price: 140, swatch: '#fbbf24', value: 660 },
];

export const CAR_PRICES: Record<'sports' | 'muscle' | 'truck' | 'formula', number> = {
  sports: 0,
  muscle: 850,
  truck: 1400,
  formula: 2400,
};

export interface CosmeticsSave {
  finish: 'gloss' | 'matte' | 'metallic';
  interior: string;
  headlight: number;
  taillight: number;
  underglow: number;
  smoke: number;
  flame: number;
  horn: number;
}

export const DEFAULT_COSMETICS: CosmeticsSave = {
  finish: 'gloss',
  interior: 'stock',
  headlight: 0xffe8bf,
  taillight: 0xff1818,
  underglow: 0,
  smoke: 0xb8bcc2,
  flame: 0xff7a22,
  horn: 440,
};
