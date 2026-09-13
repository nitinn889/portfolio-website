# Nitin Nandakumar — Orbital Robotics Portfolio

A continuous scroll-driven WebGL portfolio, updated from the existing site. Six destinations: deep space, Earth, debris field, Moon, relay orbit, and Mars. The portfolio content is preserved in scene panels, accessible project detail dialogs, and the profile/toolkit sections.

## Implementation

- Locally bundled Three.js runtime; no runtime CDN dependencies for 3D.
- Sticky viewport with six scroll stages; a camera follows interpolated waypoints through a textured 3D environment.
- Higgsfield 3D Jutsu satellite GLB follows the camera throughout the journey. Planet geometry, instanced rocks, stars, atmospheric rim shading, and relay orbit are rendered in real time.
- Motion pause, reduced-motion preferences, chapter navigation, skip-to-profile link, keyboard accessible project dialogs, and responsive layouts.
- Existing generated orbital image provides a WebGL failure fallback. A simple satellite fallback appears while the GLB loads, or if its fetch fails.

## Assets

Satellite: created in Higgsfield 3D Jutsu, project ba02224b-f8f3-4726-8d0e-b48b4d574e0c, committed revision 1; 645,320-byte GLB. The existing asset was retrieved after resumption, not regenerated.
Planet maps: Solar System Scope (https://www.solarsystemscope.com/textures/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Earth daymap/clouds, Moon, and Mars at 2K. Images are scaled and mapped onto sphere geometry; attribution is visible in the footer. The route is a conceptual portfolio presentation, not a physically scaled solar-system simulation.
Higgsfield image-generation requests were rejected before submission (Basic plan required); none of those image jobs ran. No failed image requests were retried.
Three.js license is included in dist/assets/vendor/THREE-LICENSE.txt.

## Editing

`dist/index.html`: all visible content. `dist/app.js`: existing project descriptions, dialogs, menu and email-copy behavior. `dist/journey.mjs`: WebGL scene and scroll orchestration. `dist/journey.css`: scene presentation, layered over the existing `dist/style.css`.
`dist/assets/satellite.glb`: satellite model. `dist/assets/planets/`: planet maps. `dist/assets/nitin_resume.pdf`: existing resume.

The deployable output is the tracked `dist/` directory. There is no build step. npm dependency/lockfile record the version from which bundled Three.js modules were copied. Preserve the existing Sites project ID and publication audience.
