# Apex GP — 3D Racing

A realistic-style 3D racing game in the browser, built with **Three.js** (no external art assets — cars, tracks, textures and effects are all procedural).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build: `npm run build` (output in `dist/`).

## Controls

| Key | Action |
|---|---|
| `W` / `A` / `S` / `D` or Arrow keys | Accelerate / steer / brake-reverse |
| `Space` | Handbrake (drift) |
| `Shift` | Nitro boost |
| `C` | Cycle camera (chase / far / hood) |
| `R` | Reset car to track |
| `Esc` / `P` | Pause |
| `M` | Mute |

Touch controls appear automatically on touch devices.

## What's in the game

- **4 cars** — Falcon GT (sports), Outlaw 440 (muscle, unlock Lv2), TrailBoss (off-road truck, unlock Lv4), Vortex F1 (formula, unlock Lv6). Each has its own top speed, acceleration, braking, grip, turn rate and drift behaviour, plus 10 paint colours.
- **3 environments** — Neon City at night (lit towers, street lights, headlights), Dune Highway at sunset, and an Alpine mountain pass with guardrails and elevation changes.
- **5 AI opponents** with aggressive / careful / balanced styles. They follow a precomputed racing line, brake for corners, overtake, avoid traffic and obstacles, use nitro on straights, occasionally make mistakes, and get faster every level.
- **10 levels** cycling the three tracks with rising AI skill, more laps, traffic and hazard zones (tyre stacks, concrete barriers, construction chicanes, rock falls, oil slicks). Collisions cause damage that slows the car.
- **11 achievements** (First Victory, Clean Lap, Drift Royalty, 200 Club, Apex Champion…) and full progress saved in `localStorage`.
- **Effects** — tyre smoke when drifting/braking hard, exhaust puffs, nitro flames, off-road dust, collision sparks, body roll/pitch, steering+spinning wheels, speed-sensitive FOV and high-speed camera shake.
- **Performance** — instanced scenery, a single 900-particle smoke system, and adaptive resolution/shadow quality that targets 60 FPS on ordinary laptops (live FPS counter in the HUD).

Physics is an arcade bicycle model with lateral-grip separation, so handbrake drifts, oil-slick moments and off-road bog-down all emerge from the same simulation used by the AI.

Source layout: `src/game/world.ts` (tracks, environments, car builder, particles), `src/game/game.ts` (physics, AI, race flow, UI), `src/game/audio.ts` (synthesised engine/skid audio), `src/main.tsx` (entry).

Adding `?debug=1` to the URL exposes the game object as `window.__apexGame` for tinkering in the console.

# apexgt
