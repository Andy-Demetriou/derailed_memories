# Derailed

Browser-based narrative game migrated from DerailedTest8.html. No backend or API keys required.

## Local development
Install Node.js 22 (22.12 or newer), then open a terminal in this folder:

```sh
npm install
npm run check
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

## Release checks
Syntax checks passed. Dependency installation and browser navigation were unavailable in the migration environment; production build and gameplay testing remain required. Test all four chapters, timed/untimed choices, all 16 routes, collectible disappearance, memory recovery and persistence, clock faces, artifact drag and flip, pause/resume, reset confirmation, audio and mobile controls. Check Safari, Chrome and Firefox.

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
