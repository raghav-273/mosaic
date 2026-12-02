import test from 'node:test';
import assert from 'node:assert/strict';
import {extractEyeGeometry,fitRidge,predictRidge,trainGeometry,OneEuroGaze,selectEstimator} from './gazeModel.js';
function landmarks(){
 const p=Array.from({length:478},()=>[0,0,0]);
 Object.entries({1:[180,145,0],33:[100,100,0],133:[140,100,0],159:[120,96,0],145:[120,104,0],362:[220,100,0],263:[260,100,0],386:[240,96,0],374:[240,104,0],468:[121,100,0],473:[241,100,0]}).forEach(([i,v])=>p[i]=v);return p;
}
test('iris geometry rejects absent landmarks, closed eyes and distant tiny eyes',()=>{
 assert.equal(extractEyeGeometry(landmarks(),640,480).ok,true);
 assert.equal(extractEyeGeometry(landmarks().slice(0,468),640,480).ok,false);
 const closed=landmarks();closed[159]=closed[145];assert.equal(extractEyeGeometry(closed,640,480).ok,false);
 assert.equal(extractEyeGeometry(landmarks().map(v=>v.map(x=>x*.2)),640,480).ok,false);
});
test('eye-local normalization removes translation and uniform camera scale from iris features',()=>{
 const a=extractEyeGeometry(landmarks(),640,480);
 const b=extractEyeGeometry(landmarks().map(([x,y,z])=>[x*1.3+20,y*1.3+15,z]),832,624);
 for(let i=0;i<7;i++)assert.ok(Math.abs(a.features[i]-b.features[i])<1e-9);
 assert.notEqual(a.head[0],b.head[0]); // head position is retained separately
});
test('regularized regression predicts held-out screen coordinates on a known mapping',()=>{
 const rows=Array.from({length:9},(_,group)=>Array.from({length:20},(_,i)=>{
  const x=group%3,y=Math.floor(group/3),noise=(i-10)*.001;
  return {group,features:[x+noise,y-noise],x:100+x*300,y:80+y*200};
 })).flat();
 const model=trainGeometry(rows);assert.ok(model);assert.ok(model.rows>=150);
 const prediction=predictRidge(model,[.5,1.5]);assert.ok(Math.abs(prediction.x-250)<20);assert.ok(Math.abs(prediction.y-380)<20);
 assert.equal(trainGeometry(rows.filter(r=>r.group<8)),null);
 assert.equal(predictRidge(model,[NaN,1]),null);
});
test('regularization handles constant or collinear features without NaN',()=>{
 const model=fitRidge(Array.from({length:12},(_,i)=>({features:[1,i,i],x:i*5,y:10})),10);
 assert.ok(model);const point=predictRidge(model,[1,4,4]);assert.ok(Number.isFinite(point.x));assert.ok(Math.abs(point.y-10)<.01);
});
test('One Euro filter reduces fixation noise, follows movement and resets after loss',()=>{
 const filter=new OneEuroGaze();let filtered=[],raw=[];
 for(let i=0;i<60;i++){const x=500+(i%2?12:-12);raw.push(x);filtered.push(filter.filter({x,y:200,at:i*33}).x);}
 const spread=a=>Math.max(...a)-Math.min(...a);
 assert.ok(spread(filtered.slice(10))<spread(raw)/2);
 let next;for(let i=60;i<66;i++)next=filter.filter({x:1000,y:200,at:i*33});assert.ok(next.x>900);
 assert.equal(filter.filter({x:50,y:50,at:4000}).x,50);
});
test('model comparison retains baseline unless geometry reduces alignment error',()=>{
 const targets=[{x:200,y:200},{x:800,y:200},{x:500,y:600}];
 const groups=targets.map((target,i)=>({target,samples:Array.from({length:12},()=>({webgazer:{x:target.x+(i-1)*120,y:target.y+20},geometry:{x:target.x+30,y:target.y-15}}))}));
 assert.equal(selectEstimator(groups).kind,'geometry');
 assert.equal(selectEstimator(groups.map(g=>({...g,samples:g.samples.map(p=>({...p,geometry:null}))}))).kind,'webgazer');
 assert.equal(selectEstimator([]).error,Infinity);
});

test('malformed landmark dimensions and coordinates are rejected',()=>{
 for(const width of [NaN,Infinity,0])assert.equal(extractEyeGeometry(landmarks(),width,480).ok,false);
 const points=landmarks();points[468]=[];assert.equal(extractEyeGeometry(points,640,480).ok,false);
});
