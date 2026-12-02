// Server rendering verifies component states without accessing a camera/browser.
import {build} from 'esbuild';
import {mkdir,rm} from 'node:fs/promises';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
import assert from 'node:assert/strict';
await mkdir('.cache',{recursive:true});
const files=['.cache/check-app.mjs','.cache/check-views.mjs'];
try {
 await build({entryPoints:['src/main.jsx'],outfile:files[0],platform:'node',format:'esm',bundle:true,packages:'external',loader:{'.css':'empty'},logLevel:'silent'});
 await build({entryPoints:['src/ResearchViews.jsx'],outfile:files[1],platform:'node',format:'esm',bundle:true,packages:'external',logLevel:'silent'});
 const {default:App}=await import('../.cache/check-app.mjs');
 const {SessionTrend,RegionOverview,ReportView,Workflow}=await import('../.cache/check-views.mjs');
 const render=(Component,props={})=>renderToStaticMarkup(React.createElement(Component,props));
 const app=render(App);
 for(const label of ['Live Analysis','Session Reports','Present','Compare','Focus view','Participant calibration required','Reading stimulus','Learning experience study'])assert.ok(app.includes(label),`Missing control: ${label}`);
 assert.match(app,/<button[^>]*disabled=""[^>]*>.*?Start Session/s);
 assert.ok(!app.includes('SIMULATED GAZE'));
 assert.ok(app.includes('MOSAIC'));assert.ok(!app.includes('FOCUSLAB'));
 assert.ok(app.includes('Skip to workspace'));assert.ok(app.includes('Signal readiness'));assert.ok(app.includes('href="#/reports"'));assert.ok(app.includes('aria-current="page"'));assert.ok(app.includes('INSPECT WITH POINTER OR ARROW KEYS'));assert.ok(app.includes('Awaiting gaze evidence'));
 assert.ok(!app.includes('TOP ZONE'));
 assert.ok(render(SessionTrend,{samples:[{t:1,state:null},{t:NaN,state:0}],duration:10}).includes('No classified intervals yet'));
 const ended=render(Workflow,{camera:false,calibration:null,status:'ENDED'});assert.match(ended,/class="current"><span>04/);
 assert.ok(render(SessionTrend).includes('No classified intervals yet'));
 const samples=[{t:1,state:0},{t:1.01,state:1},{t:5,state:0}];
 const chart=render(SessionTrend,{samples,duration:10});assert.ok(chart.includes('50% attentive'));assert.ok(chart.includes('<rect'));assert.ok(chart.includes('Inspect timeline values'));assert.ok(chart.includes('<table>'));
 assert.ok(render(RegionOverview,{zones:[0,0,0],samples:0,dwell:0}).includes('No region dwell recorded'));
 assert.ok(render(RegionOverview,{zones:[1,2,1],samples:30,dwell:1}).includes('50%'));
 assert.ok(render(ReportView).includes('Open Live Analysis'));
 const report={sessionId:'session-test',study:'Reading study',participant:'P01',startedAt:'2026-12-02T00:00:00Z',calibration:{quality:'approximate',error:139},samples,summary:{durationSeconds:10,attentionScore:65,attentivePercent:67,gazeSamples:3,retainedSamples:3,droppedSamples:0}};
 const completed=render(ReportView,{report});for(const label of ['Reading study','139','Complete session','Gaze sample log','Attention map'])assert.ok(completed.includes(label));
 const workflow=render(Workflow,{camera:true,calibration:{},status:'LIVE'});assert.match(workflow,/class="current"><span>03<\/span><small>Record attention/);
 console.log('UI render checks passed: navigation, gated controls, empty/populated charts, reports and workflow.');
}finally{await Promise.all(files.map(file=>rm(file,{force:true})));}
