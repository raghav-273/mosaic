import React,{useRef,useState} from 'react';
import {FolderOpen,X} from 'lucide-react';
import {ReportView} from './ResearchViews';
import {readReport,maxReportBytes} from './reportFile';

export function ReportLibrary(props) {
  const input=useRef(null);
  const [saved,setSaved]=useState(null);
  const [message,setMessage]=useState('');
  const [reading,setReading]=useState(false);
  async function open(event) {
    const file=event.target.files?.[0];
    event.target.value='';
    if (!file) return;
    setReading(true);
    try {
      if(file.size>maxReportBytes)throw new Error('Choose a JSON report smaller than 32 MiB.');
      const parsed=readReport(await file.text());
      setSaved(parsed);
      setMessage('Opened a local session snapshot.');
    } catch(error) {setMessage(error.message);}
    finally {setReading(false);}
  }
  return <>
    <div className="library-tools">
      <span>{saved?'Saved session snapshot':'Current workspace'}</span>
      <input ref={input} type="file" hidden accept=".json,application/json" onChange={open}/>
      <button onClick={()=>input.current.click()} disabled={reading}><FolderOpen size={16}/>{reading?'Reading file…':'Open session JSON'}</button>
      {saved&&<button onClick={()=>{setSaved(null);setMessage('');}}><X size={14}/>Close snapshot</button>}
    </div>
    {message&&<p role="status" className="library-message">{message}</p>}
    <ReportView {...props} report={saved||props.report} imported={!!saved}/>
  </>;
}
