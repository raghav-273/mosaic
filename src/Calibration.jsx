import React,{useEffect,useRef,useState} from 'react';
import {Crosshair,X,Check,RotateCcw} from 'lucide-react';
import {useDialogFocus} from './useDialogFocus';
import {validateGaze,calibrationQuality,median} from './gaze';
import {validationTarget} from './calibrationSampling';
import {ValidationPlot} from './ValidationPlot';
const targets=[[.12,.15],[.5,.15],[.88,.15],[.88,.5],[.5,.5],[.12,.5],[.12,.85],[.5,.85],[.88,.85]];
const anchors=[[.25,.4],[.75,.4],[.5,.75]];
const checks=[[.3,.3],[.7,.3],[.5,.65],[.3,.7],[.7,.7]];
export default function Calibration({tracker,onClose}){
 const [step,setStep]=useState(0),[count,setCount]=useState(0),[stage,setStage]=useState('intro'),[hint,setHint]=useState(''),[progress,setProgress]=useState(0),[result,setResult]=useState(null);
 const dialogRef=useRef(null);
 useDialogFocus(dialogRef,true,onClose,stage);
 const groups=useRef([]),alignment=useRef([]),comparison=useRef(null),targetRef=useRef(null),size=useRef({width:window.innerWidth,height:window.innerHeight});
 useEffect(()=>{function resized(){onClose();}window.addEventListener('resize',resized);return()=>window.removeEventListener('resize',resized)},[]);
 function restart(){tracker.clearCalibration();groups.current=[];alignment.current=[];setResult(null);setStep(0);setCount(0);setStage('train');}
 useEffect(()=>{
  if(!['train','align','validate'].includes(stage))return;
  let elapsed=0,before=performance.now(),samples=[],recorded=0,lastFrame=-1,lastTrain=0;
  setCount(0);setProgress(0);setHint('Look at the center of the dot. No clicking needed.');
  const onVisibility=()=>{before=performance.now();elapsed=0;};
  document.addEventListener('visibilitychange',onVisibility);
  const id=setInterval(()=>{
   const now=performance.now();if(document.hidden){before=now;return;}elapsed+=now-before;before=now;
   const rect=targetRef.current?.getBoundingClientRect();if(!rect)return;
   const target={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
   if(elapsed<900){setHint('Let your eyes settle on the dot…');return;}
   if(stage==='train'){
    // Train on distinct detected eye frames while the participant fixates,
    // instead of asking them to alternate their attention between mouse and dot.
    if(now-lastTrain>120&&tracker.record(target.x,target.y,recorded)){recorded++;lastTrain=now;setCount(recorded);setProgress(recorded/20);setHint('Hold your gaze. Collecting eye samples…');}
    if(recorded>=20){clearInterval(id);if(step<8)setStep(step+1);else{tracker.fitGeometry();setStep(0);setStage('align');}}
    else if(elapsed>7000)setHint('Waiting for fresh eye samples. Keep both eyes visible; collection will resume automatically.');
   }else{
    const sample=(stage==='align'?tracker.raw:tracker.latest).current;
    if(sample&&now>=sample.at&&now-sample.at<350&&Number.isFinite(sample.x)&&Number.isFinite(sample.y)&&sample.id!==lastFrame){lastFrame=sample.id;samples.push({...sample});setCount(samples.length);}
    setProgress(Math.min(1,(elapsed-900)/2200));setHint(stage==='align'?'Comparing gaze models and measuring offset…':'Checking accuracy on an unseen target…');
    if((elapsed>=3100&&samples.length>=10)||elapsed>=6500){
     clearInterval(id);
     if(stage==='align'){
      alignment.current.push({target,samples});
      if(step<2)setStep(step+1);else{comparison.current=tracker.chooseModel(alignment.current);setStep(0);setStage('validate');}
     }else{
      groups.current.push(validationTarget(target,samples,size.current));
      if(step<4)setStep(step+1);else{const outcome=validateGaze(groups.current.map(group=>group.errors),size.current.width,size.current.height);outcome.targets=groups.current.map(({location,count,errors})=>({...location,count,error:count?median(errors):null}));outcome.quality=calibrationQuality(outcome);Object.assign(outcome,comparison.current);setResult(outcome);setStage('result');}
     }
    }
   }
  },50);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',onVisibility);};
 },[stage,step]);
 const target=(stage==='train'?targets:stage==='align'?anchors:checks)[step]||checks[0];
 function exportReport(){const blob=new Blob([JSON.stringify({createdAt:new Date().toISOString(),viewport:size.current,...result},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='mosaic-calibration-report.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function accept(){tracker.setCalibration({...result,...size.current,accepted:true});onClose();}
 return <div ref={dialogRef} tabIndex="-1" className="calibration-overlay" role="dialog" aria-modal="true" aria-label="Participant gaze calibration"><button className="calibration-close" onClick={onClose} aria-label="Close calibration"><X size={18}/></button>{stage==='intro'?<section className="calibration-result card"><Crosshair size={32}/><h1>Calibrate your gaze</h1><div className="calibration-preview" role="img" aria-label="Nine training positions across the screen">{targets.map(([x,y])=><i key={x+'-'+y} style={{left:x*100+'%',top:y*100+'%'}}/>)}</div><p>Sit comfortably, keep both eyes visible, and follow the center of each target. The target advances automatically as usable frames arrive.</p><p>Camera frames stay in memory on this device. No video is saved or uploaded. Webcam tracking is approximate. You can continue with a visible accuracy warning if the estimate is imprecise; missing eye data will never be replaced by simulation.</p><ol className="calibration-stages"><li><b>01</b><span>Learn your gaze<small>Nine training targets</small></span></li><li><b>02</b><span>Compare estimators<small>Three alignment targets</small></span></li><li><b>03</b><span>Check precision<small>Five unseen targets</small></span></li></ol><button className="primary" onClick={restart}>Begin calibration</button></section>:stage!=='result'?<><div className="calibration-instructions"><Crosshair size={22}/><h2>{stage==='train'?'Automatic calibration':stage==='align'?'Model comparison & alignment':'Accuracy check'}</h2><p>{hint}</p><small>Target {step+1} of {stage==='train'?9:stage==='align'?3:5} · {count} samples · {tracker.face?'Face detected':'Waiting for face'}</small><div className="calibration-progress" role="progressbar" aria-label={`${stage} target progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress*100)}><i style={{width:progress*100+'%'}}/></div></div><div ref={targetRef} className={'calibration-target '+(stage==='validate'?'validating':'')} style={{left:target[0]*100+'%',top:target[1]*100+'%',display:'grid',placeItems:'center'}} role="img" aria-label={`${stage} target ${step+1}`}><Crosshair size={18}/></div><div className="calibration-footnote">Follow the dot with your eyes. Keep your head still. Calibration never adds heatmap points.</div></>:<section className="calibration-result card"><Crosshair size={32}/><h1>{result.quality==='good'?'Ready to track':result.quality==='approximate'?'Calibration complete · limited precision':'Eye signal needs attention'}</h1><p>{result.enough?`Median error: ${Math.round(result.error)} px · Worst target: ${Math.round(result.worst)} px · Precision goal: ${Math.round(result.tolerance)} px`:'Not enough fresh eye samples at every validation target. Check that both eyes are visible and the camera is still connected.'}</p><ValidationPlot calibration={result}/><p>Alignment comparison (used for selection): {result.comparison?.map(c=>`${c.kind}: ${c.error===null?'unavailable':c.error+' px'}`).join(' · ')}.</p><p>Selected model: {result.estimator==='geometry'?'MediaPipe iris + head-position features':'WebGazer eye-image baseline'}. {result.trainingRows} training samples. Validation targets were not used to fit or select this model.</p><p>{result.quality==='good'?'Calibration met the precision goal. Start a session and look at the attention map.':result.quality==='approximate'?'The camera is producing gaze estimates, but precision is below the goal. You can record an approximate session with the measured accuracy warning. Use broad attention regions; small targets and exact fixations may be inaccurate.':'No synthetic samples will be generated. Retry after adjusting the camera or lighting.'}</p><button onClick={exportReport}>Export accuracy report</button><button onClick={restart}><RotateCcw size={16}/>Recalibrate</button>{result.quality!=='unavailable'&&<button className="primary" onClick={accept}><Check size={16}/>{result.quality==='good'?'Use calibration':'Continue with approximate gaze'}</button>}</section>}</div>
}
