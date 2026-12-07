"use client";
import {useEffect,useState} from "react";
import type {CruxDisclosureBundle} from "@crux/formats";
import {sha256} from "../lib/portable-record";
type Published={id:string;key:string;version:number;fingerprint:string};
export function HostedPublication({record}:{record:CruxDisclosureBundle}){
 const [enabled,setEnabled]=useState(false);
 const [invite,setInvite]=useState("");
 const [id,setId]=useState("");
 const [key,setKey]=useState("");
 const [review,setReview]=useState("");
 const [confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false);
 const [result,setResult]=useState<Published|null>(null);
 const [message,setMessage]=useState("");
 useEffect(()=>{fetch("/api/publications",{cache:"no-store"}).then(r=>r.json()).then(r=>setEnabled(r.enabled===true)).catch(()=>{});},[]);
 const prepare=()=>{setReview(JSON.stringify(record,null,2));setConfirmed(false);setMessage("");};
 async function publish(){
 if(!confirmed||!review||busy)return;
 setBusy(true);setMessage("");
 try{
 const response=await fetch("/api/publications",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+invite},body:JSON.stringify({record:JSON.parse(review),fingerprint:await sha256(review),confirmPublic:true,...(id?{id,key}:{})})});
 const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not publish.");
 const published={...data,key:data.key||key};setResult(published);setId(published.id);setKey(published.key);setReview("");setConfirmed(false);setInvite("");
 }catch(e){setMessage(e instanceof Error?e.message:"Publication failed.");}finally{setBusy(false);}
 }
 async function withdraw(){
 if(!id||!key||busy||!window.confirm("Withdraw every published version? Copies already downloaded or cached elsewhere cannot be recalled."))return;
 setBusy(true);setMessage("");
 try{const r=await fetch("/api/publications",{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({id,key})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Withdrawal failed.");setMessage("Record withdrawn.");setResult(null);setReview("");setConfirmed(false);}catch(e){setMessage(e instanceof Error?e.message:"Withdrawal failed.");}finally{setBusy(false);}
 }
 function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify({id,key},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="crux-private-publication-key.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const address=result&&typeof window!=="undefined"?window.location.origin+"/r/"+result.id:"";
 return <details style={{borderTop:"1px solid var(--line)",paddingTop:14}}><summary>Publish a hosted record</summary>
 {!enabled?<p>Hosted publishing is not enabled on this deployment. Downloads and self-hosted embeds remain available.</p>:<>
 <p>Publishing makes the selected disclosure available to anyone with its link. It does not upload the working record. CRUX does not verify the accuracy of published statements.</p>
 <label>Publishing invitation key<input type="password" className="input" autoComplete="off" value={invite} onChange={e=>setInvite(e.target.value)}/></label>
 <details><summary>Manage an existing publication</summary><label>Record ID<input className="input" value={id} onChange={e=>{setId(e.target.value);setReview("");setConfirmed(false);setResult(null);}}/></label><label>Private management key<input type="password" className="input" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)}/></label><button className="btn" disabled={busy||!id||!key} onClick={()=>void withdraw()}>Withdraw all versions</button></details>
 <button className="btn" onClick={prepare}>Review exact public snapshot</button>
 {review&&<div style={{display:"grid",gap:8}}><p>Check every field below, including source links and technical metadata. This exact snapshot will be made public.</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:300,overflow:"auto"}}>{review}</pre><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I confirm this exact disclosure may be published.</label><button className="btn primary" disabled={!confirmed||!invite||busy||Boolean(id&&!key)} onClick={()=>void publish()}>{id?"Publish new version":"Publish public record"}</button></div>}
 {result&&<div style={{display:"grid",gap:8}}><strong>Published version {result.version}</strong><a href={address} target="_blank" rel="noreferrer">{address}</a><a href={address+"/json"}>Public JSON</a><a href={address+"/v/"+result.version}>This exact version</a><label>Website embed<textarea readOnly rows={3} className="textarea" value={'<iframe src="'+address+'/embed" title="How AI is used" width="100%" height="420" loading="lazy" sandbox></iframe>'}/></label><p>Keep the private management key securely. It cannot be recovered and is needed to update or withdraw this record.</p><button className="btn" onClick={backup}>Download private management key</button></div>}
 </>}
 {message&&<p role="status">{message}</p>}
 </details>;
}
