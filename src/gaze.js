// Predictions are viewport CSS pixels. Reject off-stimulus gaze rather than
// clamping it to a border, which would create artificial edge hotspots.
export function toMapPoint(sample, rect, now) {
  if (!rect || !sample || !Number.isFinite(sample.at) || !Number.isFinite(now) || now-sample.at > 350 || now < sample.at || !Number.isFinite(sample.x) || !Number.isFinite(sample.y) || ![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
  const x=(sample.x-rect.left)/rect.width, y=(sample.y-rect.top)/rect.height;
  return x>=0 && x<=1 && y>=0 && y<=1 ? {x,y,at:sample.at,id:sample.id} : null;
}
export function median(values) {
  if (!values.length) return Infinity;
  const sorted=[...values].sort((a,b)=>a-b),m=Math.floor(sorted.length/2);
  return sorted.length%2?sorted[m]:(sorted[m-1]+sorted[m])/2;
}
export function validateGaze(groups,width,height) {
  const errors=groups.map(g=>median(g));
  const tolerance=Math.max(45,Math.min(120,Math.hypot(width,height)*.08));
  const enough=Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0&&groups.length===5 && groups.every(g=>g.length>=10&&g.every(v=>Number.isFinite(v)&&v>=0));
  return {passed:enough&&errors.every(e=>e<=tolerance),error:median(errors),worst:Math.max(...errors),tolerance,enough};
}
export function zoneFor(p) {
  const x=p.x*640,y=p.y*400;
  if(x>=45&&x<=140&&y>=87&&y<=357)return 0;
  if(x>=164&&x<=294&&y>=317&&y<=345)return 2;
  if(x>=164&&x<=575&&y>=98&&y<=291)return 1;
  return -1;
}
export function sampleWeight(previous,sample) {
  // Dwell contribution is capped across missing frames; no extrapolation
  // through camera loss, paused sessions, or a hidden tab.
  const gap=previous&&sample?sample.at-previous.at:NaN;
  return Number.isFinite(gap)&&gap>0&&gap<=350?Math.min(.15,gap/1000):0;
}
export function addDensity(field,p,seconds){
  if(!Number.isFinite(seconds)||seconds<=0||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return;
  const cx=p.x*80,cy=p.y*50;
  for(let y=Math.max(0,Math.floor(cy-6));y<Math.min(50,Math.ceil(cy+6));y++)for(let x=Math.max(0,Math.floor(cx-6));x<Math.min(80,Math.ceil(cx+6));x++)field[y*80+x]+=Math.exp(-((x-cx)**2+(y-cy)**2)/8)*seconds;
}
// A robust translation learned from a separate alignment pass. Held-out
// validation targets are never used to fit this correction.
export function estimateBias(groups,width,height){
 const valid=groups.filter(g=>g.samples.length>=6);
 if(valid.length<3)return {x:0,y:0};
 const x=median(valid.map(g=>g.target.x-median(g.samples.map(p=>p.x))));
 const y=median(valid.map(g=>g.target.y-median(g.samples.map(p=>p.y))));
 return {x:Math.max(-width*.25,Math.min(width*.25,x)),y:Math.max(-height*.25,Math.min(height*.25,y))};
}
export function calibrationQuality(result){
 if(!result.enough||!Number.isFinite(result.error)||!Number.isFinite(result.worst))return 'unavailable';
 return result.passed?'good':'approximate';
}

// Movement proxy normalized to a 100 ms interval, not a fixation detector.
export function gazeStability(previous,sample){
  if(!sampleWeight(previous,sample))return null;
  const distance=Math.hypot(sample.x-previous.x,sample.y-previous.y);
  return Number.isFinite(distance)?Math.max(0,100-distance*450*100/(sample.at-previous.at)):null;
}
