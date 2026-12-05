"use client";
import { useState } from "react";
import { makeResponse, responseKinds, responseText, type ResponseItem, type ResponseKind } from "../lib/record-response";

function download(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const a = document.createElement("a"); a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function RecordResponseEditor({digest, targets}: {digest:string; targets:{id:string; label:string}[]}) {
  const [author,setAuthor]=useState("");
  const [items,setItems]=useState<ResponseItem[]>([]);
  const [kind,setKind]=useState<ResponseKind>("question");
  const [target,setTarget]=useState("");
  const [text,setText]=useState("");
  const [error,setError]=useState("");
  const [output,setOutput]=useState<ReturnType<typeof makeResponse>|null>(null);
  function add(){
    if(!text.trim() || items.length>=100)return;
    setItems([...items,{id:crypto.randomUUID(),kind,target_ref:target||null,text:text.trim()}]);
    setText("");setOutput(null);
  }
  return <section style={{borderTop:"1px solid currentColor",paddingTop:24,display:"grid",gap:12}}>
    <div className="eyebrow">Your perspective</div><h2>Respond to this record</h2>
    <p>Ask questions, challenge claims or request evidence. Your response is separate from the original record, and nothing is sent automatically. Avoid including personal or sensitive details.</p>
    <label>Your name or role (optional)<input maxLength={200} value={author} onChange={e=>{setAuthor(e.target.value);setOutput(null);}} style={{display:"block",width:"100%"}} /></label>
    <label>Contribution<select value={kind} onChange={e=>setKind(e.target.value as ResponseKind)} style={{display:"block"}}>{responseKinds.map(k=><option key={k}>{k}</option>)}</select></label>
    <label>About<select value={target} onChange={e=>setTarget(e.target.value)} style={{display:"block",maxWidth:"100%"}}><option value="">Whole record</option>{targets.map((t,i)=><option key={i} value={t.id}>{t.label}</option>)}</select></label>
    <label>Your contribution<textarea rows={4} maxLength={4000} value={text} onChange={e=>setText(e.target.value)} style={{display:"block",width:"100%"}} /></label>
    <button className="btn" disabled={!text.trim()||items.length>=100} onClick={add}>Add contribution</button>
    {items.map((i,n)=><article key={i.id} style={{borderTop:"1px solid currentColor",paddingTop:12}}><strong>{n+1}. {i.kind}</strong><p>{targets.find(t=>t.id===i.target_ref)?.label ?? "Whole record"}</p><p style={{whiteSpace:"pre-wrap"}}>{i.text}</p><button className="btn ghost" onClick={()=>{setItems(items.filter(x=>x.id!==i.id));setOutput(null);}}>Remove</button></article>)}
    <button className="btn primary" disabled={!items.length||!!text.trim()} onClick={()=>{try{setOutput(makeResponse(digest,author,items));setError("");}catch(e){setError(e instanceof Error?e.message:"Could not create response.");}}}>Prepare response</button>
    {!!text.trim() && <p>Add your pending contribution before preparing the response.</p>}
    {error && <p role="alert">{error}</p>}
    {output && <><p>Review this unsigned response before sharing it. It includes the target fingerprint, not the original disclosure.</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{responseText(output)}</pre><div className="toolbar-group"><button className="btn" onClick={()=>download(responseText(output),"crux-response-"+output.id+".txt","text/plain;charset=utf-8")}>Download readable response</button><button className="btn" onClick={()=>download(JSON.stringify(output,null,2),"crux-response-"+output.id+".json","application/json")}>Download portable JSON</button></div></>}
  </section>;
}
