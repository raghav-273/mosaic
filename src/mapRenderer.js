import {drawStimulus} from './stimulus';

const palette = [[57,55,133],[130,88,190],[209,123,168],[246,181,139],[255,241,183]];
let layer;
let pixels;

function paintDensity(context, density, width, height) {
  const peak = Math.max(...density);
  if (peak <= 0) return;
  if (!layer) {
    layer = document.createElement('canvas');
    layer.width = 80;
    layer.height = 50;
    pixels = layer.getContext('2d').createImageData(80,50);
  }
  for (let i=0; i<density.length; i++) {
    const strength = density[i]/peak;
    const offset = i*4;
    if (strength < .015) {
      pixels.data[offset+3] = 0;
      continue;
    }
    const scale = Math.min(3.999,Math.sqrt(strength)*4);
    const band = Math.floor(scale);
    const mix = scale-band;
    for (let channel=0; channel<3; channel++) {
      pixels.data[offset+channel] = palette[band][channel]*(1-mix)+palette[band+1][channel]*mix;
    }
    pixels.data[offset+3] = Math.min(.78,strength*3)*255;
  }
  layer.getContext('2d').putImageData(pixels,0,0);
  context.drawImage(layer,0,0,width,height);
}

export function draw(canvas,points,mode,density,split=50,showPlate=true) {
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const {width,height} = canvas;
  if (showPlate) drawStimulus(context,width,height);
  else {
    context.fillStyle='#e1e7dd';
    context.fillRect(0,0,width,height);
    context.fillStyle='#b5c4ba';
    for(let tenth=1;tenth<10;tenth++) {
      context.fillRect(tenth*width/10,0,1,height);
      context.fillRect(0,tenth*height/10,width,1);
    }
  }
  if (mode==='Stimulus') return;
  const compare = mode==='Compare';
  const divider = width*split/100;
  context.save();
  if (compare) {
    context.beginPath();
    context.rect(0,0,divider,height);
    context.clip();
  }
  if (density && (compare || mode==='Heatmap')) paintDensity(context,density,width,height);
  context.strokeStyle = mode==='Heatmap'?'#23404f88':'#274e77dd';
  context.lineWidth = width/400;
  context.beginPath();
  const trail = points.slice(-35);
  trail.forEach((point,index)=>{
    const connected = index>0 && point.weight>0 && point.at-trail[index-1].at<=350;
    context[connected?'lineTo':'moveTo'](point.x*width,point.y*height);
  });
  context.stroke();
  const last = trail.at(-1);
  if (last) {
    context.strokeStyle = '#192c43';
    context.fillStyle = '#f6f4d9';
    context.beginPath();
    context.arc(last.x*width,last.y*height,width/110,0,Math.PI*2);
    context.stroke();
    context.beginPath();
    context.arc(last.x*width,last.y*height,width/320,0,Math.PI*2);
    context.fill();
  }
  context.restore();
  if (compare) {
    context.fillStyle = '#364334';
    context.fillRect(divider,0,width/640,height);
  }
}
