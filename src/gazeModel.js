// Learning implementation: normalized MediaPipe iris geometry + ridge regression.
// References and design rationale are documented in GAZE_METHOD.md.
import {median} from './gaze.js';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function extractEyeGeometry(p,width,height){
 if(!p||p.length<478||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return {ok:false,reason:'Refined iris landmarks unavailable'};
 const needed=[1,33,133,159,145,362,263,386,374,468,473];
 if(needed.some(i=>!Array.isArray(p[i])||p[i].length<2||!p[i].every(Number.isFinite)))return {ok:false,reason:'Invalid face landmarks'};
 function eye(a,b,upper,lower,iris){
  const dx=b[0]-a[0],dy=b[1]-a[1],w=Math.hypot(dx,dy);
  return {w,x:((iris[0]-a[0])*dx+(iris[1]-a[1])*dy)/(w*w),y:((iris[0]-(a[0]+b[0])/2)*(-dy)+(iris[1]-(a[1]+b[1])/2)*dx)/(w*w),open:distance(upper,lower)/w};
 }
 const r=eye(p[33],p[133],p[159],p[145],p[468]),l=eye(p[362],p[263],p[386],p[374],p[473]);
 if(r.w<12||l.w<12)return {ok:false,reason:'Move closer: eyes are too small in the camera'};
 if(r.open<.10||l.open<.10)return {ok:false,reason:'Blink / eyes closed'};
 if([r,l].some(e=>e.x<-.15||e.x>1.15||Math.abs(e.y)>.5))return {ok:false,reason:'Iris detection is unstable'};
 const center=[(p[33][0]+p[263][0])/2,(p[33][1]+p[263][1])/2];
 const span=distance(p[33],p[263]),roll=Math.atan2(p[263][1]-p[33][1],p[263][0]-p[33][0]);
 const ax=(r.x+l.x)/2,ay=(r.y+l.y)/2;
 const head=[center[0]/width,center[1]/height,span/width];
 const features=[r.x,r.y,l.x,l.y,ax*ax,ay*ay,ax*ay,(p[1][0]-center[0])/span,(p[1][1]-center[1])/span,roll,...head];
 if(!features.every(Number.isFinite))return {ok:false,reason:'Invalid eye geometry'};
 return {ok:true,features,head,openness:Math.min(r.open,l.open),reason:'Both irises tracked'};
}
// Partial-pivot Gaussian elimination for the small, regularized normal system.
function solve(matrix,values){
 const a=matrix.map((r,i)=>[...r,values[i]]),n=values.length;
 for(let k=0;k<n;k++){
  let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(a[i][k])>Math.abs(a[pivot][k]))pivot=i;
  [a[k],a[pivot]]=[a[pivot],a[k]];if(Math.abs(a[k][k])<1e-10)return null;
  const d=a[k][k];for(let j=k;j<=n;j++)a[k][j]/=d;
  for(let i=0;i<n;i++)if(i!==k){const m=a[i][k];for(let j=k;j<=n;j++)a[i][j]-=m*a[k][j];}
 }
 return a.map(r=>r[n]);
}
export function fitRidge(rows,lambda=10){
 if(rows.length<8||!rows[0].features?.length)return null;
 if(rows.some(r=>r.features?.length!==rows[0].features.length||!r.features.every(Number.isFinite)||!Number.isFinite(r.x)||!Number.isFinite(r.y)))return null;
 const n=rows[0].features.length,mean=Array(n).fill(0),scale=Array(n).fill(0);
 rows.forEach(r=>r.features.forEach((x,j)=>mean[j]+=x/rows.length));
 rows.forEach(r=>r.features.forEach((x,j)=>scale[j]+=(x-mean[j])**2/rows.length));
 for(let j=0;j<n;j++)scale[j]=Math.max(.005,Math.sqrt(scale[j]));
 const matrix=Array.from({length:n+1},()=>Array(n+1).fill(0)),bx=Array(n+1).fill(0),by=Array(n+1).fill(0);
 for(const row of rows){const f=[1,...row.features.map((v,j)=>(v-mean[j])/scale[j])];for(let i=0;i<=n;i++){bx[i]+=f[i]*row.x;by[i]+=f[i]*row.y;for(let j=0;j<=n;j++)matrix[i][j]+=f[i]*f[j];}}
 for(let j=1;j<=n;j++)matrix[j][j]+=lambda;matrix[0][0]+=1e-8;
 const x=solve(matrix,bx),y=solve(matrix,by);return x&&y?{mean,scale,x,y,lambda}:null;
}
export function predictRidge(model,features){
 if(!model||!features||features.length!==model.mean.length||!features.every(Number.isFinite))return null;
 const f=[1,...features.map((v,j)=>(v-model.mean[j])/model.scale[j])];
 const x=f.reduce((s,v,j)=>s+v*model.x[j],0),y=f.reduce((s,v,j)=>s+v*model.y[j],0);
 return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
}
export function trainGeometry(rows){
 const groups=[...new Set(rows.map(r=>r.group))];if(groups.length<9)return null;
 // Remove atypical feature frames within each fixation, not difficult targets.
 const clean=groups.flatMap(group=>{
  const g=rows.filter(r=>r.group===group),centers=g[0].features.map((_,j)=>median(g.map(r=>r.features[j])));
  const mad=centers.map((v,j)=>Math.max(.008,median(g.map(r=>Math.abs(r.features[j]-v)))));
  return g.filter(r=>r.features.every((v,j)=>Math.abs(v-centers[j])<=6*mad[j]));
 });
 if(groups.some(g=>clean.filter(r=>r.group===g).length<8))return null;
 let best=null;
 for(const lambda of [1,10,100]){
  const errors=groups.map(g=>{const model=fitRidge(clean.filter(r=>r.group!==g),lambda);return median(clean.filter(r=>r.group===g).map(r=>{const p=predictRidge(model,r.features);return p?Math.hypot(p.x-r.x,p.y-r.y):Infinity;}));});
  const error=median(errors);if(!best||error<best.error)best={lambda,error};
 }
 const model=fitRidge(clean,best.lambda);
 return model?{...model,cvError:best.error,rows:clean.length}:null;
}
// Speed-dependent low-pass filtering (1€ algorithm, Casiez et al., 2012).
// Pixel units: low cutoff suppresses fixation noise; faster movement raises it.
export class OneEuroGaze {
 constructor(){this.reset();}
 reset(){this.previous=null;this.derivative={x:0,y:0};}
 filter(point){
  const previous=this.previous;
  if(!previous||point.at-previous.at>350||point.at<=previous.at){this.previous={...point,rawX:point.x,rawY:point.y};this.derivative={x:0,y:0};return point;}
  const dt=Math.max(.001,(point.at-previous.at)/1000),alpha=cutoff=>1/(1+1/(2*Math.PI*cutoff*dt));
  const out={...point};
  for(const axis of ['x','y']){
   const rawKey=axis==='x'?'rawX':'rawY',d=(point[axis]-previous[rawKey])/dt;
   this.derivative[axis]+=alpha(1)*(d-this.derivative[axis]);
   out[axis]=previous[axis]+alpha(1.2+.006*Math.abs(this.derivative[axis]))*(point[axis]-previous[axis]);
  }
  this.previous={...out,rawX:point.x,rawY:point.y};return out;
 }
}
export function selectEstimator(groups,width=Infinity,height=Infinity){
 const kinds=['webgazer','geometry'];
 const candidates=kinds.map(kind=>{
  const valid=groups.map(g=>({target:g.target,points:g.samples.map(p=>p[kind]).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y))}));
  if(valid.length<3||valid.some(g=>g.points.length<6))return {kind,error:Infinity,bias:{x:0,y:0}};
  const bias={x:median(valid.map(g=>g.target.x-median(g.points.map(p=>p.x)))),y:median(valid.map(g=>g.target.y-median(g.points.map(p=>p.y))))};
  bias.x=Math.max(-width*.25,Math.min(width*.25,bias.x));bias.y=Math.max(-height*.25,Math.min(height*.25,bias.y));
  const error=median(valid.map(g=>median(g.points.map(p=>Math.hypot(p.x+bias.x-g.target.x,p.y+bias.y-g.target.y)))));
  return {kind,error,bias};
 });
 const base=candidates[0],geometry=candidates[1];
 // Retain the established baseline unless the new model is clearly better.
 const chosen=geometry.error<base.error*.9?geometry:base;
 return {...chosen,candidates};
}
