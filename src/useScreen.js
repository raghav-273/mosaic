import {useCallback,useEffect,useRef,useState} from 'react';
import {screens,screenHash,screenFromHash} from './navigation';

// Navigation changes only the workspace view. Session and camera state stay mounted.
export function useScreen(){
  const [view,update]=useState(()=>typeof window==='undefined'?'Live Analysis':screenFromHash(window.location.hash));
  const current=useRef(view),positions=useRef({});
  const change=useCallback((next,push=true)=>{
    if(!screens[next]||next===current.current)return;
    positions.current[current.current]=window.scrollY;
    current.current=next;
    if(push)window.history.pushState(null,'',screenHash(next));
    update(next);
  },[]);
  useEffect(()=>{
    if(window.location.hash!==screenHash(current.current))window.history.replaceState(null,'',screenHash(current.current));
    const previous=window.history.scrollRestoration;window.history.scrollRestoration='manual';
    const back=()=>{if(window.location.hash.startsWith('#/'))change(screenFromHash(window.location.hash),false);};
    window.addEventListener('popstate',back);window.addEventListener('hashchange',back);
    return()=>{window.history.scrollRestoration=previous;window.removeEventListener('popstate',back);window.removeEventListener('hashchange',back);};
  },[change]);
  useEffect(()=>{window.scrollTo({top:positions.current[view]||0,behavior:'instant'});},[view]);
  return [view,change];
}
