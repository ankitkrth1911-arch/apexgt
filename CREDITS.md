# Credits

All third-party assets used in this project are listed here with their licenses.
Everything not listed below is original work created for this project (procedural code,
procedural textures/geometry generated at runtime, and synthesized audio).

## Downloaded real assets (shipped in `public/assets/`)

### Poly Haven — CC0 1.0 (public domain, https://creativecommons.org/publicdomain/zero/1.0/)
Scanned rock/plant models (1K texture sets) and 1K HDRI skies, downloaded from https://polyhaven.com

- **Rock 07** (`public/assets/models/rock_07/`) — by Jenelle van Heerden. CC0.
- **Stone 01** (`public/assets/models/stone_01/`) — by Dario Barresi and Rico Cilliers. CC0.
- **Anthurium Botany 01** (`public/assets/models/bush/`) — Poly Haven CC0 foliage model.
- **Fern 02** (`public/assets/models/fern/`) — Poly Haven CC0 foliage model.
- **Birchwood HDRI** (`public/assets/hdri/forest.hdr`) — CC0.
- **Kloofendal 48d Partly Cloudy (Pure Sky)** (`public/assets/hdri/cloudy.hdr`) — CC0.
- **Kloppenheim 06 (Pure Sky)** (`public/assets/hdri/sunset.hdr`) — CC0.
- **Dikhololo Night** (`public/assets/hdri/night.hdr`) — CC0.

### ambientCG — Public Domain / CC0 (https://ambientcg.com)
1K-JPG PBR texture sets (Color / NormalGL / Roughness maps):

- **Asphalt 001** (`public/assets/textures/asphalt/`) — CC0.
- **Grass 001** (`public/assets/textures/forest-ground/`) — CC0.
- **Bark 002** (`public/assets/textures/bark/`) — CC0.
- **Gravel 001** (`public/assets/textures/gravel/`) — CC0.
- **Concrete 034** (`public/assets/textures/concrete/`) — CC0.
- **Ground 037** (`public/assets/textures/forest-dirt/`) — CC0.
- **Rock 028** (`public/assets/textures/cliff/`) — CC0.
- **Facade 001** (`public/assets/textures/facade/`) — CC0.

## Planned but not yet shipped

- **Khronos CarConcept glTF** — CC-BY-4.0, © Darmstadt Graphics Group GmbH, model by
  Eric Chadwick (2024). NOT included in the current build: the binary GLB is 117 MB and
  would need texture compression/downscaling first. If it is adopted, this credit must
  ship with the game (see `docs/ASSETS_TO_DOWNLOAD.md`). Note the model also contains
  Khronos/3D Commerce logos under a separate trademark license — those would need
  removing before commercial use.

## Engine

- Three.js (MIT License), Vite, TypeScript.

## User-provided models from `glb.zip` (local review — check individual Sketchfab licenses before public/commercial use)

### Cars (`public/assets/models/cars/`, compressed with Draco + 512px WebP; originals backed up outside repo)
- **2025 BMW M4 Competition** (`bmw_m4_comp.glb`) — by Ddiaz Design (https://sketchfab.com/ddiaz-design)
- **2025 BMW M4 GT3 EVO G82** (`bmw_m4_gt3.glb`) — by Ddiaz Design (https://sketchfab.com/ddiaz-design)
- **1999 BMW M3 E36 Coupe** (`bmw_m3_e36.glb`) — by Ddiaz Design (https://sketchfab.com/ddiaz-design)
- **2021 BMW i4 M50 xDrive G26** (`bmw_i4_m50.glb`) — by Ddiaz Design (https://sketchfab.com/ddiaz-design)
- **2015 BMW 3.0 CSL Hommage R Concept** (`bmw_csl_hommage.glb`, compressed backup in folder) — by Ddiaz Design (https://sketchfab.com/ddiaz-design)

### Tracks (`public/assets/models/tracks/`, compressed with Draco + 512px WebP; originals backed up outside repo)
- **Asphalt 5 — New York** (`new_york.glb`) — uploaded by amogusstrikesback2 (https://sketchfab.com/amogusstrikesback2)
- **Asphalt 3D — Madrid** (`madrid.glb`) — uploaded by amogusstrikesback2 (https://sketchfab.com/amogusstrikesback2)
- **Asphalt 3D — Los Angeles** (`los_angeles.glb`) — uploaded by amogusstrikesback2 (https://sketchfab.com/amogusstrikesback2)

### Excluded from shipping (originals kept in local backup)
- `abandoned_horror_city___night_street_for_game.glb` (175.72 MB, 761k tris — horror diorama, not a racing track)
- `asphalt_xtreme_-_alps.glb` (58.33 MB, 401k tris — pending decimation/collision pass)
- `2017_ac_schnitzer_bmw_i8_acs8.glb`, `2025_toyota_gr_supra_adro_widebody_kit.glb`, `2025_veilside_tomos_toyota_gr_supra_vfs90r.glb`, `94_toyota_supra.glb` (200k–400k tris each; pending simplification pass for integrated Radeon GPU)
