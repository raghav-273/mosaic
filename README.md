# FOCUSLAB — Multimodal Attention Intelligence

A React research application for a school learning project. Calibrated webcam gaze, browser telemetry, heatmaps, independent accuracy checks, and exportable session records. The visual theme follows the supplied Autonomous stylesheet's neutral charcoal, cyan, and violet design.

## Run

Requires Node.js 18+ (Node 20+ recommended).

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Use localhost or HTTPS for camera access. `npm install` copies WebGazer and MediaPipe assets to `public/vendor`; no runtime API key, external model CDN, backend, or database is needed.

```sh
npm run check:ui  # Server-rendered UI state checks
npm test          # Numerical and session-logic tests
npm run build    # Production bundle
npm run preview  # Serve the production build locally
```

## Research workflow

1. In **Settings**, enter a study title and pseudonymous participant code.
2. Enable the camera. Center your face, keep both eyes visible, and maintain stable lighting.
3. Select **Calibrate participant → Begin calibration**. Follow nine targets without clicking. Each captures 20 distinct eye frames after a settling period. Three alignment targets compare the WebGazer baseline and the iris/head-feature estimator and correct systematic offset.
4. Follow five unseen validation targets. Accept a validated result, or explicitly continue with an approximate result and its visible error warning. Missing eye data never produces simulated samples.
5. Start the session. The reading stimulus appears with gaze feedback hidden to avoid attracting attention to the overlay. **Focus view** hides surrounding panels. **Raw Gaze** and **Heatmap** provide live monitoring when needed.
6. Pause/resume collection or end the session. Export the PNG attention map, JSON session report, CSV gaze samples, and calibration accuracy report.

Resizing the viewport or disconnecting the camera invalidates calibration. Recalibrate after changing your seating position. Calibration and session counters are separate. A map reset clears map dwell statistics, while a session reset clears the complete in-memory session. Export before resetting or reloading.

## Honest measurements

The app uses open-source WebGazer and refined MediaPipe iris landmarks. A standardized ridge model with target-wise cross-validation competes with the baseline; a 1€ filter reduces jitter. No random gaze path, pointer fallback, fabricated data, or saved participant calibration is used.

Engagement states use a documented, deterministic heuristic with temporal hysteresis. Steady reading is not penalized merely because the mouse is idle. Scores are not calibrated ML probabilities. This application does not run the original project's trained Gradient Boosting model or claim its reported 78% accuracy. Webcam gaze remains approximate; personal validation is required.

Read [GAZE_METHOD.md](GAZE_METHOD.md) for features, formulas, evaluation procedure, source repositories, licenses, thresholds, and data handling. The in-app **Methods** page provides a concise explanation for presentation.

## Project files

- `src/main.jsx` — workspace, stimulus, session capture, visualization and export controls
- `src/useGazeTracker.js` — local camera/model lifecycle and estimator integration
- `src/Calibration.jsx` — automatic training, model comparison and held-out validation
- `src/gazeModel.js` — iris geometry, robust ridge fitting, selection and 1€ filter
- `src/gaze.js` — coordinate mapping, validation, regions and dwell density
- `src/session.js` — engagement evidence and research report formats
- `src/styles.css` — responsive theme and focus/calibration views
- `scripts/copy-gaze-assets.mjs` — reproducible local vendor/model preparation

No camera images or biometric feature vectors are exported. Reports retain calibration quality and disclose sample-log truncation. Tests establish code behavior, not real participant tracking accuracy.

## Reference-driven workspace refinement

The primary UI/UX reference is `UI demo/Autonomous`: its framed visualization instrument, numbered panel captions, compact comparison controls, measurement strips, restrained editorial headings, and presentation behavior have been adapted to FOCUSLAB. The reference app and its source files are unchanged.

- **Live Analysis** is the default workspace. **Stimulus**, **Raw Gaze**, **Heatmap**, and **Compare** share the same measured data. Compare has a keyboard-accessible slider; hover inspection reports kernel density, not confidence.
- **Attention Maps** includes a region-dwell ring and the comparison workspace. **Session Insights** includes a sample-derived attention timeline; unobserved intervals remain empty.
- **Session Reports** shows the completed session, its quality limitations, and JSON/CSV/PNG exports. Its PNG is frozen at session end, so a later heatmap reset does not change the completed report's image. Reports remain in memory until session reset or reload.
- **Present** (or **P**) hides navigation and uses an immersive analysis layout while preserving telemetry and state panels. **Esc** exits. Keyboard shortcuts are ignored in editable fields and during calibration. Presentation mode does not invoke browser fullscreen or change the browser viewport.
- **Focus view** remains separate: it removes analysis distractions for the participant. Both modes preserve the same camera and tracking pipeline.

`npm run check:ui` checks the initial React tree, calibration gate, charts with and without samples, report states, and workflow progression without requesting camera access. Browser interaction and visual verification require an available browser automation session; server rendering does not substitute for those checks.
