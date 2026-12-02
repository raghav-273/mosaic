// Static reading material shares the 640 × 400 coordinate system used by zoneFor.
// Cache a high-resolution plate so camera updates only composite the overlays.
let plate;

function paintPlate(ctx) {
  const ink = '#23302d';
  const accent = '#35634d';
  const label = (text, x, y, font, color = ink) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(text, x, y);
  };
  const rule = (x, y, width) => ctx.fillRect(x, y, width, 0.8);

  ctx.fillStyle = '#edece1';
  ctx.fillRect(0, 0, 640, 400);
  label('Field Notes', 45, 63, 'italic 26px Georgia');
  label('OBSERVATION SERIES   /   EARTH SCIENCE', 350, 59, '9px monospace');
  ctx.fillStyle = ink;
  rule(45, 75, 550);

  ctx.fillStyle = '#e1e2d5';
  ctx.fillRect(45, 87, 95, 270);
  label('CONTENTS', 56, 111, 'bold 9px monospace', accent);
  ['Introduction', 'Contour lines', 'Reading tasks'].forEach((name, index) => {
    label(name, 56, 139 + 27 * index, '11px sans-serif');
  });

  label('Reading the landscape', 164, 125, '30px Georgia');
  label('Follow a contour around a hill. Every point along the line', 164, 153, '13px Georgia');
  label('shares an elevation. Closer lines indicate a steeper slope.', 164, 171, '13px Georgia');

  ctx.save();
  ctx.beginPath();
  ctx.rect(164, 184, 411, 107);
  ctx.clip();
  ctx.fillStyle = '#ced9b9';
  ctx.fillRect(164, 184, 411, 107);
  // Illustrative contours for the reading task, independent of session data.
  for (let ring = 27; ring > 0; ring--) {
    ctx.beginPath();
    for (let step = 0; step <= 200; step++) {
      const theta = step * Math.PI / 100;
      const radius = ring * (5.5 + 0.74 * Math.cos(3 * theta) + 0.37 * Math.sin(5 * theta + ring / 12));
      const x = 449 + radius * 1.45 * Math.cos(theta) + ring * 0.9;
      const y = 232 + radius * 0.65 * Math.sin(theta) - (x - 449) * 0.25;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = ring % 5 === 0 ? '#40674e' : '#789673';
    ctx.lineWidth = ring % 5 === 0 ? 1.15 : 0.65;
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.fillRect(172, 263, 131, 21);
  label('Fig. 1   Contour lines', 179, 277, '10px monospace', '#f2f3e8');
  ctx.fillStyle = accent;
  ctx.fillRect(164, 317, 130, 28);
  label('Start learning   →', 177, 335, 'bold 11px sans-serif', '#fff');
  ctx.fillStyle = '#959c8d';
  rule(45, 366, 550);
  label('Earth science  /  Reading study', 45, 382, '9px monospace', accent);
  label('01', 579, 382, '10px monospace', accent);
}

export function drawStimulus(context, width, height) {
  if (!plate) {
    plate = document.createElement('canvas');
    plate.width = 1280;
    plate.height = 800;
    const painter = plate.getContext('2d');
    painter.scale(2, 2);
    paintPlate(painter);
  }
  context.drawImage(plate, 0, 0, width, height);
}
