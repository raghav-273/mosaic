import React from 'react';

export function ValidationPlot({calibration}) {
  if (!calibration?.targets?.length) return null;
  return <figure className="validation-plot">
    <figcaption>Held-out target errors <small>Median distance in screen pixels · goal ≤ {Math.round(calibration.tolerance)} px</small></figcaption>
    <div className="validation-field">
      {calibration.targets.map((target, index) =>
        <span key={index} className={target.count < 10 || target.error > calibration.tolerance ? 'outside' : ''}
          style={{left:target.x*100+'%',top:target.y*100+'%'}}>
          <i/><strong>{target.error === null ? '—' : Math.round(target.error)+' px'}</strong>
          <small>{target.count} frames</small>
        </span>)}
    </div>
  </figure>;
}
