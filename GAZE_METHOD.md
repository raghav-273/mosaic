# Gaze estimation and evaluation

MOSAIC is a local, webcam-based research application for a school learning project. It measures estimated gaze and browser interaction, then displays interpretable engagement evidence. It does not claim clinical, laboratory-grade, or identity-recognition capabilities.

## Open-source foundations

- **WebGazer 3.5.3** — https://github.com/brownhci/WebGazer. Provides camera capture, eye patches, and the baseline ridge-regression estimator. GPL-3.0-or-later. Cite Papoutsaki et al., *WebGazer: Scalable Webcam Eye Tracking Using User Interactions*, IJCAI 2016: https://ijcai.org/proceedings/2016/540.
- **TensorFlow.js Face Landmarks Detection / MediaPipe Face Mesh** — https://github.com/tensorflow/tfjs-models/tree/master/face-landmarks-detection. Refined landmarks include iris centers. Upstream TensorFlow.js and MediaPipe projects use Apache-2.0. Iris detection alone does not give screen coordinates; participant calibration learns that mapping.
- **1€ filter** — Casiez, Roussel, and Vogel, CHI 2012: https://gery.casiez.net/1euro/. MOSAIC contains a small independent JavaScript implementation of the published speed-adaptive low-pass algorithm, using pixel-unit parameters.
- **Related work reviewed** — JEOresearch/EyeTracker: https://github.com/JEOresearch/EyeTracker. Its separation of eye measurement and screen calibration informs the approach, but its Python/3D eye model is not copied, embedded, or claimed as implemented here.

The supplied WebGazer bundle is copied from the pinned dependency. `scripts/copy-gaze-assets.mjs` makes two documented, guarded changes: enabling MediaPipe's refined landmarks and recognizing standard loopback hosts in its legacy HTTP notice. It fails explicitly if the known detector configuration signature changes. Model/WASM files are served locally. Upstream notices remain in the bundled files; consult the upstream licenses before distributing modified WebGazer assets.

## Pipeline

1. **Frame quality.** Detect both irises with the refined 478-landmark model. Reject missing landmarks, eye widths under 12 camera pixels, aperture/width below 0.10 (blink proxy), and implausible iris coordinates. These thresholds are engineering defaults, not universal biological cutoffs.
2. **Features.** Normalize each iris position in its own eye-corner coordinate system. The 13 features are right/left iris x and y (4), mean iris x squared, y squared, and x*y (3), nose offsets relative to eye span (2), eye-line roll (1), and normalized face-center x/y and eye span (3). Head features are geometric proxies, not a solved 3D head pose.
3. **Training.** Capture 20 distinct usable frames at each of nine targets after 900 ms settling. Train WebGazer's eye-image baseline and a separate standardized ridge model. Remove per-target feature outliers with a median absolute deviation rule. At least eight retained samples at every target are required for the geometry model.
4. **Regularization.** Compare ridge penalties 1, 10, and 100 using leave-one-target-out cross-validation. Splitting by target rather than adjacent frames avoids overstating generalization. Fit the selected penalty to all accepted training samples. The intercept is effectively unpenalized.
5. **Selection and alignment.** At three separate positions, measure both models and estimate a robust translation correction, bounded to 25% of viewport width/height. Choose the iris model only if its alignment error is at least 10% lower than the baseline. Otherwise retain WebGazer. Alignment error is a model-selection metric, not the final accuracy result.
6. **Independent validation.** Five unseen targets are excluded from training, penalty tuning, model selection, and bias fitting. Collect at least ten fresh predictions per target. Report the median of target median pixel errors and the worst target median. The precision goal is 8% of viewport diagonal, bounded to 45–120 CSS pixels. Adequate but imprecise data allows an explicitly labeled approximate session. Missing/invalid samples do not unlock the session.
7. **Filtering.** A 1€ filter uses minimum cutoff 1.2 Hz, derivative cutoff 1 Hz, and beta 0.006 in pixel units. It suppresses small stationary noise and responds faster to large movements. Reset it on tracking loss, calibration changes, and viewport changes. These defaults require real-user validation on the intended camera.
8. **Heatmap.** Convert viewport CSS pixels to the stimulus's current bounding rectangle. Never clamp off-stimulus gaze onto its edges. Reject duplicates, stale estimates (>350 ms), hidden-tab samples, and invalid coordinates. Accumulate Gaussian-weighted observed time; consecutive gaps up to 350 ms contribute at most 150 ms; larger gaps and the first sample after a discontinuity contribute zero duration. Colors indicate relative dwell density, not certainty.

## Engagement evidence

`src/session.js` contains the intentionally transparent heuristic. Gaze stability is an inter-sample movement proxy normalized to a 100 ms interval, smoothed with an elapsed-time exponential filter. It is not a fixation detector. State changes need two seconds of sustained evidence without a tracking gap over 350 ms, and mouse inactivity alone cannot mark steady reading as disengaged. Low stability combined with prolonged inactivity can support disengagement; it does not establish it. The three scores sum to 100 for display but are **not calibrated probabilities**. The original project's 24-feature Gradient Boosting model and reported 78% accuracy are not implemented or claimed.

## Reproducible school evaluation

Use the same viewport, lighting, distance, and stimulus for every run. Calibrate each participant independently. Export the calibration report and session JSON/CSV. Compare final held-out error, worst-target error, retained sample count, and valid dwell—not a screenshot's apparent smoothness. Repeat multiple sessions per person. Report failures and approximate sessions alongside successful sessions. A smoother trace is not proof of better gaze accuracy.

`npm test` checks numerical normalization, blink/invalid-data rejection, ridge fitting, held-out synthetic coordinate prediction, filter behavior, model selection, engagement hysteresis, and report calculations. Synthetic test fixtures verify code correctness; they are never used as participant measurements and do not establish real-world accuracy.

## Data handling

Camera frames and eye features remain in the browser and are not saved in reports. Session exports contain timestamps, normalized map coordinates, viewport pixel coordinates, rule-state indices (0 attentive, 1 distracted, 2 disengaged; null/blank when insufficient consecutive gaze exists), and observed-duration weights. JSON includes calibration history and explicitly reports sample retention/drops. The in-memory sample log retains the latest 100,000 accepted samples. The accumulated heatmap includes all observed dwell since its last reset. Resetting the map does not erase the session sample log; resetting the session does.

Schema version 2 identifies MOSAIC and reports the evaluated-sample denominator separately. Hidden tabs, pauses, off-map gaze, and tracking loss interrupt state-transition evidence; missing observations are not inferred cognitive states. The first point after loss is logged without a state, with zero dwell. Total observed dwell is session-wide; region totals refer to the map since its last reset. The initial Phase-1 PDFs describe future research ambitions and are not evidence of implemented features or achieved accuracy.
