# MOSAIC

### Multimodal Observation and Synthesis of Attention from Interaction Cues

![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Local-First · No Backend](https://img.shields.io/badge/Runtime-Local--First%20%2F%20No%20Backend-0EA5E9?style=flat-square)
![License TBD](https://img.shields.io/badge/License-TBD-lightgrey?style=flat-square)
<!-- TODO: Update license badge once LICENSE is added -->

MOSAIC is a browser-based multimodal attention analysis tool that combines webcam eye-gaze tracking with browser interaction signals (mouse activity, scrolling, and tab visibility) to estimate user attention and cognitive engagement. Everything runs locally in the client: WebGazer and MediaPipe Face Mesh assets are vendored at install time, with zero backend servers, cloud APIs, or external model CDNs. Every session requires per-participant calibration and held-out target validation before recording can begin.

<!-- TODO: Add hero screenshot or demo GIF of the Live Analysis heatmap / compare workspace -->

## Why MOSAIC

- **Local-first privacy:** Camera frames, eye patches, and biometric landmark vectors never leave browser memory. `npm install` copies and patches WebGazer (`3.5.3`) and MediaPipe assets into `public/vendor`, eliminating runtime API keys, external CDNs, and backend storage.
- **Calibrated dual-model gaze pipeline:** Pairs WebGazer's eye-patch baseline with a 13-feature normalized iris/head ridge-regression model tuned via leave-one-target-out cross-validation (penalties `1`, `10`, `100`), then smooths coordinates with a speed-adaptive 1€ filter (`minCutoff = 1.2 Hz`, `dCutoff = 1 Hz`, `beta = 0.006`).
- **Honest measurement with no synthetic fallbacks:** Frames with missing landmarks, eye widths under `12 px`, blink-proxy aperture ratios below `0.10`, stale timestamps (`> 350 ms`), or hidden tabs are rejected—never backfilled with fabricated gaze paths, mouse-pointer fallbacks, or off-stimulus edge clamping.
- **Reading-aware engagement heuristics:** Classifies `attentive`, `distracted`, and `disengaged` states using smoothed gaze stability and a 2-second temporal hysteresis window. Idle mouse input during steady reading is not penalized as disengagement.
- **Frozen, exportable artifacts:** Stores up to 100,000 accepted samples in memory and exports a session-end frozen PNG attention map, complete JSON session report, CSV gaze sample log, and calibration accuracy record.

## Pipeline Overview

```mermaid
flowchart LR
    A["Webcam"] --> B["WebGazer + MediaPipe Iris Landmarks"]
    B --> C["9-Point Calibration & 3-Point Alignment (Ridge Model w/ CV vs. Baseline)"]
    C --> D["5-Target Held-Out Validation"]
    D --> E["1€ Filter"]
    E --> F["Dwell Heatmaps & Hysteresis Engagement State"]
    F --> G["PNG / JSON / CSV Exports"]
```

## Quick Start

### Prerequisites

- **Node.js 18+** (`Node.js 20+` recommended)
- **Secure origin:** Browser webcam access requires `localhost` (`localhost`, `127.0.0.1`, `[::1]`) or `HTTPS`

### Setup

```sh
# Install dependencies and vendor local WebGazer + MediaPipe assets into public/vendor
npm install

# Start the local Vite development server
npm run dev
```

Open the local address printed by Vite. During `npm install`, the `postinstall` hook runs `scripts/copy-gaze-assets.mjs`, which copies WebGazer and MediaPipe files to `public/vendor` and patches the detector config to enable MediaPipe's 478-point refined iris landmarks and recognize standard loopback hosts.

### Development & Testing Scripts

| Script | Purpose |
| --- | --- |
| `npm run check:ui` | Verifies initial React markup, gated controls, empty/populated charts, reports, and workflow progression via server rendering |
| `npm test` | Runs `node --test src/*.test.js` covering iris geometry, ridge fitting, 1€ filtering, coordinate mapping, and engagement hysteresis |
| `npm run build` | Builds the production bundle with Vite into `dist/` |
| `npm run preview` | Serves the production build locally via `vite preview` |

## Session Workflow & Workspace Modes

### Session Walkthrough

1. **Participant setup:** In **Settings**, enter a study title and pseudonymous participant code.
2. **Camera check:** Enable the camera with the participant's face centered, both eyes visible, and stable lighting.
3. **Calibration & alignment:** Select **Calibrate participant → Begin calibration** and follow 9 targets without clicking (`20` distinct usable eye frames per target after a `900 ms` settling period). Three alignment targets then compare the WebGazer baseline against the 13-feature iris/head ridge model and fit a bounded translation correction (capped at `25%` of viewport width/height).
4. **Held-out validation:** Follow 5 unseen targets excluded from training, penalty tuning, model selection, and bias fitting (`>= 10` predictions per target). Validation passes only when every target’s median error meets the viewport target (`8%` of viewport diagonal, bounded to `45–120 CSS px`). Adequate but imprecise runs allow explicitly continuing as an approximate session with a visible error warning; missing or invalid samples never permit starting a session.
5. **Data capture:** Start the session. The reading stimulus displays with the gaze overlay hidden by default so visual feedback does not pull attention. Use **Pause/Resume** or **End Session** as needed.
6. **Export:** Download the PNG attention map, JSON session report, CSV gaze sample log, and calibration accuracy report before resetting or reloading.

### Workspace Modes & Shortcuts

- **Live Analysis:** Default workspace containing **Stimulus**, **Raw Gaze**, **Heatmap**, and a keyboard-accessible **Compare** slider sharing the same measured data. Hover inspection reports Gaussian kernel dwell density, not model confidence.
- **Attention Maps:** Combines a region-dwell ring (**Navigation**, **Main content**, **Primary CTA**) with the side-by-side comparison workspace.
- **Session Insights:** Plots a sample-derived attention timeline across the session; unobserved intervals remain empty.
- **Session Reports:** Displays the completed session summary, calibration quality limitations, and PNG/JSON/CSV downloads. The PNG map is frozen when the session ends so a later heatmap reset does not alter the completed report's image.
- **Focus View:** Hides surrounding analysis panels to remove participant distractions while keeping the tracking pipeline active.
- **Present Mode (`P` / `Esc`):** Press `P` to toggle a navigation-free analysis layout while retaining telemetry and state panels; press `Esc` to exit. Shortcuts are ignored inside editable fields and during calibration. Neither **Focus View** nor **Present Mode** triggers browser fullscreen, preserving viewport-calibrated coordinates.

## Measurement Integrity, Privacy & Limitations

- **Estimator & heuristic transparency:** Calibration pits WebGazer's baseline against a standardized 13-feature ridge estimator (eye-local iris positions, quadratic iris terms, nose offsets, eye-line roll, and normalized face-center/span proxies) using median absolute deviation (MAD) outlier rejection and leave-one-target-out cross-validation. Engagement states in `src/session.js` use a deterministic rule set with smoothed gaze stability and 2-second hysteresis. Mouse inactivity during steady reading is not penalized, and the three displayed scores (summing to `100`) are interpretable heuristics—not calibrated ML probabilities.
- **Privacy & retention:** Raw camera frames, eye patches, and biometric feature vectors remain in the browser and are never exported. JSON exports include calibration history, sample retention/drop counts, and disclose log truncation (the in-memory buffer keeps up to the latest `100,000` accepted samples). Session data stays in memory only until session reset or page reload.
- **Operational constraints:** Resizing the viewport or disconnecting the camera invalidates calibration; recalibrate after changing seating position or lighting. Calibration and session counters are independent: resetting the map clears dwell density without erasing the session sample log, whereas resetting the session clears the full in-memory session. Unit tests (`npm test`) validate numerical and state-machine behavior on synthetic fixtures rather than real-world participant accuracy; webcam gaze remains approximate and requires personal validation.

See [GAZE_METHOD.md](GAZE_METHOD.md) and the in-app **Methods** view for exact feature definitions, filtering parameters, evaluation thresholds, and upstream licenses.

## Project Structure

```text
├── scripts/
│   ├── check-ui.mjs          # Server-rendered React UI, workflow, and chart checks
│   └── copy-gaze-assets.mjs  # Vendors and patches local WebGazer + MediaPipe assets
└── src/
    ├── Calibration.jsx       # 9-point training, 3-point alignment, and 5-target validation
    ├── ResearchViews.jsx     # Session trend chart, region-dwell ring, workflow rail, report view
    ├── gaze.js               # Viewport-to-stimulus mapping, validation metrics, dwell density
    ├── gaze.test.js          # Unit tests for coordinate mapping, validation, and density accumulation
    ├── gazeModel.js          # Iris geometry, MAD filtering, LOTO-CV ridge fitting, 1€ filter
    ├── gazeModel.test.js     # Unit tests for landmark checks, normalization, ridge regression, filter
    ├── main.jsx              # Workspace shell, stimulus view, session capture, and export controls
    ├── refinements.css       # Instrument framing, responsive layout, and presentation mode styles
    ├── session.js            # Deterministic engagement estimator with hysteresis and JSON/CSV exports
    ├── session.test.js       # Unit tests for engagement rules, state hysteresis, and report formatting
    ├── styles.css            # Base theme, layout grid, and calibration/focus styles
    └── useGazeTracker.js     # Local camera/model lifecycle and gaze estimator integration
```

## License

<!-- TODO: Add a LICENSE file to the repository and specify the project license here -->

Upstream vendored dependencies carry their own licenses: **WebGazer 3.5.3** (`GPL-3.0-or-later`) and **TensorFlow.js / MediaPipe Face Mesh** (`Apache-2.0`). See [GAZE_METHOD.md](GAZE_METHOD.md) for citations and license notices before redistributing bundled assets.

## Implementation audit and demonstration notes

This repository is the **MOSAIC browser implementation**. The supplied Phase-1 report and presentation are historical planning documents, not evaluation results for this application. Their 24-feature Gradient Boosting classifier, four-state fatigue classification, SHAP attribution, Python backend, 78% accuracy, sub-100 ms latency, and automatic blind-spot counts are **not implemented or validated here**. The current application uses calibrated gaze regression and three transparent engagement heuristics. Do not present the historical targets as achieved results.

### What is measured and what is inferred

- Camera landmarks feed participant-specific screen-coordinate regression. Those coordinates are **estimates**, with independent calibration error disclosed.
- Clicks, throttled scroll events, visibility changes, and idle time are app-wide browser events, including researcher controls. Keyboard activity updates idle time; key contents are never stored. The canvas stimulus is a visual reading task, not an interactive website.
- Movement stability is a normalized movement proxy, not detected fixations or comprehension. It accounts for the sample interval; exponential smoothing uses elapsed time. Stable gaze can also occur without engagement.
- Classification requires two seconds of continuous supporting evidence, including after signal loss. An isolated point remains in the sample log with `state: null` (blank in CSV) and zero dwell. It contributes no engagement score. Schema version 2 reports `evaluatedSamples` separately from `gazeSamples`; score averages and attentive percentages use only evaluated samples. No-signal intervals are never labeled distracted or disengaged by default.
- A state change needs two seconds of continuous evidence. Tracking gaps over 350 ms, hidden tabs, and pause/resume interrupt this timer. Long gaps add no dwell. Recent tab-return context applies for eight seconds; tab visibility alone cannot establish a cognitive state.
- Session duration includes hidden-tab time while recording, excludes explicit pauses, and is distinct from observed dwell. Attention timelines include retained, classified samples only. They are sample shares, not percentages of total session duration.
- Heatmap reset clears map samples, region dwell, and region-visit averages, while total session dwell and the sample log remain intact. Exports disclose these separate scopes. Camera shutdown clears calibration and learned participant gaze models from application state.

### Demo checklist

1. Run on localhost or HTTPS. Use a desktop viewport and keep it unchanged after calibration; mobile layouts are supported but precise webcam tracking on mobile is unverified.
2. Explain local camera processing and ask the participant to enable their camera. Denial, a busy camera, and missing devices show recovery guidance.
3. Calibrate and review held-out error. Approximate calibration is explicitly labeled and must not be described as validated precision.
4. Record a short reading session; try pausing, a tab switch, and temporary face loss. Return to the stimulus before interpreting the estimate.
5. End the session and export before starting another session, resetting, or reloading. Downloads contain potentially identifying study metadata and gaze traces; use pseudonymous participant codes.
6. Use **P** for presentation, **Esc** to exit. Modal dialogs support Escape, keyboard focus containment, and focus restoration.

The existing PDFs include personal contact details. Review/redact them before publishing a portfolio repository. They are not included in the Vite production output. No credentials or application-side upload/storage calls were found in the reviewed first-party source; this is a source review, not a runtime network audit. The application has no backend or persistent session storage. Exported files remain on the user's device until deleted.

### Verification status

`npm test`, `npm run check:ui`, and `npm run build` are the reproducible checks. There is no configured lint command; the UI check is a server-render check, not an interaction/accessibility audit. The running workspace was inspected at desktop and phone widths. Comparison, focus mode, navigation history, and the empty insights view were exercised in the browser. Participant calibration and recording still require a physical-camera walkthrough. The December 3, 2026 lockfile audit reported zero known npm advisories. Run `npm audit` on a network-connected machine before distribution. No dependencies were added during this audit.

## Workspace design and navigation

Live Analysis places the stimulus and participant feed before the metric summary. The readiness strip separates camera connection, calibration precision, and recording status; heuristic scores are never labeled as confidence. Overview summarizes the current session, Maps explores spatial dwell, Insights shows temporal evidence, Reports holds the latest completed session, and Settings owns study configuration and reset controls.

Each screen has a shareable hash URL (for example `#/live` or `#/reports`). Back/forward navigation restores the selected screen and its remembered scroll position without resetting the camera, session, or map. Opening a URL in a fresh tab starts a fresh in-memory application; sessions are not restored from URLs. Leaving the stimulus view during recording shows an explicit reminder that only the timer and browser telemetry continue on review screens.

The charcoal/cyan/violet theme uses shared flat surfaces, restrained borders, readable secondary text, and a horizontal labeled navigation bar on mobile. Motion is limited to screen headings, dialogs, notifications, and the startup indicator; live cards and gaze overlays do not animate on entry. Reduced-motion preferences disable these effects. The heatmap can be inspected with arrow keys after focusing the canvas; timeline values are also available in a keyboard-accessible table. Calibration lists its three stages and exposes progress to assistive technology. PNG exports show a preparation state and prevent duplicate requests while encoding.

This refinement changes presentation and navigation only; gaze regression, filtering, calibration sampling, classification, and retention rules are unchanged. The reading stimulus uses an illustrated contour map. Its navigation, main text, and action occupy the same normalized regions used for dwell analysis. Attention Maps can display their boundaries.


### Recording and reviewing a study

The Live Analysis signal monitor displays the last twelve seconds of observed tracker status. In Attention Maps, select a region in the inspector to see its measurement boundary. Calibration now includes the per-target frame count and median error for each of the five held-out locations in both the result screen and the JSON record.

Session Reports can replay retained gaze samples or open a previously exported MOSAIC v2 JSON snapshot locally. Use the time slider to inspect the last sample at or before the cursor. After 350 ms without a sample, the marker disappears. Collection gaps break the trail. A file opened for review has no effect on the active session or the camera.

Run `npm ci` and `npm run dev` for development. For a production smoke test, use `npm run build` and `npm run preview`. Both servers bind to loopback by default. The build copies the pinned model assets and WebGazer license into the distribution. Deploy the contents of `dist/` at the root of an HTTPS origin.
