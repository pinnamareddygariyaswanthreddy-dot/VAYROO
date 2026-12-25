# VAYRO asset credits and licences

## 3D models

### Hyperion GT (`public/models/vayro-hyperion.glb`)

- Source: **Car Concept**, Khronos `glTF-Sample-Assets` collection (`Models/CarConcept/glTF-Binary/CarConcept.glb`).
- Original car model: Unity Fan, public domain (CC0 4.0), Sketchfab `free-concept-car-004-public-domain`.
- Refinement, geometry cleanup, PBR materials and textures: **Eric Chadwick**, Darmstadt Graphics Group GmbH, 2024.
- Optimized asset licence: **CC BY 4.0 International** (https://creativecommons.org/licenses/by/4.0/legalcode). Asset copyright string: `© 2015, Khronos Group, Khronos logo. © 2017, Khronos Group, 3D Commerce logo. Asset is CC BY 4.0 International, created by Eric Chadwick of Darmstadt Graphics Group GmbH, 2024`.
- Modifications made in VAYRO: custom VAYRO paint colours/metalness/roughness/iridescence, custom rim and caliper materials, steering-wheel emblem hidden, license plate material replaced with a VAYRO V-chevron canvas texture, normalized scale and ground alignment. Khronos logos on the original badge/steering emblem are not used as VAYRO branding.

### Corsa 458 (`public/models/corsa-458.glb`)

- Source: `ferrari.glb` from the official Three.js repository (`examples/models/gltf/ferrari.glb`), used by Three.js example `webgl_materials_car.html`.
- Original model credit stated by Three.js: **Ferrari 458 Italia model by vicent091036** (Sketchfab `https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6`), distributed with Three.js (MIT-licensed project repository). Distributed here for demonstration use with attribution to the original creator and Three.js.
- Modifications made in VAYRO: custom MeshPhysicalMaterial body paint and custom glass/rim/trim materials, brake caliper finishes, hidden yellow factory trim accents, normalized front axis, ground alignment and custom studio environment.

## Concept Collection images (`public/images/*.jpg` non-render images)

- `elva-aero.jpg`, `vector-001.jpg`, `rosso-veloce.jpg`, `solaris.jpg`: four JPEG photographs uploaded by the project owner with the original prompt. Used with clear on-screen “Design study / Photographic design study” labels.

## Studio renders (`hyperion-poster.jpg`, `corsa-poster.jpg`, `*-card.jpg`, `hyperion-doors.jpg`)

- Rendered locally from the above 3D models by the VAYRO Three.js stage built in this project.

## Draco decoder (`public/draco/`)

- Draco 3D Data Compression decoder files from `three/examples/jsm/libs/draco/gltf/`, distributed under Google Draco's **Apache License 2.0**.

## Fonts and icons

- **Syne** and **Manrope** typefaces via `@fontsource` packages — **SIL Open Font License 1.1** (licences included in `node_modules/@fontsource/*/LICENSE`).
- **Lucide** icons (`lucide-react`) — **ISC licence**.
- Three.js itself — **MIT licence**.
