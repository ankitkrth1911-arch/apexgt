// Synthesized engine / skid / impact / ambient world audio (Web Audio, no external assets).
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export interface AmbientState {
  crowd: number;   // 0..1 proximity to grandstands / spectators
  birds: number;   // 0..1 daytime forest/outdoor birds
  rain: number;    // 0..1 rainy weather
  city: number;    // 0..1 urban traffic hum
  windBase: number; // 0..1 weather wind
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineBus: GainNode | null = null;
  private fxBus: GainNode | null = null;
  private volMaster = 0.9;
  private volEngine = 1.0;
  private volFx = 1.0;
  private engOsc: OscillatorNode | null = null;
  private engOsc2: OscillatorNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engGain: GainNode | null = null;
  private skidGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private cityGain: GainNode | null = null;
  private birdTimer = 0;
  private turboTier = 0;
  private exhaustTier = 0;
  private voiceFreqMult = 1;
  private voiceFilterBase = 380;
  private whistleOsc: OscillatorNode | null = null;
  private whistleGain: GainNode | null = null;
  muted = false;

  /** Per-car-type engine timbre (keys kept for save compatibility: sports=M4 Comp, muscle=M3 E36, truck=i4 M50 AWD, formula=M4 GT3 EVO). */
  setCarVoice(id: string) {
    const v: Record<string, { f: number; base: number }> = {
      sports: { f: 1, base: 430 }, muscle: { f: 0.62, base: 260 },
      truck: { f: 0.5, base: 220 }, formula: { f: 1.5, base: 720 },
    };
    const got = v[id] || v.sports;
    this.voiceFreqMult = got.f; this.voiceFilterBase = got.base;
  }

  /** Engine timbre follows the installed build (turbo/exhaust tiers). */
  setEngineMods(turbo: number, exhaust: number) {
    this.turboTier = turbo; this.exhaustTier = exhaust;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volMaster;
      this.master.connect(this.ctx.destination);
      this.engineBus = this.ctx.createGain(); this.engineBus.gain.value = this.volEngine;
      this.engineBus.connect(this.master);
      this.fxBus = this.ctx.createGain(); this.fxBus.gain.value = this.volFx;
      this.fxBus.connect(this.master);

      // engine: saw + sub square through lowpass
      this.engFilter = this.ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 420; this.engFilter.Q.value = 2;
      this.engGain = this.ctx.createGain(); this.engGain.gain.value = 0.0;
      this.engOsc = this.ctx.createOscillator(); this.engOsc.type = 'sawtooth'; this.engOsc.frequency.value = 55;
      this.engOsc2 = this.ctx.createOscillator(); this.engOsc2.type = 'square'; this.engOsc2.frequency.value = 28;
      const g2 = this.ctx.createGain(); g2.gain.value = 0.5;
      this.engOsc.connect(this.engFilter); this.engOsc2.connect(g2); g2.connect(this.engFilter);
      this.engFilter.connect(this.engGain); this.engGain.connect(this.engineBus);
      this.engOsc.start(); this.engOsc2.start();

      // shared 2s white noise buffer
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      // pink-ish noise buffer for softer crowd/rain/city beds
      const pbuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const pdata = pbuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        pdata[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.08) * 1.4));
      }

      // skid: looping noise through bandpass
      const noise = this.ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 1.1;
      this.skidGain = this.ctx.createGain(); this.skidGain.gain.value = 0;
      noise.connect(bp); bp.connect(this.skidGain); this.skidGain.connect(this.fxBus);
      noise.start();

      // wind: lowpass noise, gain follows speed + weather
      const windSrc = this.ctx.createBufferSource(); windSrc.buffer = pbuf; windSrc.loop = true;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 390;
      this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
      windSrc.connect(lp); lp.connect(this.windGain); this.windGain.connect(this.fxBus);
      windSrc.start();

      // crowd cheer bed (bandpass murmur that swells as car nears grandstands)
      const crowdSrc = this.ctx.createBufferSource(); crowdSrc.buffer = pbuf; crowdSrc.loop = true;
      this.crowdFilter = this.ctx.createBiquadFilter();
      this.crowdFilter.type = 'bandpass';
      this.crowdFilter.frequency.value = 720;
      this.crowdFilter.Q.value = 0.65;
      this.crowdGain = this.ctx.createGain(); this.crowdGain.gain.value = 0;
      crowdSrc.connect(this.crowdFilter); this.crowdFilter.connect(this.crowdGain); this.crowdGain.connect(this.fxBus);
      crowdSrc.start();

      // rain hiss bed (highpass + gentle lowpass)
      const rainSrc = this.ctx.createBufferSource(); rainSrc.buffer = pbuf; rainSrc.loop = true;
      const rhp = this.ctx.createBiquadFilter(); rhp.type = 'highpass'; rhp.frequency.value = 1400;
      const rlp = this.ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 6200;
      this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
      rainSrc.connect(rhp); rhp.connect(rlp); rlp.connect(this.rainGain); this.rainGain.connect(this.fxBus);
      rainSrc.start();

      // city distant traffic hum
      const citySrc = this.ctx.createBufferSource(); citySrc.buffer = pbuf; citySrc.loop = true;
      const clp = this.ctx.createBiquadFilter(); clp.type = 'lowpass'; clp.frequency.value = 210;
      this.cityGain = this.ctx.createGain(); this.cityGain.gain.value = 0;
      citySrc.connect(clp); clp.connect(this.cityGain); this.cityGain.connect(this.fxBus);
      citySrc.start();

      // turbo whistle (gain follows boost x rpm; silent on naturally-aspirated builds)
      this.whistleOsc = this.ctx.createOscillator(); this.whistleOsc.type = 'sine'; this.whistleOsc.frequency.value = 1600;
      this.whistleGain = this.ctx.createGain(); this.whistleGain.gain.value = 0;
      this.whistleOsc.connect(this.whistleGain); this.whistleGain.connect(this.engineBus);
      this.whistleOsc.start();
      (this as any)._noiseBuf = buf;
    } catch { this.ctx = null; }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volMaster, this.ctx.currentTime, 0.05);
  }

  /** Independent bus volume control (0..1 each). Reuses single GainNode buses — zero duplicate sources. */
  setBusVolumes(master: number, engine: number, fx: number) {
    this.volMaster = clamp01(master);
    this.volEngine = clamp01(engine);
    this.volFx = clamp01(fx);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volMaster, t, 0.05);
    if (this.engineBus) this.engineBus.gain.setTargetAtTime(this.volEngine, t, 0.05);
    if (this.fxBus) this.fxBus.gain.setTargetAtTime(this.volFx, t, 0.05);
  }

  update(rpmNorm: number, throttle: number, slip: number, active: boolean, wind = 0, ambient?: AmbientState, dt = 0.016) {
    if (!this.ctx || !this.engGain || !this.engOsc || !this.engOsc2 || !this.engFilter || !this.skidGain) return;
    const t = this.ctx.currentTime;
    const f = (52 + rpmNorm * 210) * (1 + this.turboTier * 0.05) * this.voiceFreqMult;
    this.engOsc.frequency.setTargetAtTime(f, t, 0.06);
    this.engOsc2.frequency.setTargetAtTime(f / 2, t, 0.06);
    this.engFilter.Q.value = 2 + this.turboTier * 0.8 + this.exhaustTier * 0.3;
    this.engFilter.frequency.setTargetAtTime(this.voiceFilterBase + rpmNorm * 1600 + throttle * 300 + this.turboTier * 160 + this.exhaustTier * 120, t, 0.08);
    if (this.whistleOsc && this.whistleGain) {
      this.whistleOsc.frequency.setTargetAtTime(1500 + rpmNorm * 1700 + this.turboTier * 250, t, 0.1);
      this.whistleGain.gain.setTargetAtTime(active ? clamp01(rpmNorm - 0.3) * 0.013 * this.turboTier : 0, t, 0.12);
    }
    this.engGain.gain.setTargetAtTime(active ? 0.028 + throttle * 0.05 + rpmNorm * 0.02 + this.exhaustTier * 0.008 : 0, t, 0.09);
    this.skidGain.gain.setTargetAtTime(active ? Math.min(0.16, slip * 0.16) : 0, t, 0.05);

    const amb = ambient;
    const windAmt = Math.min(0.18, wind + (amb ? amb.windBase * 0.06 : 0));
    if (this.windGain) this.windGain.gain.setTargetAtTime(active ? windAmt : (amb ? amb.windBase * 0.025 : 0), t, 0.14);

    if (this.crowdGain && this.crowdFilter) {
      const cAmt = active && amb ? clamp01(amb.crowd) : 0;
      const swell = 0.85 + 0.15 * Math.sin(t * 2.1);
      this.crowdGain.gain.setTargetAtTime(cAmt * 0.14 * swell, t, 0.18);
      this.crowdFilter.frequency.setTargetAtTime(560 + cAmt * 520, t, 0.2);
    }
    if (this.rainGain) {
      const rAmt = amb ? clamp01(amb.rain) : 0;
      this.rainGain.gain.setTargetAtTime(rAmt * (active ? 0.11 : 0.055), t, 0.25);
    }
    if (this.cityGain) {
      const ctAmt = amb ? clamp01(amb.city) : 0;
      this.cityGain.gain.setTargetAtTime(ctAmt * (active ? 0.075 : 0.04), t, 0.3);
    }
    // gentle birdsong chirps in daytime outdoor areas
    if (!this.muted && amb && amb.birds > 0.05 && this.master) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 1.8 + Math.random() * 4.2;
        this.chirp(amb.birds);
      }
    }
  }

  private chirp(intensity: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const base = 2400 + Math.random() * 1700;
    const vol = Math.min(0.024, 0.014 * intensity);
    const notes = 1 + (Math.random() > 0.45 ? 1 : 0);
    for (let i = 0; i < notes; i++) {
      const st = t + i * (0.09 + Math.random() * 0.06);
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.25), st);
      o.frequency.exponentialRampToValueAtTime(base * (1.28 + Math.random() * 0.25), st + 0.055);
      o.frequency.exponentialRampToValueAtTime(base * 0.96, st + 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(vol, st + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.12);
      o.connect(g); g.connect(this.master);
      o.start(st); o.stop(st + 0.13);
    }
  }

  /** Short gearbox shift blip. */
  shift() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    o.connect(lp); lp.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.12);
  }

  crash(intensity: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const buf = (this as any)._noiseBuf as AudioBuffer | undefined;
    if (!buf) return;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    src.playbackRate.value = 0.4 + Math.random() * 0.3;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500 + intensity * 60;
    const g = this.ctx.createGain();
    const v = Math.min(0.5, 0.1 + intensity * 0.03);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(t, Math.random()); src.stop(t + 0.3);
    // low thud
    const osc = this.ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(90, t); osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(v * 0.9, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(og); og.connect(this.master); osc.start(t); osc.stop(t + 0.3);
  }

  beep(freq: number, dur = 0.14, vol = 0.12, type: OscillatorType = 'square') {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
}
