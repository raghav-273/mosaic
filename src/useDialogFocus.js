import {useEffect,useRef} from 'react';

// Keep keyboard focus in an open modal and return it to the triggering control.
export function useDialogFocus(ref,open,onClose,stage=null){
  const close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    if(!open||!ref.current)return;
    const dialog=ref.current,previous=document.activeElement;
    const focusable=()=>[...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]')].filter(el=>el.getClientRects().length);
    (focusable()[0]||dialog).focus();
    function key(event){
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current();}
      if(event.key==='Tab'){
        const items=focusable(),first=items[0],last=items.at(-1);
        if(!first){event.preventDefault();dialog.focus();}
        else if(event.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===first)){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===last)){event.preventDefault();first.focus();}
      }
    }
    dialog.addEventListener('keydown',key);
    return()=>{dialog.removeEventListener('keydown',key);if(previous?.isConnected)previous.focus();};
  },[open,ref,stage]);
}
