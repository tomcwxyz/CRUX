"use client";
import {useEffect,useRef,useState} from "react";
type Widget={render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
let loading:Promise<Widget>|undefined;
function loadWidget():Promise<Widget>{
 const w=window as Window & {turnstile?:Widget};
 if(w.turnstile)return Promise.resolve(w.turnstile);
 return loading??=new Promise<Widget>((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;
  script.onload=()=>{if(w.turnstile)resolve(w.turnstile);else reject(new Error("Security check unavailable."));};
  script.onerror=()=>{script.remove();reject(new Error("Security check could not load."));};
  document.head.appendChild(script);
 }).catch(e=>{loading=undefined;throw e;});
}
export function PublicationChallenge({siteKey,action,onToken}:{siteKey:string;action:"publish"|"report"|"dialogue";onToken:(token:string)=>void}){
 const host=useRef<HTMLDivElement>(null);const [error,setError]=useState("");const [retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;let id:string|undefined;let widget:Widget|undefined;
  onToken("");setError("");
  loadWidget().then(w=>{if(!active||!host.current)return;widget=w;id=w.render(host.current,{sitekey:siteKey,action,theme:"auto",size:host.current.clientWidth<300?"compact":"flexible",callback:(token:string)=>{if(active)onToken(token);},"expired-callback":()=>{if(active)onToken("");},"error-callback":()=>{if(active){onToken("");setError("Security check failed. Try again.");}}});}).catch(()=>{if(active)setError("Security check unavailable. Try again.");});
  return()=>{active=false;if(widget&&id!==undefined)widget.remove(id);};
 },[siteKey,action,onToken,retry]);
 return <div className="security-check"><div ref={host} style={{width:"100%",minWidth:0}}/>{error&&<p role="alert">{error} <button type="button" className="btn" onClick={()=>setRetry(v=>v+1)}>Retry</button></p>}</div>;
}
