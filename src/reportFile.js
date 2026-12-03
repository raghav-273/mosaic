// Parse only the summary, spatial and temporal fields used by the review UI.
// Uploaded files stay in this tab. No report data is sent to a server.
export const maxReportBytes = 32 * 1024 * 1024;
const finite = value => Number.isFinite(value) && value >= 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const optionalScore = value => value===null || (finite(value) && value<=100);

export function readReport(text) {
  if (text.length>maxReportBytes) throw new Error('Choose a JSON report smaller than 32 MiB.');
  let raw;
  try {raw=JSON.parse(text);} catch {throw new Error('This file contains invalid JSON.');}
  const summary=raw?.summary;
  if (raw?.schemaVersion!==2 || raw.application!=='MOSAIC' || typeof raw.sessionId!=='string' ||
      !summary || !Array.isArray(raw.samples) || raw.samples.length>100000 ||
      !finite(summary.durationSeconds) || !count(summary.gazeSamples) ||
      !count(summary.droppedSamples) || summary.retainedSamples!==raw.samples.length ||
      summary.gazeSamples!==summary.retainedSamples+summary.droppedSamples ||
      !optionalScore(summary.attentionScore) || !optionalScore(summary.attentivePercent)) {
    throw new Error('Choose a MOSAIC version 2 session JSON export.');
  }
  let previous=-1;
  const samples=raw.samples.map(row=>{
    if (!row || !finite(row.t) || row.t<previous || row.t>summary.durationSeconds+.001 ||
        !finite(row.x) || row.x>1 || !finite(row.y) || row.y>1 ||
        !finite(row.weight) || row.weight>.15 || ![null,0,1,2].includes(row.state)) {
      throw new Error('The report contains an invalid gaze record.');
    }
    previous=row.t;
    return {t:row.t,x:row.x,y:row.y,state:row.state,weight:row.weight,viewportX:row.viewportX,viewportY:row.viewportY};
  });
  const cal=raw.calibration;
  const calibration={quality:['good','approximate'].includes(cal?.quality)?cal.quality:'unavailable',error:finite(cal?.error)?cal.error:null};
  if (finite(cal?.tolerance)&&cal?.targets?.length===5&&Array.isArray(cal.targets)&&cal.targets.every(p=>p&&finite(p.x)&&p.x<=1&&finite(p.y)&&p.y<=1&&count(p.count)&&(finite(p.error)||p.error===null))) {
    calibration.tolerance=cal.tolerance;
    calibration.targets=cal.targets;
  }
  return {stimulusId:typeof raw.stimulusId==='string'?raw.stimulusId:null,sessionId:raw.sessionId.slice(0,100),participant:String(raw.participant??'Unassigned').slice(0,64),
    startedAt:typeof raw.startedAt==='string'?raw.startedAt:'',study:String(raw.study??'Imported session').slice(0,160),
    calibration,summary,samples};
}
