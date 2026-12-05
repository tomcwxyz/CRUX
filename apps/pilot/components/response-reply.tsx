"use client";
import { useState } from "react";
import type { RecordResponse } from "../lib/record-response";
import { makeReply, parseResponse, replyStates, type ReplyItem, type ReplyState } from "../lib/response-reply";
import { sha256 } from "../lib/portable-record";

export function ResponseReplyEditor({digest, targetRefs}: {digest:string;targetRefs:string[]}) {
  const [response,setResponse]=useState<RecordResponse|null>(null);
  const [responseDigest,setResponseDigest]=useState("");
  const [items,setItems]=useState<ReplyItem[]>([]);
  const [author,setAuthor]=useState("");
  const [revision,setRevision]=useState("");
  const [output,setOutput]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function open(file:File){
    setBusy(true);setResponse(null);setOutput("");setError("");setItems([]);setRevision("");setAuthor("");
    try {
      if(file.size>1024*1024)throw new Error("Choose a response smaller than 1 MB.");
      const raw=await file.text(), parsed=parseResponse(JSON.parse(raw),digest,targetRefs);
      setResponseDigest(await sha256(raw));
      setItems(parsed.items.map(i=>({contribution_id:i.id,status:"investigating",explanation:""})));
      setResponse(parsed);
    }catch(e){setError(e instanceof Error?e.message:"Could not open response.");}finally{setBusy(false);}
  }
  function change(index:number,patch:Partial<ReplyItem>){
    setItems(previous=>previous.map((i,n)=>n===index?{...i,...patch}:i));setOutput("");
  }
  function prepare(){
    if(!response)return;
    try{setOutput(JSON.stringify(makeReply(response,responseDigest,author,items,revision.trim().toLowerCase()),null,2));setError("");}
    catch(e){setError(e instanceof Error?e.message:"Could not prepare reply.");}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([output],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="crux-reply.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section style={{borderTop:"1px solid currentColor",paddingTop:24,display:"grid",gap:12}}>
    <div className="eyebrow">Accountability in dialogue</div><h2>Address a response</h2>
    <p>Open a response to this exact disclosure. Reply to each contribution without altering the original. Files stay in your browser. Nothing is sent automatically.</p>
    <label>Response JSON<input type="file" accept=".json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void open(f);}} /></label>
    {busy&&<p role="status">Reading response…</p>}
    {error&&<p role="alert">{error}</p>}
    {response&&<>
      <p>Response from {response.author||"an unnamed contributor"} (self-declared), dated {response.created_at}. Target fingerprint matches this disclosure. Identity is not verified.</p>
      <label>Replying as (optional)<input maxLength={200} value={author} onChange={e=>{setAuthor(e.target.value);setOutput("");}} /></label>
      {response.items.map((i,n)=><article key={i.id} style={{borderTop:"1px solid currentColor",paddingTop:12,display:"grid",gap:8}}>
        <strong>{i.kind} · {i.target_ref||"Whole record"}</strong><p style={{whiteSpace:"pre-wrap"}}>{i.text}</p>
        <label>Status<select value={items[n]?.status??"investigating"} onChange={e=>change(n,{status:e.target.value as ReplyState})}>{replyStates.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Explanation<textarea rows={4} maxLength={4000} value={items[n]?.explanation??""} onChange={e=>change(n,{explanation:e.target.value})} style={{width:"100%",display:"block"}} /></label>
      </article>)}
      <label>Revised disclosure fingerprint (optional)<input value={revision} maxLength={64} onChange={e=>{setRevision(e.target.value);setOutput("");}} style={{width:"100%",display:"block"}} /></label>
      <p>This is a declared link to a separately created revision, not proof of its contents or publication. Do not include personal or sensitive information in your reply.</p>
      <button className="btn primary" disabled={items.some(i=>!i.explanation.trim())} onClick={prepare}>Prepare reply</button>
      {output&&<><p>Review the unsigned reply before sharing.</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{output}</pre><button className="btn" onClick={download}>Download reply JSON</button></>}
    </>}
  </section>;
}
