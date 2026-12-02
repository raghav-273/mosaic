import test from 'node:test';
import assert from 'node:assert/strict';
import {toMapPoint,validateGaze,sampleWeight,addDensity,zoneFor} from './gaze.js';
const rect={left:200,top:300,width:640,height:400};
test('viewport coordinates map to stimulus coordinates, independent of page scroll',()=>{
 assert.deepEqual(toMapPoint({x:520,y:500,at:1000,id:1},rect,1050),{x:.5,y:.5,at:1000,id:1});
 assert.equal(toMapPoint({x:199,y:500,at:1000},rect,1050),null);
 assert.equal(toMapPoint({x:841,y:500,at:1000},rect,1050),null);
 assert.equal(toMapPoint({x:520,y:299,at:1000},rect,1050),null);
 assert.equal(toMapPoint({x:520,y:701,at:1000},rect,1050),null);
 assert.equal(toMapPoint({x:520,y:500,at:1000},{...rect,top:600},1050),null);
});
test('missing, stale and nonfinite predictions never enter the heatmap',()=>{
 for(const sample of [null,{x:NaN,y:500,at:1000},{x:Infinity,y:500,at:1000},{x:520,y:500,at:500}])assert.equal(toMapPoint(sample,rect,1050),null);
 assert.equal(toMapPoint({x:520,y:500,at:1000},{...rect,width:0},1050),null);
});
test('independent validation cannot pass with no gaze, too few samples or one inaccurate target',()=>{
 const good=Array.from({length:5},()=>Array(12).fill(30));
 assert.equal(validateGaze(good,1440,900).passed,true);
 assert.equal(validateGaze([],1440,900).passed,false);
 assert.equal(validateGaze(good.map(()=>[]),1440,900).passed,false);
 assert.equal(validateGaze(good.map(()=>[20]),1440,900).passed,false);
 assert.equal(validateGaze([...good.slice(0,4),Array(12).fill(300)],1440,900).passed,false);
});
test('density is empty without measured dwell and grows only at measured locations',()=>{
 const field=new Float32Array(4000);
 addDensity(field,{x:.5,y:.5},0);assert.equal(Math.max(...field),0);
 addDensity(field,{x:.5,y:.5},.1);const peak=field[25*80+40];assert.ok(peak>0);assert.equal(field[0],0);
 addDensity(field,{x:.5,y:.5},.1);assert.ok(Math.abs(field[25*80+40]-peak*2)<1e-6);
});
test('time weighting never invents dwell through camera loss or at session start',()=>{
 assert.equal(sampleWeight(null,{at:1000}),0);
 assert.equal(sampleWeight({at:1000},{at:1100}),.1);
 assert.equal(sampleWeight({at:1000},{at:9000}),0);
 assert.equal(sampleWeight({at:1000},{at:1000}),0);
});
test('attention zones correspond to the actual stimulus rectangles',()=>{
 assert.equal(zoneFor({x:80/640,y:200/400}),0);
 assert.equal(zoneFor({x:300/640,y:200/400}),1);
 assert.equal(zoneFor({x:200/640,y:330/400}),2);
 assert.equal(zoneFor({x:.99,y:.99}),-1);
});

test('reported 139px median / 191px worst can continue as approximate, not falsely validated',async()=>{
 const {calibrationQuality}=await import('./gaze.js');
 const result={enough:true,passed:false,error:139,worst:191,tolerance:112};
 assert.equal(calibrationQuality(result),'approximate');
 assert.equal(calibrationQuality({...result,enough:false}),'unavailable');
 assert.equal(calibrationQuality({...result,error:Infinity}),'unavailable');
 assert.equal(calibrationQuality({...result,passed:true,error:40,worst:60}),'good');
});
test('alignment corrects a consistent camera offset using separate target samples',async()=>{
 const {estimateBias}=await import('./gaze.js');
 const groups=[{x:200,y:200},{x:800,y:200},{x:500,y:600}].map(target=>({target,samples:Array.from({length:12},()=>({x:target.x+100,y:target.y-60}))}));
 assert.deepEqual(estimateBias(groups,1000,800),{x:-100,y:60});
 assert.deepEqual(estimateBias([],1000,800),{x:0,y:0});
 // Fewer than six samples per target must not generate a fitted correction.
 assert.deepEqual(estimateBias(groups.map(g=>({...g,samples:g.samples.slice(0,3)})),1000,800),{x:0,y:0});
});

test('invalid timestamps and invalid validation errors cannot be accepted',()=>{
 assert.equal(toMapPoint({x:520,y:500},rect,1050),null);
 const result=validateGaze(Array.from({length:5},()=>Array(12).fill(NaN)),1000,700);assert.equal(result.enough,false);assert.equal(result.passed,false);
 const field=new Float32Array(4000);addDensity(field,{x:NaN,y:.5},.1);addDensity(field,{x:.5,y:.5},Infinity);assert.equal(Math.max(...field),0);
});

test('invalid map geometry and viewport cannot validate or map gaze',()=>{
 for(const bad of [null,{...rect,width:Infinity},{...rect,top:NaN}])assert.equal(toMapPoint({x:520,y:500,at:1000},bad,1050),null);
 assert.equal(validateGaze(Array.from({length:5},()=>Array(12).fill(0)),0,800).passed,false);
});
test('dwell rejects invalid, backwards and discontinuous timestamps',()=>{
 for(const at of [NaN,Infinity,undefined,900,1351])assert.equal(sampleWeight({at:1000},{at}),0);
 assert.equal(sampleWeight({at:1000},{at:1200}),.15);
});
test('gaze movement proxy is consistent across sample rates',async()=>{
 const {gazeStability}=await import('./gaze.js');
 const origin={x:.5,y:.5,at:1000};
 assert.ok(Math.abs(gazeStability(origin,{x:.52,y:.5,at:1100})-gazeStability(origin,{x:.54,y:.5,at:1200}))<1e-8);
 assert.equal(gazeStability(origin,{x:.6,y:.5,at:2000}),null);
});
