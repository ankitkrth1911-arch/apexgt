# Upgrade checklist

Created before implementation. Status updated at the end of the run.
Rule for this run: no new cars/trees/rocks built from boxes/cones/spheres —
real downloaded assets only; missing assets are listed, everything else proceeds.

## Step 1 — One realistic scene
- [ ] One real car model (glTF) on 500 m of track, real-world scale
- [ ] HDRI lighting + PBR materials, glossy clearcoat paint, reflections
- [ ] Soft shadows + contact shadows, car sits on road
- [ ] Spinning/steering wheels, suspension movement
- [ ] Dense varied roadside: trees, grass, rocks, barriers, distant mountains
- [ ] ACES tone mapping, subtle bloom, motion blur

## Step 2 — Track and map
- [ ] Longer tracks / larger map (forest, lake, mountain, desert, city)
- [ ] No obstacles on the road
- [ ] Main road width unchanged; wide flat drivable runoff both sides
- [ ] Cars never stuck; sand/grass only slows slightly
- [ ] Automatic reset if flipped/stopped
- [ ] Ramp jump across the lake: smooth approach, stable flight, safe landing, splashes, quick respawn on miss

## Step 3 — Garage, engine builder, store
- [ ] Choose car, paint, wheels
- [ ] Engine builder: block, pistons, turbo, intake, exhaust, cooling, ECU, gearbox, tyres, nitro
- [ ] Each part changes speed/acceleration/handling/heat with before/after stats
- [ ] Store sells parts for coins, prices, locked tiers
- [ ] Earn coins: finishing races, beating AI, clean driving, drifts, jumps, tasks
- [ ] Coins, parts, builds saved; no real-money purchases

## Step 4 — Experience
- [ ] Flow: menu, garage, store, map, race, rewards
- [ ] Short first-race tutorial
- [ ] Readable HUD, loading screen, instant restart
- [ ] Engine sound changes with revs and upgrades; tyre sound

## Realism extras
- [ ] Leaf translucency, sun rays, water ripples + splashes
- [ ] Realistic smoke, fire with heat haze, motion blur
- [ ] Road bumps, ambient occlusion, distant mountains

## AI / career / performance
- [ ] AI rivals (7) with personalities, career levels, achievements
- [ ] Low and High graphics settings, 60 FPS target, LOD/instancing/compressed textures
- [ ] Loading screen; no console errors; every claim tested in browser
