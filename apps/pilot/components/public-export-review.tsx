"use client";
import {useMemo,useState} from "react";
import {redactBundle,portableBundleSchema,validateBundleReferences,type CruxPortableBundle} from "@crux/formats";
import {HostedPublication} from "./hosted-publication";
import styles from "./publication.module.css";
import {portableEmbed} from "../lib/portable-embed";
import {availableEvidenceDisclosures} from "../lib/evidence-disclosure";
export function PublicExportReview({bundle,onChange,onExport,busy,recordId=null}:{bundle:CruxPortableBundle;onChange:(b:CruxPortableBundle)=>void;onExport:()=>void;busy:boolean;recordId?:string|null}){
 const [error,setError]=useState("");
 const [copied,setCopied]=useState("");
 function saveFile(content:string,name:string,type:string){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function exportEmbed(copy=false){try{const result=await portableEmbed(publicRecord);if(copy){await navigator.clipboard.writeText(result.fragment);setCopied("Embed HTML copied.");}else saveFile(result.fragment,"crux-embed.html","text/html;charset=utf-8");setError("");}catch(e){setError(e instanceof Error?e.message:"Could not prepare embed.");}}
 const publicRecord=useMemo(()=>redactBundle(bundle,"public"),[bundle]);
 const visibleEvidence=new Set(publicRecord.evidence.map(e=>e.id));
 const visibleComponents=new Set(publicRecord.system_versions.flatMap(v=>v.components.map(c=>c.id)));
 const components=bundle.system_versions.flatMap(v=>v.components.filter(c=>c.kind==="model"||c.kind==="application").map(c=>({version:v.id,component:c})));
 function update(edit:(b:CruxPortableBundle)=>void){
  try{const next=structuredClone(bundle);edit(next);const parsed=portableBundleSchema.parse(next);if(!validateBundleReferences(parsed).valid)throw new Error("Invalid record references");onChange(parsed);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not update disclosure.");}
 }
 return <section className={styles.publicReview}>
 <h3>Review what will be included in your public record</h3>
 <p>Nothing is uploaded. Choose which existing descriptions to include. An evidence description can be public even when the original material is private.</p>
 <h4>Record summary</h4>
 {bundle.ai_uses.map(u=><p key={u.id}><strong>{u.name}</strong> · {u.public_summary||u.purpose}</p>)}
 {bundle.ai_uses.some(u=>u.disclosure!=="public")&&<><p>This discovered record is private by default. Explicitly include its organisation, workflow name and confirmed summary before exporting.</p><button className="btn" type="button" onClick={()=>{if(!window.confirm("Make the organisation, workflow name, summary and basic process structure public? Review them for private project details first."))return;update(b=>{for(const o of b.organisations)o.disclosure="public";for(const u of b.ai_uses){u.disclosure="public";u.public_summary=u.purpose;}for(const s of b.systems)s.disclosure="public";for(const v of b.system_versions){v.disclosure="public";for(const n of v.process.nodes)if(["input","ai","output"].includes(n.type))n.disclosure="public";}});}}>Include record summary</button></>}
 <h4>Declarations</h4>
 {bundle.claims.map(c=><label key={c.id}><input type="checkbox" checked={c.disclosure==="public"} onChange={e=>{const checked=e.target.checked;update(b=>{const item=b.claims.find(x=>x.id===c.id);if(item)item.disclosure=checked?"public":"internal";if(!checked)for(const link of b.evidence_links.filter(l=>l.claim_ref===c.id)){const evidence=b.evidence.find(x=>x.id===link.evidence_ref);if(evidence)evidence.disclosure="internal";}});}}/> {c.statement}</label>)}
 <h4>AI tools and models</h4>
 {components.map(({version,component:c})=><div key={version+c.id}>
 <label><input type="checkbox" checked={c.disclosure==="public"} onChange={e=>{const checked=e.target.checked;update(b=>{const item=b.system_versions.find(v=>v.id===version)?.components.find(x=>x.id===c.id);if(item)item.disclosure=checked?"public":"internal";});}}/> {c.name}{c.model_identifier?.status==="known"?" · "+c.model_identifier.value:""}</label>
 <p className="small muted">{visibleComponents.has(c.id)?"Included in export":"Not included in export"}</p>
 </div>)}
 <h4>Evidence descriptions</h4>
 {!bundle.evidence.length&&<p>No evidence recorded yet.</p>}
 {bundle.evidence.map(e=>{
 const links=bundle.evidence_links.filter(l=>l.evidence_ref===e.id);
 const canShare=links.length>0&&links.every(l=>availableEvidenceDisclosures(bundle,l.claim_ref).includes("public"));
 return <div key={e.id} style={{borderTop:"1px solid var(--line)",paddingTop:12}}>
 <label><input type="checkbox" checked={e.disclosure==="public"} disabled={!canShare} onChange={event=>{const checked=event.target.checked;update(b=>{const item=b.evidence.find(x=>x.id===e.id);if(item)item.disclosure=checked?"public":"internal";});}}/> {e.summary}</label>
 {e.external_refs.length>0&&<p className="small muted">Includes source references: {e.external_refs.join(", ")}. Check these before sharing.</p>}
 <p className="small muted">{visibleEvidence.has(e.id)?"Included in export":canShare?"Not included in export":"Not eligible for public disclosure under the linked claims."}</p>
 </div>;
 })}
 {error&&<p role="alert">{error}</p>}
 <p>{publicRecord.claims.length} declarations · {publicRecord.evidence.length} evidence descriptions · {visibleComponents.size} disclosed components</p>
 <button className="btn primary" disabled={busy} onClick={onExport}>{busy?"Preparing…":"Download reviewed public HTML"}</button>
 <details><summary>Website and developer options</summary><p>Paste the HTML into your website or application. Host the JSON alongside it, for example at /.well-known/crux.json for a single disclosure. These are static snapshots; regenerate them when the record changes.</p><div style={{display:"grid",gap:8}}><button className="btn" onClick={()=>saveFile(JSON.stringify(publicRecord,null,2),"crux.json","application/json")}>Download public JSON</button><button className="btn" onClick={()=>void exportEmbed(true)}>Copy accessible embed HTML</button><button className="btn" onClick={()=>void exportEmbed()}>Download embed HTML</button></div>{copied&&<p role="status">{copied}</p>}</details>
 <HostedPublication record={publicRecord} recordId={recordId}/>
 </section>;
}
