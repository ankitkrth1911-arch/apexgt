# Apex GP — 3D Racing

A realistic 3D browser racing game built with **Three.js**, **TypeScript**, and **Vite** — featuring real CC0/CC-BY 3D assets, PBR materials, HDRI image-based lighting, progressive fast loading, volumetric headlight beams, color grading, dynamic weather, living crowds/wildlife, AI opponents, garage, store, engine builder, and saved career progress.

## Run Locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # outputs to dist/ (~21.3 MB, all files < 2 MB)
npm run preview    # preview production build locally
```

## Controls

| Key | Action |
|---|---|
| `W` / `A` / `S` / `D` or Arrow keys | Accelerate / steer / brake-reverse |
| `Space` | Handbrake (drift — refills nitro) |
| `Shift` | Nitro boost |
| `C` | Cycle camera (**Chase / Far Chase / Hood / Cockpit**) |
| `L` | Cycle headlights (**Off / Low Beam / High Beam**) |
| `H` | Toggle hazard lights |
| `R` | Reset car to track |
| `T` | Instant restart race |
| `Esc` / `P` | Pause (shows live POS / LAP / TIME / DMG% telemetry) |
| `M` | Mute / unmute audio |

Touch controls appear automatically on touch devices.

## Highlights

- **Fast Progressive Loading:** Interactive Main Menu renders immediately with zero blocking wait on track assets; selected hero car & active map stream in parallel with a real progress bar.
- **Compressed Assets & Caching:** `dist/` reduced from `54.13 MB` to **`21.28 MB`** (`-60.7%`) with Draco + 512px WebP `pine-tree.glb`, mozjpeg PBR textures, split Vite chunks (`three-addons` vendor bundle), and immutable `Cache-Control` headers (`vercel.json` & `public/_headers`).
- **Hero Car (`CarConcept` glTF, Draco/KTX2):** Clearcoat metallic paint, reflective glass, matte rubber tyres, metallic alloy rims, **stationary brake calipers**, **synced animated steering wheel**, physics-driven suspension travel (dive/squat/roll), **Off/Low/High LED headlights + volumetric beam cones**, reverse/brake/turn/hazard lights, and **thermal brake disc glow**.
- **PBR & Cinematic Post-Processing:** ACES Filmic tone mapping, selective `UnrealBloomPass` (`threshold: 0.94`), **6 color-grading presets** (`daylight`, `overcast`, `sunset`, `night`, `wetNight`, `cinematic`), subtle optical vignette, and peripheral speed motion blur.
- **Sky, Weather & Living World:** Dual-layer drifting clouds, **7 weather modes** (`Auto`, `Sunny`, `Cloudy`, `Misty`, `Rainy`, `Sunset`, `Night`), wet-road dynamic PBR blending + water spray, layered alpine/desert horizon ridges, planar-reflecting lakes/oasis pool, real Poly Haven bushes/ferns/rocks, swaying trees, grandstands with cheering/waving spectators, marshals, photographers with flashes, and circling/scattering bird flocks.
- **Ambient & Vehicle Audio:** Web Audio engine voice per car class, turbo whistle, gear shifts, tyre skid, crash thuds, wind, crowd cheers near grandstands, birdsong, rain hiss, and city hum.
- **4 Graphics Presets:** `Ultra` (4K shadows), `High`, `Medium`, and `Low` (tuned for integrated Radeon graphics).
- **Gameplay & Progression:** 4 car classes, 3 tracks across 10 career levels, AI opponents, ramp jump over oasis pool, 100% damage explosion event, 11 achievements, Garage, Store, Engine Builder, and versioned `localStorage` persistence (`apex-gp-save-v1`).

## Source Layout

- `src/game/game.ts` — Renderer, `EffectComposer`, progressive loader, physics, AI, UI/Garage/Store/Engine Builder, save system
- `src/game/world.ts` — Tracks, terrain/road/curbs, car builders (`buildHeroCar`, `buildCar`), particles, tyre tracks, resource disposal
- `src/game/realism.ts` — Weather & color-grading presets, living sky dome, rain, drifters, bird flocks, grandstands/crowds, forest/city showcase kits, volumetric beams
- `src/game/audio.ts` — Synthesized engine & ambient soundscape
- `CREDITS.md` — Third-party asset credits & licenses (Poly Haven CC0, ambientCG CC0, Khronos CarConcept CC-BY-4.0)

Add `?debug=1` to the URL to expose `window.__apexGame` in the console.
