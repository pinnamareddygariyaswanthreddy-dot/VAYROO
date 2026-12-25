# VAYRO Redline Edition — 3D Asset Upgrade

## Design lock
- Signature finish: crimson red with dark carbon accents
- Wheels: nine-vane turbine-inspired alloy face inserts
- Interior palette: dark racing cockpit with crimson accent materials

## Actual GLB changes
- Added four independent turbine-style wheel-face meshes to each vehicle GLB (eight total).
- Added a dedicated metallic titanium material for the turbine inserts.
- Updated default body paint/material values toward VAYRO crimson while retaining the existing runtime paint customizer.
- Shifted selected cockpit/carbon materials toward a dark racing palette with restrained crimson accents.
- Kept original vehicle geometry, node hierarchy, animations (if any), and existing named nodes intact; the new turbine inserts are additional scene-root meshes.

## Important scope note
This is a first-pass asset treatment, not a full body-shell sculpt. The original body silhouettes remain the supplied GLB meshes. A true exterior redesign (new nose, fenders, aero channels, diffuser and bespoke cabin geometry) needs a Blender sculpt/modeling pass and visual review from front/side/rear reference renders.

## Integration
The existing app loads `/models/vayro-hyperion.glb` and `/models/corsa-458.glb`, so the upgraded files replace those assets without changing the React/Three.js loader paths.

## Verification
GLB containers and JSON/BIN chunks were rebuilt and parsed successfully. Visual browser review and production build still need to be run in the project environment. `npm run check` was attempted but could not start because the available node_modules are incomplete (missing `@types/node` and `vite/client` type definitions).
