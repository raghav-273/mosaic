import test from 'node:test';
import assert from 'node:assert/strict';
import {useBaselineFrame,validationTarget} from './calibrationSampling.js';
import {SampleLog} from './sampleLog.js';
import {replayWindow} from './replay.js';

test('baseline training keeps all nine fixation targets within WebGazer’s rolling window',()=>{
  const retained=[];
  for(let target=0;target<9;target++) {
    for(let frame=0;frame<20;frame++) if(useBaselineFrame(frame)) retained.push(target);
  }
  assert.equal(retained.length,45);
  for(let target=0;target<9;target++)assert.equal(retained.slice(-50).filter(i=>i===target).length,5);
});
test('held-out evidence records counts, normalized targets and measured distances',()=>{
  const group=validationTarget({x:50,y:40},[{x:53,y:44}],{width:100,height:100});
  assert.deepEqual(group,{count:1,location:{x:.5,y:.4},errors:[5]});
});
test('bounded session storage exports chronological rows after repeated wraps',()=>{
  const log=new SampleLog(3);
  for(let n=0;n<10;n++)log.push(n);
  assert.deepEqual([...log],[7,8,9]);assert.equal(log.dropped,7);
});
test('replay never crosses a discontinuity or supplies a position in a long gap',()=>{
  const samples=[{t:1,weight:0},{t:1.1,weight:.1},{t:3,weight:0},{t:3.1,weight:.1}];
  assert.deepEqual(replayWindow(samples,.5),[]);assert.deepEqual(replayWindow(samples,2),[]);
  assert.deepEqual(replayWindow(samples,3.1),samples.slice(2));assert.deepEqual(replayWindow(samples,1.1),samples.slice(0,2));
});
test('file review rejects invalid counts, nonmonotonic time and out-of-range coordinates',async()=>{
  const {readReport}=await import('./reportFile.js');
  const report={application:'MOSAIC',schemaVersion:2,sessionId:'fixture',summary:{durationSeconds:2,gazeSamples:2,droppedSamples:0,retainedSamples:2,attentionScore:null,attentivePercent:null},samples:[{x:.5,y:.5,t:1,state:null,weight:0},{x:.6,y:.6,t:1.1,state:null,weight:.1}]};
  assert.equal(readReport(JSON.stringify(report)).samples.length,2);
  for(const patch of [{t:.2},{x:1.3},{weight:.2},{state:4}]){
    assert.throws(()=>readReport(JSON.stringify({...report,samples:[report.samples[0],{...report.samples[1],...patch}]})));
  }
  assert.throws(()=>readReport(JSON.stringify({...report,summary:{...report.summary,droppedSamples:5}})));
});
