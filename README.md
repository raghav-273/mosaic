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
4. **Held-out validation:** Follow 5 unseen targets excluded from training, penalty tuning, model selection, and bias fitting (`>= 10` predictions per target). Validation passes when median error meets the viewport target (`8%` of viewport diagonal, bounded to `45–120 CSS px`). Adequate but imprecise runs allow explicitly continuing as an approximate session with a visible error warning; missing or invalid samples never permit starting a session.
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
