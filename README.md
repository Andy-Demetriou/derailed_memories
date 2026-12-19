# Derailed

Browser-based narrative game migrated from DerailedTest8.html. No backend or API keys required.

## Controls

- ↑ / ↓ to walk, ← / → to turn.
- Space to interact, take an object or put it down.
- Tap Shift to turn a memory photograph over or back.
- Esc to pause or go back.

WASD, E and F remain available as alternate keys. Touch controls retain their on-screen actions.

## Local development
Install Node.js 22 (22.12 or newer), then open a terminal in this folder:

```sh
npm install
npm run check
npm test
npm run dev
```
Open the local URL printed by Vite. Keep the generated package-lock.json and commit it to GitHub.

## Production
```sh
npm run build
npm run preview
```
Test the preview URL before deployment. Import the GitHub repository into Vercel, choose Vite, use the repository root, build command `npm run build`, output directory `dist`, and Node 22. No environment variables are required.

## Structure
- index.html: interface markup
- src/styles.css: visual styles
- src/story.js: narrative, chapter and memory data
- src/relics.js: artifact geometry and depth-buffer renderer
- src/game.js: game loop, shared state, world rendering, audio, input, save and carriage UI

The core remains together intentionally to preserve initialization order and shared state. Developer memory preview is disabled by default; for local development only, copy .env.example to .env.local and set VITE_PREVIEW_MEMORIES=true. Restart Vite. Production builds never enable this mode.

Progress uses the original localStorage key, derailed.memories.v1. Saves are specific to the browser and origin; local prototype saves will not automatically transfer to a new Vercel domain. Narrative data is client-side and can be inspected by players using developer tools.

## Experimental.55 mobile motion

Devices with a coarse pointer use full animation even when the OS requests reduced motion. Other devices still follow the OS preference. Adaptive resolution remains enabled. The production build passed a simulated 390 × 844 journey with reduced motion requested, including both animated endings.

## Experimental.54 ending audio

The final digit triggers one mechanical clock tick as the 7 gives way to the 8. The platform departure keeps its own sound. All 87 automated tests passed.

## Experimental.52 boarding

At the last platform, the first coach has an open entrance and four steps down to the paving. Boarding approaches the stair foot. Choosing to stay closes the door and stows the steps before departure. All other trains retain their closed doors.

84 automated tests and two simulated journeys passed. The entrance was checked in projected geometry previews. Live WebGL playback remains unverified.

## Experimental.51 junction rendering

The moving train now covers people and woodland on the far side of its chosen track. The last coach clears the junction before the train fades. Both renderers share the same scenery order. The station keeps its separate platform layers.

81 automated tests and two simulated journeys passed, including checks for sightlines from the switch, both routes and all four woodland layouts. Live WebGL visuals still need confirmation.

## Experimental.50 audio update

Rain uses brief, filtered impacts with quiet gaps. Wind and rain recede as trains approach, and environmental audio follows the chapter transition. The shared outdoor mix applies to every chapter, including The Truth. The Memory Carriage and piano settings are unchanged.

The syntax check, production build, 78 tests and two simulated journeys passed. Listen during wet weather, especially when skipping a reflection and entering The Truth. The automated checks do not measure playback through speakers.

## Release review for experimental.49

- Memory Carriage fades now preserve the glass transparency authored in the hourglass model. Leaving the carriage for Pause clears the suspended piano tail before gameplay resumes.
- The railway renderer skips out-of-view vehicles and rebuilds its caches after WebGL context restoration.
- The project keeps the existing save key, progression, story, decision timing and unlock rules.

### Verification

Syntax checks and 75 automated tests passed. The tests include narrative checks for both endings across 16 decision patterns, save handling, the clock transition, a simulated two-run journey and all 17 memories. The loader checked geometry in all 28 GLB files. The seat's 21 embedded PNG files were checked separately with ImageMagick. FFmpeg decoded the full piano track without errors.

A production build with Three.js 0.180.0 and the available Vite 8.4.4 passed two additional simulated journey checks at 800 × 500 and 390 × 844. The smaller run also enabled reduced motion and coarse-pointer detection. Both runs used mocked Canvas and keyboard input. The project lockfile retains Vite 7.3.8. A clean install using the locked toolchain remains unverified.

### Remaining playtest checks

- In a live browser, turn towards the carriage entrance, approach the hourglass, rotate it, flip its photograph and return to the aisle. Check for flicker and transparent glass.
- Enter Memories from Pause during a decision, leave, wait and resume. Check the audio transition and make sure the train resumes from the same point.
- Watch the coaches cross both routes and leave the station. Check for scenery overlap, missing coaches and stutters when turning.
- On a phone, try touch controls, portrait and landscape, backgrounding and returning. Listen on speakers and headphones for the balance between the piano and rails.
- The main JavaScript bundle is about 902 kB minified (252 kB gzip). Check cold startup and frame pacing on lower-powered devices before release.

## Earlier release notes

## Mobile compatibility update (1.0.1)
- Touch-aware hints, labelled interaction button, horizontal swipe turns and safe-area layouts.
- Canvas sizing follows its actual viewport; mobile pixel budget and adaptive resolution reduce rendering cost.
- Backgrounding active gameplay pauses the journey; audio can recover on the next gesture.
- Existing memory storage key and narrative/artifact modules are unchanged.
- Syntax checks passed. Browser automation was blocked by the environment; verify portrait/landscape, all touch interactions, background/resume and physical iOS/Android performance before release.

## 1.0.2 — carriage and mobile polish
- Independent carriage adaptive quality, reduced mobile window tessellation and artifact raster resolution.
- Freeze carriage drawing during photo inspection; isolate navigation and restore focus on close.
- Guard overlapping camera movements, reject accidental drag-to-tap interactions, and clean up carriage DOM on exit.
- Fix global fixed canvas positioning leaking into artifact photographs; compact landscape and narrow portrait controls.
- Syntax checks passed. Production build and browser interaction tests remain unverified (Vite unavailable and browser navigation blocked in development environment).

## v1.0.3 sky hotfix
Removed hard-edged diagonal light shafts from drawMist; retained fog and particles.

## v1.0.4
Chapter departures fade into fog, followed by silence and choice-specific reflections. W continues after 11 seconds; repeat journeys may skip. Final chapter retains a longer audio tail. Existing progress format unchanged.

## v1.0.5
The Last Memory unlocks when all 16 other memories are recovered, including on loading existing saves. Route history is retained but no longer displayed or required for the final reward.

## Experimental 1.1.0-experimental.3
Merged stable 1.0.5 gameplay with experimental.2 Three.js carriage and Blender seats. Use ?renderer=canvas for comparison. Keep this deployment separate from stable. Run npm install, npm run check, npm run build, npm run dev. Browser and mobile verification pending.

## Experimental 1.1.0-experimental.4
- Refined GPU carriage: continuous curved roof, ribs, timber panels, brass luggage racks, window surrounds, aisle trim, end doors and warmer lighting.
- Reuses the original moving woodland as an opaque window texture (20 updates/sec, static in reduced motion).
- Repeated interior boxes are instanced by material; imported seat geometry is fitted to bay dimensions.
- Retains the Canvas comparison via `?renderer=canvas`, fallback seats, memory data, photographs and gameplay. A GPU render failure returns to Canvas.
- Local preview: copy `.env.example` to `.env.local`, run `npm install` and `npm run dev`. Preview is not enabled in production.
- Source syntax checks are required; visual, mobile and production-build verification remain pending because dependencies could not be fetched in the development environment.

## Experimental build 5 — Blender artefacts
Four GLB assets are loaded on demand in the GPU carriage, within one bay of the player, and cached for that carriage visit. Procedural geometry remains available until loading succeeds, or permanently in Canvas mode. Photos use the loaded model when available. Imported models are centered and fitted to a common maximum dimension, with front orientation corrected for the mirrored carriage projection. Existing saves and gameplay are unchanged. Visual alignment, photo rendering and mobile performance require browser testing.

## Experimental build 6 — Asset Pack 02
Five additional GLB models are registered in the existing on-demand loader: railway switch, notebook, station bench, matchbox and unsent letter. Nine of seventeen memories now have imported assets. Original geometry remains the fallback. The railway switch is retained as supplied (67,366 triangles, 4.96 MB); optimisation and visual verification remain pending.

## Experimental build 7 — complete GLB collection
All 17 memory IDs are registered with the existing on-demand GLB loader. The final eight models are included as supplied. Existing procedural fallbacks, save format and gameplay are unchanged. GLB headers, JSON chunks and triangle accessor counts checked; live rendering, model orientation and production build still require testing.

## Experimental build 8 — carriage refinement
- Per-axis artefact size limits, front-on photographs for printed objects, bounds-based photo framing and an elevated view for the railway switch and other volumetric objects.
- A photograph initially shown using procedural geometry updates when its GLB finishes loading, provided the inspection remains open.
- Additional soft aisle fill lighting; distant artefacts outside three bays are hidden to reduce draw work. Imported materials are double-sided to accommodate the reflected aisle projection.
- WebGL resources released when leaving the carriage; Canvas fallback retained. No story or save changes.
- Source syntax and archive integrity checked; production build and visual/performance tests remain pending.

## Experimental build 9 — inscription cleanup
Direct GLB edits: removed unnecessary time inscriptions from switch, notebook, tokens and letter; removed matchbox number and adjusted heading; corrected overlapping ticket lettering planes. Ticket departure times retained for narrative relevance. Original assets preserved separately. Browser visual verification pending.

## 1.1.0-experimental.10 — cabin materials
Shared deterministic 256px timber, fabric and painted finish maps; more restrained metallic trim, window rebates and aisle borders; two nearby warm fixture lights with blended intensity, cooler ambient fill, reduced seat gloss. Existing seat textures and all 17 corrected artefacts retained. Texture resources disposed on exit. Source syntax and archive integrity checked; visual appearance and production build unverified.

## Experimental build 11
Four modular GLB furnishings: nine ceiling lamps, eighteen luggage racks, eighteen window frames and two end doors. Original-size placements use exported mounting origins; instanced meshes replace fallback furniture only after loading. End walls remain opaque. Canvas mode unchanged. Browser visual verification pending.

## Experimental build 12 — optimisation
Repacked untextured GLBs with exact vertex deduplication and unused vertex/UV removal, preserving indexed triangle positions and normals. Textured assets left unchanged. Skip transforms for hidden artefacts, reuse hit bounds and fix seat fallback detection. See optimization-report.json (filename, original bytes, final bytes, original vertices, repacked vertices; zero means not repacked). No visual or runtime benchmark performed.

## Experimental build 14 — atmosphere refinement
Three opaque-trunk woodland layers, continuous window panorama, shared soft glass map, restrained lighting variation with reduced-motion support, unified outdoor palette, lighter grain and simplified title typography. No new GLB assets or gameplay changes. Syntax and asset integrity checks only; visual and runtime verification pending.

## Experimental build 15 — carriage stability
Preload the first four bays and request detailed artefacts throughout the existing three-bay visibility radius. Hide pending procedural meshes until the imported model is ready; only show procedural geometry if loading fails. Keep the existing distance fog and culling. Separate the end door from the opaque end wall by 30 mm at the closest surface, and tighten the camera near plane to improve depth precision. No changes to GLB files, gameplay or saves. Browser confirmation pending.


## Experimental 16 — The Railway

Hybrid foreground rendering uses the four Asset Pack 05 GLBs. Straight approach tracks use instancing; the turnout uses separate moving blades and tie rod. The existing illustrated branch beyond the turnout, people, locomotive, atmosphere and interaction logic remain in place. Use `?renderer=canvas` to compare against the original renderer. Browser visual testing is still required.


### Experimental 17 — continuous railway
Both routes now use the same GLB rail and sleeper materials; the curved branch is generated from the exported module using the existing route equation. Canvas track geometry remains the fallback. Shared throat sleepers avoid overlap. Browser visual verification is pending.

## Experimental 18 — the diesel locomotive
- Original weathered olive diesel model matched to the former 11 m illustrated locomotive. Twin warm headlamps, recessed windows, engine vents, grab handles, buffers and four rotating axles. Opaque materials avoid transparency sorting problems.
- The generated body and two independently steered bogies follow the existing track path; wheel rotation uses distance travelled and the body pose drives the headlight bloom positions. The existing train timing, departure fade, sound, decisions, memory carriage and saves remain unchanged.
- The locomotive is loaded once by the existing railway renderer. A cropped transparent render avoids processing the entire screen when the train is distant. The still-train image is cached. The original Canvas train remains available with `?renderer=canvas` or if the model/renderer fails.
- `public/assets/railway_locomotive.glb` is generated in Blender 4.3.2 (19,504 triangles, roughly 981 KiB). The included `tools/railway_locomotive.py` is the editable source. In a **new empty Blender project**, open the script in the Scripting workspace, then Run Script. It clears the scene and exports the GLB beside the saved .blend file, or to Desktop if unsaved. Alternatively, from the project directory on a system with Blender in PATH: `DERAILED_EXPORT_DIR="$PWD/public/assets" blender -b --python tools/railway_locomotive.py`.
- Validation: Blender export and imported model preview, JS syntax checks and three automated tests (`npm test`) passed. A compile smoke test passed using locally available Vite 8.4.4 / Three.js 0.187.0; this archive retains the existing pinned Vite 7 / Three.js 0.180 dependency versions. Exact locked-dependency production build, in-game visual alignment, occlusion and mobile FPS remain to be checked.
- Suggested local checks: approach head-on, turn left/right as the locomotive passes, divert at the junction, compare the static station view and Canvas mode; check for wheel/rail contact, headlight alignment, fade continuity and frame pacing.

## Experimental 19 — woodland and terrain
- Added a dedicated deterministic landscape module: twelve illustrated broadleaf, winter, birch and conifer tree variants, nine undergrowth/rock sprites, irregular grove spacing, varied heights and mirrored silhouettes.
- Continuous terrain elevation starts outside the engineered railway corridor. Tree roots and trackside vegetation use the landscape height function. Terrain tones, soil patches, small stones and verge grain are world-anchored and cached.
- The existing Memory Carriage panorama uses the new tree sprites while retaining opaque trunks, three parallax layers, concealed bases, and reduced-motion behavior. All artifacts and architecture are unchanged.
- No additional GLB downloads: scenery remains lightweight painted Canvas sprites, not individual 3D meshes. The locomotive, rails, actual player movement, timer, story and save schema remain the same.
- Optimisation: terrain is rasterized only when camera pose, resolution or chapter changes. The sorted visible scenery set is cached between movements and undergrowth is culled within 38 metres. Existing adaptive mobile resolution is unchanged.
- Six automated tests pass (including terrain/rail clearance, deterministic scenery, and locomotive regressions); JS syntax checks and independent Node Canvas previews of the scenery passed. Vite 8.4.4 / Three.js 0.187.0 compilation smoke test passed using locally available dependencies; exact locked versions remain unchanged. Chromium failed to start in the development environment, so complete browser, mobile FPS and Memory Carriage visual verification remain pending.

## Experimental 20 — interactive railway props
- The existing detailed station bench is now used in the outdoor scene, grounded beside the path. The bench, four curved paper meshes and corresponding readable inspection panels use the original story and pickup/put-down state; the paper is hidden on the seat while held.
- A new original full-size switch stand GLB contains a fixed timber/iron base and separate pivoted handle, based on the existing switch lever position. The single shared throw controls the handle rotation, target position and turnout blade/rod displacement. The lever still requires the existing E interaction and decision rules.
- The notice board now shows chapter-specific clue text in its own perspective-correct plane. Hidden rewards use their actual pocket watch, carving, letter and matchbox GLB models on the existing pedestal; a collected object stays removed, using existing memory storage.
- Four procedural paper textures (ticket, illustrated photograph, reports) and CSS material refinements preserve legibility and reduced-motion options. Canvas fallback remains independent of asset loading (illustrated stand, bench and paper; small collectible placeholders).
- Optimisation: one new switch GLB, 2,672 triangles / approximately 162 KiB; existing models reused, secret assets requested on first visibility, document textures generated once per chapter, per-view cached prop images replaced when the state changes. Optional prop errors do not disable the rest of the railway renderer.
- Editable source for the switch: `tools/railway_switch_stand.py`. It clears the scene; run only in a fresh Blender project. From the project root with Blender available: `DERAILED_EXPORT_DIR="$PWD/public/assets" blender -b --python tools/railway_switch_stand.py`.
- Blender export / model preview, JS syntax checks, nine automated tests, and Node Canvas / Three.js document mesh and texture generation passed. Vite 8.4.4 / Three.js 0.187.0 compilation smoke test passed; package lock is unchanged except for the project version. In-game depth, visual placement, interaction and mobile performance require browser/device testing. No full sound pass was undertaken.

## Experimental 21 — soft locomotive headlights
- Replaced the old three overlapping hard-edged ground polygons with a perspective-projected twin-lamp light mask. Light fades smoothly at the sides, at its source and along its length, with a warm widening pool and no rectangular endpoint.
- Mask rotates with the locomotive heading on the main and diverted routes. Ground lighting fades with the departing train, and the existing direct headlight glare is unchanged.
- Lightweight Canvas mask (at most 320 × 180 samples) with bilinear upscale and caching on unchanged frames; no new assets or renderer dependencies. Works with the 3D locomotive and Canvas fallback. The ground projection is a flat-plane approximation, not physically ray-traced lighting.
- Eleven automated tests, syntax checks, independent Canvas previews from multiple camera directions, and a compilation smoke test (using the locally available newer dependencies) passed. Full in-game rendering and mobile FPS still need device verification. Other gameplay/assets and save format unchanged.

## Experimental 22 — look around after pulling the switch
- The pending and committed decision states now permit the original 90-degree left/right turns using A/D, arrow keys, touch buttons or swipe gestures. Camera easing and the current player position remain unchanged.
- The selected route is still irrevocable; interaction, walking and skip actions remain blocked while the choice is committed. Existing aftermath advancement rules and countdown timing are unchanged.
- Shared phase/action rules in `src/journeyControls.js` and three regression tests cover these states, keyboard and touch eligibility, and unchanged movement restrictions.
- All 14 automated tests, syntax checks, and a compile smoke test with locally available newer dependencies passed. In-game keyboard/touch behavior should still be confirmed on the target devices.

## Experimental 23 — railway architecture
- Nine original, chapter-specific exterior structures: a brick crossing cottage, hipped-roof gatehouse and timber shed; a glazed elevated signal box with external staircase, flat-roof relay station and corrugated equipment hut; a long station with platform canopies, waiting shelter and goods shed. The first woodland chapter remains isolated.
- Buildings use the original illustrated perspective renderer rather than additional GLB downloads. Opaque polygon surfaces have attached masonry, cladding, mullions, doors, trim, roof seams and occasional muted warm windows. Geometry is created once; cropped per-building images are cached by camera pose/resolution and reused during moving-train sequences.
- Building lots clear both rail routes and the walking path; woodland generation excludes their footprints, and foundation bases follow terrain. No changes to decisions, interactions, collectibles, controls, or saves. The buildings are scenery, not enterable locations.
- Seventeen automated tests passed, including chapter uniqueness, footprints, rail and tree clearance, opaque geometry, and visibility from four directions. Independent Canvas model previews and compilation smoke test using locally available newer Vite/Three dependencies passed. Full in-game visual alignment and mobile frame pacing still require device testing.

## Experimental 24 — consolidated winter and railway architecture
- Merged the nine architectural designs and tree/terrain clearance rules from Experimental 23 into the supplied winter-theme build. The first woodland chapter stays isolated, and all buildings remain lightweight, non-enterable scenery.
- Preserved the supplied winter settings, frosted woodland, snowfall, winter terrain and corrected notice artwork. The building cache includes theme state and uses the selected sky/fog colour, so changing Winter theme updates the scene without changing the building geometry.
- Existing Memory Carriage, story, controls, save data and 28 GLB models are unchanged. No new Blender exports or dependencies. The archive excludes installed dependencies, generated output and macOS metadata; use npm ci to install the pinned dependencies.
- Validation: all 18 automated tests and syntax checks passed, including theme-aware architecture cache identity and fog tint. A compilation smoke test passed with Vite 8.4.4 and the supplied Three.js 0.180.0. The lockfile still pins the supplied Vite 7.3.8; full browser, locked-toolchain and mobile visual testing remain outstanding.

## Experimental 25 — The Last Platform
- The waiting train remains at the same coordinates while the final question is open. The new choice panel sits alongside the view on desktop and below it on portrait screens. No countdown at the platform.
- Boarding uses a short approach along the path and a cinematic fade; staying shows the original locomotive accelerating along the straight track and gradually disappearing in the far mist. The terminus turnout resets to the main line. Boarding is represented by a fade, not a newly modeled boarding door or interior.
- Contextual closing passages acknowledge the surviving passengers, loved ones or strangers, the inquiry and the lost/retained belongings without assigning a moral score. The final clock changes symbolically from 23:17 to 23:18. Both routes preserve Begin again and Memories.
- Choice commits once, saves the existing route/rewards, provides a Continue shortcut, and respects reduced motion. Low existing railway ambience accompanies the waiting/departing train. No storage schema changes, new assets, or changes to the four dilemmas.
- All 24 automated tests and syntax checks passed, including the train's persistence, continuous departure, choice locking, reduced motion/skip and text across all 16 routes. Compilation smoke test uses Vite 8.4.4 with the supplied Three.js 0.180.0; the pinned Vite 7.3.8 dependency is unchanged. In-game appearance, audio and mobile performance require device confirmation.

## Experimental 26 — atmosphere and reliability review

The creative goal is a quiet, melancholic railway journey, not a horror spectacle. Preserve space for silence; avoid dramatic music, reward fanfare, heavy grain or additional interface clutter.

- **Journey:** kept the existing four chapters, time pressure, constrained movement, building designs, and both final-platform decisions. The first aftermath uses a clearer, non-judgmental line. Fog and secondary interaction highlights have been moderated.
- **Sound:** dedicated carriage soundscape with a muffled rumble and gentle wheel joints. Outdoor rail sounds follow actual distance travelled; the winter setting removes rain hiss. Paper inspection lowers the background. The locomotive horn uses a lower filtered tone; footsteps and the switch use short filtered noise rather than pitched beeps. Shared sound control in the carriage and game; audio suspends when the page is hidden.
- **Carriage:** winter uses the same seasonal tree sprites as the journey. Layered trees keep opaque trunks and their bases below the windows. Window texture updates at 20 Hz against a smoothly advancing local clock; reduced-motion mode freezes it. Artifact hover and lamp modulation are restrained. Covered menus are inert while the carriage is open.
- **Performance:** cache the stationary track base by camera pose, viewport, theme and renderer; moving switch parts remain live. No new GLBs or runtime dependencies. Split scene-mix rules, window motion and progress validation into small tested modules.
- **Progress:** retain the existing localStorage key and v1 schema, including valid dates and journey numbers. Reject malformed/unknown entries, duplicates and invalid route identifiers. Local-only memory preview remains disabled in production.

### Validation and remaining work
32 automated tests passed; all module syntax checks passed. Production compilation succeeded using the available Vite 8.4.4 and Three.js 0.180.0; package lock remains on the existing supported Vite 7 line. The build emits a large-chunk advisory (Three.js plus the game). Future improvements should split startup and carriage/railway renderers without creating initial asset pop-in, and gradually extract input, journey state, audio graph and Canvas rendering from the large game controller.

Physical listening, full browser playthrough, GPU/Canvas parity and mobile frame-rate checks remain manual release tasks. In particular: check all ending outcomes, reset/return, old saves, winter and non-winter carriage windows, flip/drag controls, mute and tab-away behavior, and the horn/rail audio at realistic speaker/headphone volume.

## Experimental 27 — The blue cup

The photograph, signal office and final platform now share details from the same journey. The cups and flask are scenery. The return ticket uses the ticket model on both rendering paths. Consequence captions remain available until departure and notification banners wait through the final decision. The 23:18 reveal respects reduced motion. Selected windows show light under their blinds, and distant rail resonance fades during reading and the aftermath.

Run npm test for 36 automated checks, including all 16 routes and both endings. The production smoke build used Vite 8.4.4. Browser placement, mobile performance and the audio mix need a real-device check.

## Experimental 28 — Winter unlock

The first journey uses the normal landscape. Either final decision unlocks the winter setting and prepares winter for the first replay. The ending and Memory Carriage retain the original season until the replay starts. Begin again launches the next journey directly. Returning players can change the season from the title screen. Later journeys retain that choice. Reset all progress also locks winter again. Saves from previous builds with completed journeys retain any explicitly saved theme.

## Experimental 30 — Chapter benches

Only The Stranger has mugs. The Truth has a sharpened pencil beside the witness statement. The Sacrifice retains the flask. Both ticket benches stand alone. These details are scenery in both renderers.

## Experimental 32 — Memory Carriage review

- Two warm lights crossfade between the fixed lamps. Soft opal highlights, a woven runner with thin brass-coloured edges and pools of light draw the eye along the aisle.
- Memories fade by actual camera distance. Turning brings the object closer to eye level, with extra clearance for controls on short screens. The photograph has a softer edge and a warmer paper surround.
- Stationary views limit redraws. Active turns, walking and rotation keep their normal cadence. The Canvas fallback uses small reusable strips of woodland and clears intermediate drawing state between frames.
- Unavailable movements are disabled. Losing focus cancels a drag. Playback uses one visibility handler. Damaged lists in saved progress are recovered independently.
- Run npm test after installing dependencies. The review included a headless Canvas traversal of all 17 memories, Three.js model loading and projected interaction checks for three screen sizes. These checks do not exercise GPU shaders, browser compositing or real mobile performance.

## Experimental 33 — Last Service

The title plays an original, softly struck piano miniature. If autoplay is blocked, use Play piano in the lower left. The shared sound setting controls both the music and ambience. The piano fades out at Begin and on entering Memories. It returns over eight seconds only after either ending is complete. The first run, replay, final decision and train departure all remain free of music.

The MP3 is included. The optional tools/last_service.py script regenerates the piece with Python, NumPy, SciPy and FFmpeg. No extra packages are needed to play it.

## Experimental 34 — Piano volume

The title speaker sits in the lower right. Hover or focus it to reveal the vertical piano slider. On touchscreens, tap to open it. Click the speaker to mute or restore the piano. The default is 65% of the earlier level, and the closing scene keeps its quieter eight-second fade. Piano volume is saved locally and does not scale environmental audio. The speakers during play and in the carriage control the shared sound setting.

## Experimental 35 — Simplified menus

Each junction gives you twelve seconds with no visible countdown. Pull the switch or let the train continue. After completing one journey, choose Memories on the title screen or Memory Carriage from Pause. Return takes you back to Pause without advancing the timer. The game respects the device motion preference automatically. After completing a journey, Winter appears beside the speaker on the title screen. Reset progress appears only for returning players with saved progress and requires confirmation.

## Experimental 43 — Music transitions

The piano fades over 3.2 seconds when leaving the title or ending. The opening wind and distant rails rise beneath it. Returning during the fade brings the same musical phrase back up. The ending still fades in over eight seconds.
