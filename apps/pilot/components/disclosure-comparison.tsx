"use client";
import { useState } from "react";
import { readDisclosure, type Row } from "../lib/read-disclosure";
import { compareDisclosures, type Change } from "../lib/disclosure-comparison";
export function DisclosureComparison({original,digest}:{original:Row;digest:string}){
 const [result,setResult]=useState<{digest:string;changes:Change[];date:unknown}|null>(null);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 async function open(file:File){
  setBusy(true);setError("");setResult(null);
  try{
   const next=await readDisclosure(file);
   if(next.expected&&next.expected!==next.digest)throw new Error("The second record's embedded fingerprint does not match its payload.");
   setResult({digest:next.digest,changes:compareDisclosures(original,next.record),date:next.record.generated_at});
  }catch(e){setError(e instanceof Error?e.message:"Could not compare disclosures.");}finally{setBusy(false);}
 }
 function download(){
  if(!result)return;
  const data={format:"crux-comparison/0.1",created_at:new Date().toISOString(),original_sha256:digest,comparison_sha256:result.digest,changes:result.changes};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="crux-comparison.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section style={{borderTop:"1px solid currentColor",paddingTop:24,display:"grid",gap:12}}>
  <div className="eyebrow">Change over time</div><h2>Compare with another disclosure</h2>
  <p>Open a second record at the same disclosure level. Compare what was disclosed, not what necessarily changed in the live system. A comparison does not establish that one record supersedes another.</p>
  <label>Second record <input type="file" accept=".html,.json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void open(f);}} /></label>
  {busy&&<p role="status">Comparing…</p>}{error&&<p role="alert">{error}</p>}
  {result&&<>
   <p>Original: {String(original.generated_at??"Unknown date")} · Comparison: {String(result.date??"Unknown date")}</p>
   <p style={{overflowWrap:"anywhere"}}>Original fingerprint: {digest}<br/>Comparison fingerprint: {result.digest}</p>
   <p>{result.changes.filter(c=>c.kind==="added").length} added · {result.changes.filter(c=>c.kind==="removed").length} no longer disclosed · {result.changes.filter(c=>c.kind==="changed").length} changed</p>
   {!result.changes.length&&<p>No differences in the compared collections. Export metadata may still differ.</p>}
   {result.changes.map((c,i)=><details key={i}><summary>{c.kind==="removed"?"No longer disclosed":c.kind} · {c.collection.replaceAll("_"," ")} · {String(c.after?.name??c.before?.name??c.after?.statement??c.before?.statement??c.ref)}</summary><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:12}}><div><strong>Original</strong><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{c.before?JSON.stringify(c.before,null,2):"Not disclosed"}</pre></div><div><strong>Comparison</strong><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{c.after?JSON.stringify(c.after,null,2):"Not disclosed"}</pre></div></div></details>)}
   <p>Review before sharing: this report includes information from both disclosures.</p><button className="btn" onClick={download}>Download comparison JSON</button>
  </>}
 </section>;
}
