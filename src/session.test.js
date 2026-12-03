import test from 'node:test';
import assert from 'node:assert/strict';
import {EngagementEstimator,makeSessionReport,samplesCSV} from './session.js';
test('steady reading remains attentive without mouse activity',()=>{
 const model=new EngagementEstimator();let result;
 for(let t=0;t<120000;t+=100)result=model.update({at:t,stability:95,idle:t/1000,tabSwitch:false});
 assert.equal(result.state,0);assert.ok(result.score>70);assert.equal(result.probs.reduce((a,b)=>a+b),100);
});
test('a brief gaze change does not produce an immediate state change',()=>{
 const model=new EngagementEstimator();
 for(let t=0;t<4000;t+=100)model.update({at:t,stability:95,idle:0,tabSwitch:false});
 const short=model.update({at:4000,stability:10,idle:0,tabSwitch:true});assert.equal(short.state,0);
 let sustained;for(let t=4100;t<8000;t+=100)sustained=model.update({at:t,stability:10,idle:0,tabSwitch:true});assert.equal(sustained.state,1);
});
test('engagement reset discards prior participant state',()=>{
 const model=new EngagementEstimator();for(let at=0;at<10000;at+=100)model.update({at,stability:0,idle:100,tabSwitch:false});
 assert.equal(model.state,2);model.reset();assert.equal(model.state,null);assert.equal(model.stability,75);
});
test('report discloses retention, calibration and measured denominators',()=>{
 const data={time:20,totalSamples:30,samples:10,ticks:10,scoreTotal:800,attentive:8,events:1,clicks:3,scrolls:4,tabs:1,zones:[.2,1.5,.1],dwell:.3,observedDwell:2};
 const report=makeSessionReport({id:'test',startedAt:'2026-12-02T00:00:00Z',participant:'P01',calibration:{error:139,quality:'approximate',estimator:'webgazer'},data,samples:[{t:1,x:.5,y:.4}],dropped:2});
 assert.equal(report.summary.attentionScore,80);assert.equal(report.summary.attentivePercent,80);assert.equal(report.summary.gazeSamples,30);assert.equal(report.map.samples,10);assert.equal(report.summary.droppedSamples,2);assert.equal(report.calibration.quality,'approximate');
 const empty=makeSessionReport({id:'empty',data:{...data,ticks:0},samples:[]});assert.equal(empty.summary.attentionScore,null);
});
test('sample CSV exports numerical data only and excludes invalid numbers',()=>{
 const csv=samplesCSV([{t:1,x:.5,y:.4,viewportX:100,viewportY:200,state:0,weight:.1},{t:2,x:NaN}]);
 assert.equal(csv.split('\n')[1],'1,0.5,0.4,100,200,0,0.1');assert.ok(!csv.includes('NaN'));assert.equal(csv.split('\n')[0],'t,x,y,viewportX,viewportY,state,weight');
});

test('tracking gaps cannot satisfy sustained state evidence',()=>{
 const model=new EngagementEstimator();
 model.update({at:0,stability:0,idle:100,tabSwitch:false});
 assert.equal(model.update({at:10000,stability:0,idle:100,tabSwitch:false}),null);
 let result;for(let at=10100;at<=12100;at+=100)result=model.update({at,stability:0,idle:100,tabSwitch:false});
 assert.equal(result.state,2);
});
test('explicit interruption resets candidate timing even across a short pause',()=>{
 const model=new EngagementEstimator();
 for(let at=0;at<2000;at+=100)model.update({at,stability:0,idle:100,tabSwitch:false});
 model.interrupt();
 assert.equal(model.update({at:2100,stability:0,idle:100,tabSwitch:false}),null);
});
test('invalid or repeated inference timestamps never create estimates',()=>{
 const model=new EngagementEstimator();
 assert.equal(model.update({at:NaN,stability:50,idle:0}),null);
 model.update({at:100,stability:50,idle:0});
 assert.equal(model.update({at:100,stability:50,idle:0}),null);
 assert.equal(model.update({at:99,stability:50,idle:0}),null);
 assert.equal(model.update({at:200,stability:50,idle:NaN}),null);
});
test('stability smoothing has the same time constant at different sample rates',()=>{
 const run=step=>{const model=new EngagementEstimator();model.update({at:0,stability:100,idle:0});for(let at=step;at<=1000;at+=step)model.update({at,stability:0,idle:0});return model.stability;};
 assert.ok(Math.abs(run(100)-run(200))<1e-9);
});
test('heuristic inputs are bounded and exports identify MOSAIC',()=>{
 const model=new EngagementEstimator();let result;for(let at=0;at<=2000;at+=100)result=model.update({at,stability:1000,idle:0});assert.equal(result.stability,100);assert.equal(result.probs.reduce((a,b)=>a+b),100);
 const report=makeSessionReport({id:'test',data:{time:0,zones:[0,0,0]},samples:[]});assert.equal(report.application,'MOSAIC');assert.equal(report.summary.attentionScore,null);
});
test('a first isolated gaze point cannot produce a stability-based estimate',()=>{
 const model=new EngagementEstimator();
 assert.equal(model.update({at:0,stability:null,idle:0}),null);
 assert.equal(model.lastAt,null);
});
