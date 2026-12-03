import React from 'react';
import {Radio} from 'lucide-react';

const messages = {
  tracking:'Collecting gaze on the stimulus',
  'face-lost':'Waiting for a fresh eye signal',
  hidden:'Tab hidden',
  'off-map':'Gaze outside the reading plate',
  waiting:'Waiting for the first sample',
};
const colors = {tracking:'#b7daa6','face-lost':'#d19b7a',hidden:'#878298','off-map':'#70848b'};

export function SignalStatus({history=[],duration,signal,status}) {
  const text = status==='LIVE' ? messages[signal] : {
    READY:'Waiting for a session', PAUSED:'Recording paused', ENDED:'Recording complete',
  }[status];
  return <section className="signal-monitor" aria-label="Signal readiness">
    <div><h2><Radio size={16}/> Signal monitor</h2><small>12 seconds</small></div>
    <svg viewBox="0 0 240 30" preserveAspectRatio="none" role="img" aria-label="Recent signal observations. Unobserved intervals are blank.">
      {[0,60,120,180,239].map(x=><line key={x} x1={x} x2={x} y1="2" y2="28" stroke="#47554a"/>)}
      {history.map(({t,signal:kind},index)=><rect key={index} x={238-(duration-t)*20} y="9" width="2" height="12" fill={colors[kind]}/>)}
    </svg>
    <p>{text}</p>
    <div className="monitor-key"><span>On plate</span><span>Outside</span><span>Signal lost</span></div>
  </section>;
}
