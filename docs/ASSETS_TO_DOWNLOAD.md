# Real asset download list

Everything in `public/assets/` today is downloaded and wired in (see `CREDITS.md`).
This file lists what is still needed for the full realism pass, where to get it
legally, and exactly where to put it. **Until an item below is in place, the game
falls back to clearly-marked procedural stand-ins and logs a console warning naming
the missing asset** — nothing is silently replaced with a primitive.

## Already downloaded and integrated

| Asset | Source / license | Destination |
|---|---|---|
| Rock 07 (scanned, 1K PBR) | Poly Haven, CC0, Jenelle van Heerden | `public/assets/models/rock_07/` |
| Stone 01 (scanned, 1K PBR) | Poly Haven, CC0, Dario Barresi & Rico Cilliers | `public/assets/models/stone_01/` |
| Asphalt 001 (1K PBR) | ambientCG, CC0 | `public/assets/textures/asphalt/` |
| Grass 001 (1K PBR) | ambientCG, CC0 | `public/assets/textures/forest-ground/` |
| Bark 002 (1K PBR) | ambientCG, CC0 | `public/assets/textures/bark/` |
| Gravel 001 (1K PBR) | ambientCG, CC0 | `public/assets/textures/gravel/` |

## Still needed — hero car (Milestone 1 blocker for a true "glTF car")

Poly Haven has no usable car model (its only car is a tarp-covered vehicle).
Options, in order of preference:

1. **Khronos CarConcept** — CC-BY-4.0 (© Darmstadt Graphics Group GmbH, Eric Chadwick).
   GLB: https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/glTF-Binary/CarConcept.glb
   **Problem:** 117 MB with 4K textures. Before use: downscale textures to 2K
   (Blender or gltfpack) and ideally use the Draco/KTX2 variant in the same repo.
   Also remove/avoid the Khronos logos (separate trademark license).
   Wheel separation must be verified in Blender before integration.
2. **Any licensed real-car GLB you supply** (e.g. a Sketchfab model whose license
   allows redistribution in this project). Requirements for integration:
   - separate nodes/meshes for the 4 wheels (so they can steer/spin),
   - PBR materials (paint / glass / tyre / rim distinguishable),
   - < ~150k triangles, origin at ground centre, forward axis documented,
   - real-world scale (~4.5 m long).
   Drop it at `public/assets/models/hero-car/car.glb` and tell me its license —
   I will wire it to the existing Falcon GT physics spec and paint system.

## Still needed — trees (the cone pines are placeholders)

Poly Haven's scanned trees are photogrammetry-heavy and cannot be instanced as-is:

| Asset | Raw size | What to do |
|---|---|---|
| `pine_sapling_small` (Poly Haven, CC0) | 398k tris, 17.7 MB bin + 1K textures (~3 MB) | Download the 1K glTF set from the Poly Haven API (`/files/pine_sapling_small`), decimate in Blender to ≤25k tris (LOD0) / ≤8k (LOD1), export GLB to `public/assets/models/pine-tree/` |
| `fir_tree_01` (Poly Haven, CC0) | 7.8M tris raw | Same decimation pipeline; taller hero trees near the start line only |
| `anthurium_botany_01` (Poly Haven, CC0) | only 4.1k tris | Usable almost as-is as a roadside bush — download 1K set to `public/assets/models/bush/` |

Until a decimated tree lands, pines remain tinted cones (kept deliberately readable
for gameplay) and bushes/grass are procedural. Trees are the single biggest remaining
visual gap — everything else on the forest track now uses real textures/scans.

## Still needed — sky/HDRI and extra variety (Milestone 2+)

- **HDRI sky (CC0):** one 1K/2K `.hdr` from Poly Haven (search "forest" / "sunny"
  HDRIs, e.g. the pine_forest collection) → `public/assets/hdri/forest.hdr`.
  Used for image-based lighting + sky background on the forest track, replacing the
  generated gradient PMREM.
- **More scanned rocks (CC0, optional):** `rock_09`, `rock_moss_set_01` from Poly
  Haven → `public/assets/models/` (same 1K glTF pattern as rock_07).
- **More texture sets (CC0, optional):** ambientCG `Asphalt002` (cracked/worn
  asphalt), `Ground001` (dirt), `Rock028`, `Moss001` via
  `https://ambientcg.com/get?file=<ID>_1K-JPG.zip` → `public/assets/textures/<name>/`.

## How integration works

`Game.preloadRealAssets()` loads everything above at startup behind the loading
screen. Missing files degrade gracefully to the procedural textures/geometry and
print a `console.warn` naming the missing asset and this file. Nothing to configure.
