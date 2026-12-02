import React from 'react';
import {Camera,Crosshair,Radio} from 'lucide-react';

export function SignalStatus({phase,camera,calibration,signal,status}){
 const recording=status==='LIVE';
 const observation=recording?(signal==='tracking'?'Collecting on-stimulus gaze':signal==='face-lost'?'Face lost · center both eyes':signal==='hidden'?'Tab hidden · no gaze recorded':'Look within the study stimulus'):status==='PAUSED'?'Paused · recording suspended':status==='ENDED'?'Completed · review your report':'Ready when you start a session';
 return <section className="signal-strip" aria-label="Signal readiness">
  <div><Camera size={16}/><span>Camera<strong>{phase==='loading'?'Starting local tracker…':phase==='error'?'Camera needs attention':camera?'Connected · local processing':'Off · no camera capture'}</strong></span></div>
  <div><Crosshair size={16}/><span>Calibration<strong>{calibration?`${calibration.quality==='approximate'?'Approximate':'Validated'} · ${Math.round(calibration.error)} px median error`:'Required before recording'}</strong></span></div>
  <div><Radio size={16}/><span>Recording<strong>{observation}</strong></span></div>
 </section>;
}
