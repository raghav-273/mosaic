import React from 'react';
import {regions} from './regions';

export function RegionInspector({zones,selected,onSelect}) {
  const total = zones.reduce((sum,seconds)=>sum+seconds,0);
  return <section className="region-inspector">
    <h2>Region inspector</h2>
    <p>Select a region to locate its measurement boundary.</p>
    {regions.map(({name},index)=>{
      const share = total ? zones[index]/total : 0;
      return <button key={name} aria-pressed={selected===index} onClick={()=>onSelect(selected===index?null:index)}>
        <span>{name}</span><strong>{zones[index].toFixed(2)} s</strong>
        <i aria-hidden="true"><b style={{width:share*100+'%'}}/></i>
      </button>;
    })}
    <small>Dwell since the last map reset</small>
  </section>;
}
