"use client";
import {useEffect,useRef,useState} from "react";
import type {CruxDisclosureBundle} from "@crux/formats";
import {sha256,portableRecord} from "../lib/portable-record";
import {readLocalPublication,rememberPublished,forgetPublished} from "../lib/local-publication";
import {PublicationChallenge} from "./publication-challenge";
import styles from "./publication.module.css";
import {sameDisclosure} from "../lib/publication-review";
type Published={id:string;key:string;version:number;fingerprint:string};
export function HostedPublication({record,recordId}:{record:CruxDisclosureBundle;recordId:string|null}){
 const [enabled,setEnabled]=useState(false);
 const [invite,setInvite]=useState("");
 const [siteKey,setSiteKey]=useState("");
 const [challenge,setChallenge]=useState("");
 const [challengeAttempt,setChallengeAttempt]=useState(0);
 const [id,setId]=useState("");
 const [key,setKey]=useState("");
 const [review,setReview]=useState("");
 const [reviewHtml,setReviewHtml]=useState("");
 const [remembered,setRemembered]=useState(false);
 const [confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false);
 const [result,setResult]=useState<Published|null>(null);
 const [message,setMessage]=useState("");
 const previousRecordId=useRef(recordId);
 const reviewCurrent=sameDisclosure(review,record);
 useEffect(()=>{fetch("/api/publications",{cache:"no-store"}).then(r=>r.json()).then(r=>{setEnabled(r.enabled===true);setSiteKey(r.mode==="open"?r.siteKey:"");}).catch(()=>{});},[]);
 useEffect(()=>{
  const previous=previousRecordId.current;previousRecordId.current=recordId;
  if(previous&&previous!==recordId){setId("");setKey("");setResult(null);setRemembered(false);setReview("");setReviewHtml("");setConfirmed(false);}
  if(!recordId)return;
  try{const p=readLocalPublication(localStorage,recordId);if(p){setId(p.id);setKey(p.key);setResult(p);setRemembered(true);}else if(!previous&&result&&remembered){rememberPublished(localStorage,{...result,label:record.ai_uses[0]?.name||"Untitled record",recordId});}}catch{setMessage("Could not associate the publication key with this saved record. Keep a backup.");}
 },[recordId]);
 useEffect(()=>{if(review&&!reviewCurrent)setConfirmed(false);},[review,reviewCurrent]);
 const prepare=async()=>{setConfirmed(false);setMessage("");setReview("");setReviewHtml("");try{if(!record.ai_uses.length)throw new Error("Include a public record summary before publishing.");const snapshot=await portableRecord(record);setReview(snapshot.json);setReviewHtml(snapshot.html);}catch(e){setMessage(e instanceof Error?e.message:"Could not prepare preview.");}};
 const label=record.ai_uses[0]?.name||"Untitled record";
 function remember(){if(!result)return;try{rememberPublished(localStorage,{...result,label,recordId});setRemembered(true);setMessage("Publication key kept in this browser. Download a backup as well.");}catch{setMessage("Could not remember the key. Download a backup instead.");}}
 function forget(){if(!result)return;try{forgetPublished(localStorage,result.id,recordId);setRemembered(false);setMessage("Management key removed from browser storage. Your public record is unchanged.");}catch{setMessage("Could not remove browser key.");}}
 async function publish(){
 if(!confirmed||!reviewCurrent||busy)return;
 setBusy(true);setMessage("");
 try{
 const response=await fetch("/api/publications",{method:"POST",headers:{"content-type":"application/json",...(invite?{authorization:"Bearer "+invite}:{})},body:JSON.stringify({record:JSON.parse(review),fingerprint:await sha256(review),confirmPublic:true,challenge,...(id?{id,key}:{})})});
 const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not publish.");
 const published={...data,key:data.key||key};setResult(published);setId(published.id);setKey(published.key);try{rememberPublished(localStorage,{...published,label,recordId});setRemembered(true);}catch{setMessage("Published, but the browser could not keep your key. Download a backup now.");}setReview("");setReviewHtml("");setConfirmed(false);setInvite("");
 }catch(e){setMessage(e instanceof Error?e.message:"Publication failed.");}finally{setBusy(false);setChallenge("");setChallengeAttempt(n=>n+1);}
 }
 async function withdraw(){
 if(!id||!key||busy||!window.confirm("Withdraw every published version? Copies already downloaded or cached elsewhere cannot be recalled."))return;
 setBusy(true);setMessage("");
 try{const r=await fetch("/api/publications",{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({id,key})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Withdrawal failed.");setMessage("Record withdrawn.");setResult(null);setReview("");setReviewHtml("");setConfirmed(false);setId("");setKey("");try{forgetPublished(localStorage,id,recordId);}catch{}setRemembered(false);}catch(e){setMessage(e instanceof Error?e.message:"Withdrawal failed.");}finally{setBusy(false);}
 }
 function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify({id,key},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="crux-private-publication-key.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const address=result&&typeof window!=="undefined"?window.location.origin+"/r/"+result.id:"";
 return <details className={styles.publication} open><summary>Publish a hosted record</summary>
 {!enabled?<p>Hosted publishing is not enabled on this deployment. Downloads and self-hosted embeds remain available.</p>:<div className={styles.panel}>
 <p>Publishing makes the selected disclosure available to anyone with its link. It does not upload the working record. CRUX does not verify the accuracy of published statements.</p>
 {!siteKey&&<label>Publishing invitation key<input type="password" className="input" autoComplete="off" value={invite} onChange={e=>setInvite(e.target.value)}/></label>}
 <details><summary>Manage an existing publication</summary><label>Record ID<input className="input" value={id} onChange={e=>{setId(e.target.value);setReview("");setConfirmed(false);setResult(null);setRemembered(false);}}/></label><label>Private management key<input type="password" className="input" autoComplete="off" value={key} onChange={e=>{setKey(e.target.value);setResult(null);setRemembered(false);}}/></label><button className="btn" disabled={busy||!id||!key} onClick={()=>void withdraw()}>Withdraw all versions</button></details>
 <button className="btn primary" disabled={busy||Boolean(id)} onClick={()=>{try{sessionStorage.setItem("crux-public-detail-draft",JSON.stringify(record));location.href="/declare?from=detail";}catch{setMessage("Could not transfer the public disclosure. Import its public JSON instead.");}}}>Add this detail to a declaration</button><p>New records can use the unified declaration. Existing detailed publications retain their original version history.</p><button className="btn" disabled={busy} onClick={()=>void prepare()}>Preview public record</button>
 {review&&!reviewCurrent&&<p role="status">The disclosure has changed. Preview the current public record before publishing.</p>}
 {review&&reviewCurrent&&<div className="stack-sm"><p>Check every field below, including source links and technical metadata. This exact snapshot will be made public.</p><iframe className={styles.preview} title="Exact public disclosure preview" sandbox="" srcDoc={reviewHtml}/><details><summary>Inspect exact machine-readable snapshot</summary><pre className={styles.technical}>{review}</pre></details><label className={styles.confirmation}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I confirm this exact disclosure may be published.</label>{siteKey&&<PublicationChallenge key={challengeAttempt} siteKey={siteKey} action="publish" onToken={setChallenge}/>}<button className="btn primary" disabled={!confirmed||!(siteKey?challenge:invite)||busy||Boolean(id&&!key)} onClick={()=>void publish()}>{id?"Publish new version":"Publish public record"}</button></div>}
 {result&&<div className={styles.result}><strong>Published version {result.version}</strong><a href={address} target="_blank" rel="noreferrer">{address}</a><button className="btn" onClick={()=>void navigator.clipboard.writeText(address).then(()=>setMessage("Public link copied.")).catch(()=>setMessage("Could not copy the link. Select it above."))}>Copy public link</button><a href={address+"/json"}>Public JSON</a><a href={address+"/v/"+result.version}>This exact version</a><label>Website embed<textarea readOnly rows={3} className="textarea" value={'<iframe src="'+address+'/embed" title="How AI is used" width="100%" height="640" loading="lazy" sandbox></iframe>'}/></label><label>Compact website disclosure link<textarea readOnly rows={2} className="textarea" value={'<a href="'+address+'" style="display:inline-block;padding:8px 12px;border:1px solid #40584a;border-radius:6px;color:#40584a;font:600 14px Arial,sans-serif">How AI is used · CRUX</a>'}/></label><p>Keep the private management key securely. It cannot be recovered and is needed to update or withdraw this record.</p><button className="btn" onClick={backup}>Download private management key</button>{<div className={styles.actions}>{remembered?<button className="btn ghost" onClick={forget}>Forget key on this device</button>:<button className="btn" onClick={remember}>Keep key on this device</button>}</div>}<p className={styles.notice}>Management keys are stored on this browser only. <a href="/records/published">My published records</a></p></div>}
 </div>}
 {message&&<p role="status">{message}</p>}
 </details>;
}
