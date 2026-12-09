import {useEffect,useState} from 'react';
import {http} from '../services/http';

/** Loads a server path (none when path is null), then refreshes it every 15 seconds and when the window regains focus. */
export function useLive(path){
 const [data,setData]=useState(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{let alive=true,sequence=0;
 if(!path){setData(null);setError('');return}// nothing to load yet
 async function refresh(){const n=++sequence;try{const result=await http.get(path);if(alive&&n===sequence){setData(result);setError('')}}catch(e){if(alive&&n===sequence)setError(e.message)}}
 refresh();const timer=setInterval(()=>{if(!document.hidden)refresh()},15000);
 const focus=()=>{if(!document.hidden)refresh()};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);
 return()=>{alive=false;clearInterval(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)};
 },[path,revision]);
 return {data,error,reload:()=>setRevision(n=>n+1)};
}
export function LiveState({query}){return query.error?<div role="alert">Connection/request error: {query.error} <button className="btn" onClick={query.reload}>Retry</button></div>:query.data===null?<p role="status">Loading…</p>:null}
