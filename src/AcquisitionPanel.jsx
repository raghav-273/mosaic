import React from 'react';
import {Camera,Crosshair} from 'lucide-react';

export function AcquisitionPanel({tracker,onCamera,onCalibrate}) {
  const {phase,stream,calibration} = tracker;
  const loading = phase==='loading';
  let title = 'Participant calibration required';
  let detail = tracker.message;
  if (loading) title = 'Starting the tracker';
  else if (phase==='error') title = 'Camera unavailable';
  else if (calibration) {
    const approximate = calibration.quality==='approximate';
    title = approximate ? 'Limited gaze precision' : 'Participant calibrated';
    detail = `Median error ${Math.round(calibration.error)} px · worst target ${Math.round(calibration.worst)} px. ${approximate?'Interpret broad regions only.':''}`;
  }

  return <section className={'calibration-banner acquisition '+(phase==='error'?'is-error':loading?'is-loading':'')} aria-label="Acquisition controls">
    <div role="status"><Crosshair size={18}/><span><strong>{title}</strong><small>{detail}</small></span></div>
    <div>{loading&&<button onClick={tracker.stop}>Cancel</button>}
      {stream
        ? <button className="primary" onClick={onCalibrate}><Crosshair size={15}/>{calibration?'Recalibrate':'Calibrate participant'}</button>
        : <button className="primary" disabled={loading} onClick={onCamera}><Camera size={15}/>{loading?'Loading tracker…':'Enable camera'}</button>}
    </div>
  </section>;
}
