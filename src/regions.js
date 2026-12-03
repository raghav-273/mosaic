// The renderer, map inspector and dwell accounting use stimulus-space pixels.
export const regions = [
  {name:'Navigation', x:45, y:87, width:95, height:270},
  {name:'Main content', x:164, y:98, width:411, height:193},
  {name:'Primary CTA', x:164, y:317, width:130, height:28},
];

export function zoneFor(point) {
  const x = point.x * 640;
  const y = point.y * 400;
  return regions.findIndex(region =>
    x >= region.x && x <= region.x + region.width &&
    y >= region.y && y <= region.y + region.height
  );
}

// Persist this with each export so old recordings keep their spatial meaning.
export const stimulusId = 'field-notes-contours-v1';
