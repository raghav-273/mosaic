// Find the measured samples ending at the review cursor. Never interpolate
// through a blink, off-stimulus look, or an interval with no measurements.
export function replayWindow(samples, seconds) {
  let low = 0;
  let high = samples.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (samples[middle].t <= seconds) low = middle + 1;
    else high = middle;
  }
  const end = low - 1;
  if (end < 0 || seconds - samples[end].t > 0.35) return [];
  let start = end;
  while (start > 0 && end - start < 34 && samples[start].weight > 0 &&
         samples[start].t - samples[start - 1].t <= 0.35) start--;
  return samples.slice(start, end + 1);
}
