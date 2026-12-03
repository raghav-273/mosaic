import {stimulusId} from './regions.js';
// Interpretable research heuristic. These scores are not ML probabilities.
export class EngagementEstimator {
  constructor(){this.reset();}
  reset(){this.state=null;this.candidate=null;this.since=0;this.stability=75;this.lastAt=null;}
  interrupt(){this.lastAt=null;this.candidate=this.state;this.since=0;}
  update({at,stability,idle,tabSwitch}){
    if(!Number.isFinite(at)||!Number.isFinite(stability)||!Number.isFinite(idle)||idle<0)return null;
    if(this.lastAt!==null&&at<=this.lastAt)return null;
    const continuous=this.lastAt!==null&&at-this.lastAt<=350;
    const dt=continuous?at-this.lastAt:100;
    if(!continuous){this.state=null;this.candidate=null;this.since=at;}
    this.lastAt=at;
    if(Number.isFinite(stability)){
      const bounded=Math.max(0,Math.min(100,stability));
      // Same time constant at different camera rates; never smooth across loss.
      const alpha=continuous?1-Math.pow(.82,dt/100):1;
      this.stability+=(bounded-this.stability)*alpha;
    }
    // Reading can be attentive without mouse movement. Idle alone must not
    // classify a participant as disengaged when their gaze remains stable.
    const instability=1-this.stability/100;
    const evidence=[
      2.8*(1-instability)+(idle<12?.35:0),
      2.6*instability+(tabSwitch?1.8:0),
      idle>25&&instability>.65?2.4+instability:0
    ];
    const exp=evidence.map(v=>Math.exp(v)),sum=exp.reduce((a,b)=>a+b,0);
    const supports=exp.map(v=>Math.floor(v/sum*100));supports[0]+=100-supports.reduce((a,b)=>a+b,0);
    const next=evidence.indexOf(Math.max(...evidence));
    if(next!==this.candidate){this.candidate=next;this.since=at;}
    if(at-this.since>=2000)this.state=this.candidate;
    if(this.state===null)return null;
    return {state:this.state,score:supports[0],probs:supports,stability:Math.round(this.stability)};
  }
}
export function makeSessionReport({id,startedAt,participant,calibration,data,samples,dropped=0}){
  return {schemaVersion:2,application:'MOSAIC',stimulusId,sessionId:id,startedAt,participant,
    exportedAt:new Date().toISOString(),coordinateSystem:'Normalized stimulus (0..1); viewport and validation error in CSS pixels',
    gazeSource:calibration?.estimator||'unavailable',calibration,
    methodology:'Calibrated webcam estimate; rule-based engagement scores are not calibrated probabilities or clinical measurements.',
    summary:{durationSeconds:data.time,gazeSamples:data.totalSamples??data.samples??0,evaluatedSamples:data.ticks||0,retainedSamples:samples.length,droppedSamples:dropped,attentionScore:data.ticks?Math.round(data.scoreTotal/data.ticks):null,attentivePercent:data.ticks?Math.round(data.attentive/data.ticks*100):null,attentionShifts:data.events,clicks:data.clicks,scrolls:data.scrolls,tabSwitches:data.tabs,observedDwellSeconds:data.observedDwell||0},
    map:{samples:data.samples,regionDwellSeconds:data.zones,averageRegionVisitSeconds:data.dwell},samples};
}
export function samplesCSV(samples){
 const columns=['t','x','y','viewportX','viewportY','state','weight'];
 return [columns.join(','),...samples.map(row=>columns.map(k=>Number.isFinite(row[k])?row[k]:'').join(','))].join('\n');
}
export function downloadFile(name,content,type){
 const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
