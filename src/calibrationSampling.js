// WebGazer 3.5.3 retains 50 click samples. Five frames from each of nine
// targets fit its window and span the full fixation instead of one burst.
export function useBaselineFrame(index) {
  return Number.isInteger(index) && index >= 0 && index < 20 && index % 4 === 2;
}

export function validationTarget(target, coordinates, viewport) {
  const errors = coordinates.map(point => Math.hypot(point.x - target.x, point.y - target.y));
  return {
    errors,
    location: {x: target.x / viewport.width, y: target.y / viewport.height},
    count: errors.length,
  };
}
