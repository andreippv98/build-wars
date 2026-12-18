# Model recipes

How each model in use was made from its source file, so it can be rebuilt. Source files and their
outputs are not committed (`models-src/` and `public/models/` are git-ignored). Tools:
`pnpm models:extract`, `pnpm models:align`, `pnpm models:import` (see `docs/model-standard.md`).

## Showcase case (`showcase-case`)

- Source: "Custom Gaming PC" by Yolala1232 on Sketchfab, CC-BY-4.0,
  https://sketchfab.com/3d-models/custom-gaming-pc-1a24273417534f69afa0f7c62b643ffc. A model of a
  whole PC (377 objects, about 1 million triangles, 74 MB); only the case shell is used.
- Kept: case body, base and feet, PSU shroud, front glass and frame, rear vent, expansion slot
  covers, the three front fans and the rear fan. Left out: every component, the liquid cooler
  and its top fans, the side glass (dark tint, would hide the parts), a brand logo, the drive
  cages. The perforated top panel (720k triangles) is replaced by a plain box.
- Source frame: X out of the motherboard toward the open side is -X, Y up, the front is +Z, 1 unit
  is 100 mm.

```bash
pnpm models:extract models-src/custom-gaming-pc/custom-gaming-pc.glb \
  models-src/custom-gaming-pc/case.extracted.glb \
  --parent GLTF_SceneRootNode --keep-file models-src/custom-gaming-pc/case-keep.txt \
  --box "top_panel@7.5646,2.0077,-1.1297@9.2396,2.0197,1.8777@0.05,0.05,0.055"

pnpm models:align models-src/custom-gaming-pc/case.extracted.glb \
  models-src/custom-gaming-pc/showcase-case.aligned.glb \
  --rotate 0,90,0 --length-mm 474.44 --anchor min,min+18.75,min+25.6 \
  --add-node mount_motherboard@6.35,409.49,3.19 --add-node mount_psu@4.14,13.59,13.35

pnpm models:import models-src/custom-gaming-pc/showcase-case.aligned.glb \
  --category case --id showcase-case --part-ids showcase-case --license "CC-BY-4.0" \
  --author "Yolala1232 (Sketchfab)" \
  --source "https://sketchfab.com/3d-models/custom-gaming-pc-1a24273417534f69afa0f7c62b643ffc"
```

The keep list (`case-keep.txt`) is the object names listed under "Kept" above, one per line:
`Cube.007_20`, `Cube.003_16`, `Cube.002_15`, `Cube.004_17`, `Cube.005_18`, `Cube.050_192`,
`Plane.002_242`, `Cube.056_243`, `Cube.057_240`, `Cube.058_244`, `Cube.059_245`, `Cube.060_246`,
the front fans `Cube.049_193` to `Cylinder.074_225` and the rear fan `Cube.053_226` to
`Cylinder.084_236` (every object numbered 193 to 236 except 237).

The mount positions come from the source: `mount_motherboard` is the top rear corner of the
model's motherboard on its component side (object `Cube.044_191`), `mount_psu` the rear bottom
corner of its PSU on the tray side (`Cube.040_128`, `Cube.041_129`), both converted with
mm = (source - anchor) x 100 in the standard's axes.

Result: 474 x 488 x 224 mm, 16,879 triangles, 643 KB after Meshopt. Registered in
`data/models/manifest.local.json` (local only, used under `pnpm dev`). Publishing it needs
`verified: true` in `data/models/manifest.json`, the file uploaded to object storage, and a
visible CC-BY credit on the site.
