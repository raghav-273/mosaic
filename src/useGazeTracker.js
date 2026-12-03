import {useEffect,useRef,useState} from 'react';
import {useBaselineFrame} from './calibrationSampling';
import {extractEyeGeometry,trainGeometry,predictRidge,OneEuroGaze,selectEstimator} from './gazeModel';
let loader;
function loadWebGazer(){
  if(window.webgazer)return Promise.resolve(window.webgazer);
  if(!loader)loader=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/vendor/webgazer.js';script.onload=()=>resolve(window.webgazer);script.onerror=()=>{loader=null;script.remove();reject(new Error('Local gaze engine could not load. Run npm install and reload.'))};document.head.append(script)});
  return loader;
}
export function useGazeTracker(){
  const engine=useRef(null),latest=useRef(null),raw=useRef(null),bias=useRef({x:0,y:0}),filter=useRef(new OneEuroGaze()),training=useRef([]),model=useRef(null),selected=useRef('webgazer'),recordedFrame=useRef(null),faceFrame=useRef(null),request=useRef(0),starting=useRef(false),seq=useRef(0),lastUi=useRef(0);
  const [phase,setPhase]=useState('off'),[face,setFace]=useState(false),[stream,setStream]=useState(null),[message,setMessage]=useState('Enable your camera, then complete participant calibration.'),[calibration,setCalibration]=useState(null),[quality,setQuality]=useState('Camera off'),[estimator,setEstimator]=useState('WebGazer baseline');
  function stop(){
    request.current++;clearCalibration();latest.current=null;raw.current=null;faceFrame.current=null;
    const wg=engine.current;
    if(wg){wg.pause();wg.removeMouseEventListeners();wg.clearGazeListener();const feed=document.getElementById('webgazerVideoFeed');feed?.srcObject?.getTracks().forEach(t=>t.stop());if(document.getElementById('webgazerVideoContainer'))wg.end();}
    setStream(null);setFace(false);setQuality('Camera off');filter.current.reset();setPhase('off');setCalibration(null);setMessage('Camera stopped. Calibrate again before collecting gaze.');
  }
  async function enable(){
    if(starting.current)return;starting.current=true;
    const token=++request.current;setPhase('loading');setMessage('Loading local eye-tracking models…');
    try {
      if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Camera access requires HTTPS or localhost and a browser with webcam support.');
      clearCalibration();
      const wg=await loadWebGazer();if(token!==request.current)return;engine.current=wg;
      wg.params.faceMeshSolutionPath='/vendor/mediapipe/face_mesh';
      wg.saveDataAcrossSessions(false).setRegression('ridge').showVideoPreview(false).showPredictionPoints(false).applyKalmanFilter(false);
      const tracker=wg.getTracker();
      // Observe successful eye-patch extraction even before a regression model
      // exists. getPositions() alone can retain a stale face after face loss.
      {
        // Rebind callbacks on each mount; a global WebGazer object survives HMR.
        const original=tracker.focuslabOriginal||tracker.getEyePatches.bind(tracker);
        tracker.focuslabOriginal=original;
        let lastVideoTime=-1;
        let repeatedFrame=false;
        tracker.getEyePatches=async(...args)=>{
          const videoTime=args[0].currentTime;
          const capturedAt=performance.now();
          repeatedFrame=videoTime===lastVideoTime;
          if(document.hidden||token!==request.current){faceFrame.current=null;return null;}
          if(repeatedFrame)return null;
          lastVideoTime=videoTime;
          try{
            const patches=await original(...args);
            if(token!==request.current||document.hidden){faceFrame.current=null;return null;}
            const geometry=patches?.left&&patches?.right?extractEyeGeometry(tracker.getPositions(),args[2],args[3]):{ok:false,reason:'Face not visible'};
            faceFrame.current=geometry.ok?{at:capturedAt,geometry,patches}:null;
            if(performance.now()-lastUi.current>250)setQuality(geometry.reason);
            // Reject blink/invalid geometry for both regressors and calibration.
            return geometry.ok?patches:null;
          }catch(error){faceFrame.current=null;latest.current=null;setQuality('Tracking frame unavailable');return null;}
        };
      }
      wg.params.showFaceOverlay=false;
      wg.params.showFaceFeedbackBox=false;
      await tracker.init();if(token!==request.current)return;
      setMessage('Allow camera access to calibrate your eye gaze.');
      let lastPredictionFrame=null;
      wg.setGazeListener(prediction=>{
        if(token!==request.current)return;
        const now=performance.now(),detected=!document.hidden&&!!faceFrame.current&&now-faceFrame.current.at<350;
        if(detected&&faceFrame.current===lastPredictionFrame)return;
        lastPredictionFrame=faceFrame.current;
        const baseline=prediction&&Number.isFinite(prediction.x)&&Number.isFinite(prediction.y)?{x:prediction.x,y:prediction.y}:null;
        const geometry=detected?predictRidge(model.current,faceFrame.current.geometry.features):null;
        const chosen=selected.current==='geometry'?geometry:baseline;
        const candidate=baseline||geometry;
        raw.current=detected&&candidate
          ? {...candidate,webgazer:baseline,geometry,at:faceFrame.current.at,id:++seq.current}
          : null;
        if(raw.current&&chosen){
          latest.current=filter.current.filter({...raw.current,x:chosen.x+bias.current.x,y:chosen.y+bias.current.y});
        }else{
          latest.current=null;
          filter.current.reset();
        }
        if(now-lastUi.current>250){setFace(detected);lastUi.current=now;}
      });
      await wg.begin();
      if(token!==request.current){wg.pause();document.getElementById('webgazerVideoFeed')?.srcObject?.getTracks().forEach(t=>t.stop());if(document.getElementById('webgazerVideoContainer'))wg.end();return;}
      wg.removeMouseEventListeners();wg.getRegression().forEach(r=>r.init());
      const media=document.getElementById('webgazerVideoFeed')?.srcObject;
      if(!media?.getVideoTracks().some(t=>t.readyState==='live'))throw new Error('Camera did not provide a live video track. Check the webcam and retry.');
      setStream(media);media.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(token!==request.current)return;stop();setQuality('Camera disconnected');setMessage('Camera disconnected. Reconnect and calibrate again.');},{once:true}));
      setPhase('ready');setMessage('Camera ready. Keep your head steady and calibrate before starting.');
    }catch(error){if(token!==request.current)return;stop();setPhase('error');setMessage(error.name==='NotAllowedError'?'Camera permission denied. Allow camera access in your browser and retry. No gaze samples will be generated.':error.name==='NotFoundError'?'No camera found. Connect a webcam and retry.':error.name==='NotReadableError'?'Camera is busy or unavailable. Close other camera apps and retry.':error.message||'Unable to initialize eye tracking. Please retry.');}finally{starting.current=false;}
  }
  function clearCalibration(){bias.current={x:0,y:0};filter.current.reset();training.current=[];model.current=null;selected.current='webgazer';setEstimator('WebGazer baseline');raw.current=null;recordedFrame.current=null;engine.current?.getRegression().forEach(r=>r.init());latest.current=null;setCalibration(null);}
  function record(x,y,index){
    if(!faceFrame.current||faceFrame.current.at===recordedFrame.current||performance.now()-faceFrame.current.at>350||document.hidden)return false;
    recordedFrame.current=faceFrame.current.at;
    if(useBaselineFrame(index)){
      engine.current.getRegression()[0].addData(faceFrame.current.patches,[x,y],'click');
    }
    training.current.push({features:[...faceFrame.current.geometry.features],x,y,group:`${Math.round(x)},${Math.round(y)}`});return true;
  }
  useEffect(()=>{const visibility=()=>{latest.current=null;raw.current=null;faceFrame.current=null;filter.current.reset();setFace(false);};document.addEventListener('visibilitychange',visibility);return()=>document.removeEventListener('visibilitychange',visibility);},[]);
  useEffect(()=>{function resize(){if(!calibration)return;latest.current=null;raw.current=null;filter.current.reset();setCalibration(null);setMessage('Window size changed. Recalibrate for the new screen geometry.');}window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[calibration]);
  useEffect(()=>()=>{request.current++;const wg=engine.current;if(wg){wg.pause();wg.removeMouseEventListeners();wg.clearGazeListener();document.getElementById('webgazerVideoFeed')?.srcObject?.getTracks().forEach(t=>t.stop());if(document.getElementById('webgazerVideoContainer'))wg.end();}},[]);
  function fitGeometry(){model.current=trainGeometry(training.current);return !!model.current;}
  function chooseModel(groups){
    const choice=selectEstimator(groups,innerWidth,innerHeight);selected.current=choice.kind;
    bias.current=choice.bias;
    setEstimator(choice.kind==='geometry'?'MediaPipe iris + head features':'WebGazer eye-image baseline');
    const baselineRows=engine.current.getRegression()[0].getData().length;
    const trainingRows=training.current.length;
    training.current=[];
    filter.current.reset();latest.current=null;
    return {baselineRows,estimator:choice.kind,comparison:choice.candidates.map(c=>({kind:c.kind,error:Number.isFinite(c.error)?Math.round(c.error):null})),trainingRows,geometryCV:model.current?.cvError??null};
  }
  return {phase,face,stream,message,calibration,setCalibration,latest,raw,quality,estimator,fitGeometry,chooseModel,enable,stop,record,clearCalibration};
}
