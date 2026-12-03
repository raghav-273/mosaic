import React,{useEffect,useState,useRef} from 'react';
import {Pause,Play} from 'lucide-react';
import {stimulusId} from './regions';
import {draw} from './mapRenderer';
import {replayWindow} from './replay';

export function ReplayView({report}) {
  const samples = report.samples;
  const duration = report.summary.durationSeconds;
  const [time,setTime] = useState(samples[0]?.t ?? 0);
  const [playing,setPlaying] = useState(false);
  const canvas = useRef(null);
  const matchingStimulus=report.stimulusId===stimulusId;
  const rows = replayWindow(samples,time);
  const point = rows.at(-1);
  useEffect(()=>{
    draw(canvas.current,rows.map(p=>({...p,at:p.t*1000})),'Raw Gaze',null,50,matchingStimulus);
  },[time,samples,matchingStimulus]);
  useEffect(()=>{
    if (!playing) return;
    let previous = performance.now();
    const timer = setInterval(()=>{
      const now = performance.now();
      const delta = (now-previous)/1000;
      previous = now;
      if (!document.hidden) setTime(t=>Math.min(duration,t+delta));
    },100);
    return ()=>clearInterval(timer);
  },[playing,duration]);
  useEffect(()=>{if(time>=duration)setPlaying(false);},[time,duration]);
  if (!samples.length) return <p className="report-note">Replay requires at least one recorded on-stimulus sample.</p>;
  return <section className="replay-view">
    <div className="replay-title"><h2>Gaze replay</h2><span>{samples.length.toLocaleString()} retained samples</span></div>
    <canvas width="1280" height="800" ref={canvas} role="img" aria-label={matchingStimulus?'Recorded gaze over the original reading stimulus':'Recorded gaze in normalized stimulus coordinates'}/>
    {!matchingStimulus&&<p>Original stimulus unavailable. The grid shows the normalized recording area.</p>}
    <div className="replay-controls">
      <button onClick={()=>{if(time>=duration)setTime(0);setPlaying(!playing);}}>{playing?<Pause size={15}/>:<Play size={15}/ >}{playing?'Pause replay':'Play replay'}</button>
      <input aria-label="Review time in seconds" type="range" min="0" max={duration} step=".01" value={time} onChange={event=>{setPlaying(false);setTime(Number(event.target.value));}}/>
      <output>{time.toFixed(1)} s</output>
    </div>
    <p>{point ? `Last recorded position · x ${Math.round(point.x*640)}, y ${Math.round(point.y*400)} · ${['Attentive','Distracted','Disengaged'][point.state]??'Unclassified'}` : 'No gaze sample at this time.'}</p>
  </section>;
}
