# Realism upgrade plan

Goal: a grounded, cinematic, real-place feel. Gameplay, physics, AI, track layouts,
levels, achievements and saves are preserved unless a milestone explicitly adds
content (Milestone 2+). Everything procedural is labelled as such; downloaded assets
are inventoried in `docs/ASSETS_TO_DOWNLOAD.md` and `CREDITS.md`.

## Inspection summary (current state before this pass)

- Three.js r188, single `THREE.DirectionalLight` shadow camera following the player,
  hemisphere fill, ACES tone mapping, per-environment PMREM (generated gradient scenes).
- Cars were fully procedural extrusions with canvas textures; trees were cone+cylinder
  instancing; rocks were displaced icosahedra with vertex colours; ground/road used
  canvas noise textures; water was a planar reflector with scrolling ripple/caustic
  overlays; smoke was a soft particle shader system. No glTF loading, no post-processing
  composer yet (flame cones built but not yet triggered/lighting-wired).

## Milestone 1 — Forest track + one hero car (this pass, awaiting approval)

The existing mountain layout becomes the forest pass (same spline/physics — graphics only):

- **Real PBR textures (CC0):** ambientCG Grass 001 forest floor, Asphalt 001 normal/
  roughness detail on the road, Bark 002 on trunks, Gravel 001 shoulders.
- **Scanned rocks (CC0):** Poly Haven Rock 07 + Stone 01 glTFs loaded at startup,
  normalized and cloned as large hero rocks beside the road; procedural displaced
  rocks remain for distant scatter.
- **Roadside dressing:** per-instance pine tint variation, procedural bushes, alpha-card
  grass tufts, chevron warning signs on tight corners (correct pointing direction),
  existing guardrails/marker posts/flags.
- **Hero car (Falcon GT sports):** panel-gap/handle/indicator trim, interior with driver
  (helmet/visor/steering wheel; full dash/seats on the truck), lower-body dirt shader,
  per-wheel suspension travel over bumps, brake discs/calipers are texture-drawn on the
  rim caps (honest simplification — see matrix).
- **Asset pipeline:** `Game.preloadRealAssets()` loads textures + glTF rocks behind the
  loading screen; missing files fall back to procedural versions with a console warning
  naming the asset. No primitive is silently substituted.

**Known Milestone-1 gaps (honest list):** pine trees are still tinted cones pending a
decimated scanned tree (see ASSETS_TO_DOWNLOAD.md); the hero car is still the procedural
Falcon GT pending a licensed glTF car with separable wheels; distant mountain silhouettes
and an HDRI sky are not yet in; no events on the forest track yet.

## Rendering checklist — status

| # | Requested effect | Status |
|---|---|---|
| 1 | Clearcoat + metallic flakes | Clearcoat done (MeshPhysicalMaterial + orange-peel roughness). Flakes **simplified**: speckle roughness variation, no true glint-flake shader yet |
| 2 | Dynamic reflections | **Done (env-map PMREM per environment; planar water reflection)**. Screen-space reflections **missing** (planned Ultra) |
| 3 | Parallax occlusion on road | **Missing** — photo normal+roughness used instead; POM needs a custom shader patch (planned) |
| 4 | Leaf translucency | **Simplified** — flag cloth has a backlit-SSS shader; real leaf cards arrive with scanned trees |
| 5 | Cascaded shadow maps | **Simplified** — single 2048² shadow camera (±58 m) following the player; full CSM is planned for High/Ultra |
| 6 | Water ripples + splashes | Ripples **simplified** (reflector distortion + scrolling layers + caustics). Car splash particles **missing** |
| 7 | Volumetric smoke | **Simplified** — soft sprite smoke + ground haze layers; no raymarched volumetrics |
| 8 | Heat haze | **Missing** (needs scene-texture distortion pass; planned after composer) |
| 9 | God rays | **Missing** (planned as soft light-shaft billboards in forest sun gaps — an approximation, labelled as such) |
| 10 | Per-object motion blur | **Missing** — velocity-buffer motion blur is not viable in our budget; speed is conveyed by FOV/shake/wind audio instead |
| 11 | Photo-scanned trees/rocks | Rocks **done** (Poly Haven CC0). Trees **pending decimated asset** |
| — | IBL / AO / contact shadows | PMREM IBL done; AO is baked (vertex + contact blobs + texture AO), no SSAO pass yet; contact shadows done |
| — | DOF in menus only | **Missing** (planned: menu-only backdrop blur pass) |
| — | ACES + bloom + grade + AA | ACES done. Bloom/grade LUT pending composer stage (flames already emit >1 HDR colour). Renderer MSAA on; composer will need FXAA/SMAA |

## Milestone 2 — Events (after approval, one at a time, each with warning + safe route)

Designed so no random debris ever sits on the racing line; every event is telegraphed:

1. **Ramp jump** — signed kicker before the crest, landing zone clear, speed-scrubbing runoff.
2. **Lifting drawbridge** — warning lights + barrier arms, predictable cycle visible from afar, safe to wait.
3. **Collapsing bridge + shortcut** — cracked section with dust telegraphing before it drops; lower road dives under.
4. **Train crossing** — bells/lights, train passes on a fixed timetable, road resumes cleanly.
5. **Tunnel** — portal warning signs, interior lights, echo audio, no obstacles inside.
6. **Water splash zone** — signed flooded dip after the pool; passable slowly, deep line penalized.
7. **Rockslide beside the road** — falls on the shoulder outside the racing line with dust warning, never onto it.

## Milestone 3 — Cars ×10, worlds ×5, cameras, weather

- Cars: hypercar, sports (hero), muscle, rally, JDM drift, formula, SUV, pickup,
  classic, electric — each a `CarSpec` (physics/audio params are already data-driven)
  plus a licensed glTF visual with separable wheels. Garage already supports colour;
  wheel selection joins it once glTF wheels exist.
- Worlds: forest (M1), coast, desert canyon, rainy city + day/sunset/night lighting
  presets per layout. Rain = particle system + wet-surface material state (roughness/env
  intensity) + lens-droplet shader in cockpit/hood views.
- Cameras: chase/far/hood exist; cockpit from the new interiors; replay from a rolling
  transform-history buffer (no physics re-simulation).
- Audio: per-car engine timbre, gear-shift blips, surface-based tyre noise
  (asphalt/sand/mud/water grip multipliers already exist in the physics model), wind
  noise by speed, tunnel echo via convolver send.

## Milestone 4 — Content & performance polish

- 7 opponents (current 5 + 2 personalities via existing AI parameter sets; grid code
  generalized), career unlocks/achievements already in place and extended.
- LOD chains for scanned trees/rocks, texture compression (KTX2/Basis via gltfpack when
  glTF assets land), Ultra quality tier (CSM + POM + SSAO experiments behind settings).
- Quality tiers today: Low (no env reflections/AO/haze/bloom, 1024 shadows, capped DPR,
  reduced particles), Medium, High. Ultra is reserved for the effects above.
