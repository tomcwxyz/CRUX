"use client";
import Link from "next/link";
import { useState } from "react";
import { ResponseReplyEditor } from "../../components/response-reply";
import { RecordResponseEditor } from "../../components/record-response";
import { sha256 } from "../../lib/portable-record";

type Row = Record<string, unknown>;
const rows = (v: unknown): Row[] => Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === "object" && !Array.isArray(x)) : [];
const str = (v: unknown) => typeof v === "string" ? v : "";
const limit = 5 * 1024 * 1024;
export default function ReadPage() {
  const [record, setRecord] = useState<Row | null>(null);
  const [digest, setDigest] = useState("");
  const [expected, setExpected] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function open(file: File) {
    setRecord(null); setDigest(""); setExpected(""); setError(""); setBusy(true);
    try {
      if (file.size > limit) throw new Error("Choose a record smaller than 5 MB.");
      let payload = await file.text();
      let declared = "";
      // Extract only the exact escaped payload emitted by CRUX. Never parse or mount imported HTML.
      if (payload.trimStart().startsWith("<")) {
        const p = payload.match(/<pre id="crux-payload">([\s\S]*?)<\/pre>/);
        const h = payload.match(/<code id="crux-digest">([a-f0-9]{64})<\/code>/);
        if (!p || !h) throw new Error("This HTML does not contain a supported CRUX payload and fingerprint.");
        const entities: Record<string,string> = {"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'"};
        payload = p[1]!.replace(/&(?:amp|lt|gt|quot|#39);/g, m => entities[m] ?? m);
        declared = h[1]!;
      }
      const data: unknown = JSON.parse(payload);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Not a CRUX disclosure.");
      const r = data as Row;
      if (r.format !== "crux-disclosure/0.1" || r.source_format !== "crux-bundle/0.1") throw new Error("Open a CRUX disclosure, not a private working bundle.");
      if (!["public","affected_party","trusted","internal"].includes(str(r.disclosure_level))) throw new Error("Unrecognised disclosure level.");
      for (const key of ["organisations","ai_uses","systems","system_versions","claims","evidence","claim_evidence_links","trace_views","observations"]) {
        if (!Array.isArray(r[key]) || rows(r[key]).length !== (r[key] as unknown[]).length) throw new Error("Invalid collection: "+key);
      }
      setDigest(await sha256(payload)); setExpected(declared); setRecord(r);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read this file."); }
    finally { setBusy(false); }
  }
  const claims = rows(record?.claims), evidence = rows(record?.evidence), links = rows(record?.claim_evidence_links);
  const questions = claims.filter(c => !links.some(l => l.claim_ref === c.id && evidence.some(e => e.id === l.evidence_ref))).map(c => "What evidence supports or challenges: "+str(c.statement));
  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">CRUX</Link><Link className="btn ghost" href="/records">Your records</Link></header>
    <section style={{maxWidth:800,margin:"3rem auto"}}>
      <div className="eyebrow">Independent inspection</div><h1>Open a CRUX record.</h1>
      <p>Read a disclosure without creating an account or adding it to your working records. Files stay in this browser.</p>
      <label>Choose a CRUX HTML or disclosure JSON file <input type="file" accept=".html,.json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void open(f);}} /></label>
      {busy && <p role="status">Reading record…</p>}{error && <p role="alert">{error}</p>}
      {record && <article style={{display:"grid",gap:20,marginTop:32}}>
        <h2>{rows(record.ai_uses).map(u=>str(u.name)).join(" / ") || "AI use record"}</h2>
        <p>{rows(record.organisations).map(o=>str(o.name)).join(" / ")} · {str(record.disclosure_level)} · {str(record.generated_at)}</p>
        <section><h3>Provenance</h3><label>Expected SHA-256 (from the file or a separately trusted source)<input style={{display:"block",width:"100%"}} value={expected} onChange={e=>setExpected(e.target.value)} /></label>
          <p style={{overflowWrap:"anywhere"}}>Computed: {digest}</p>
          <p role="status">{!expected ? "No expected fingerprint provided." : expected.trim().toLowerCase()===digest ? "Payload fingerprint matches." : "Fingerprint does not match."}</p>
          <p>Unsigned. A match does not establish authorship, truth, disclosure safety or integrity of the surrounding HTML. Basic structure checked; not full schema validation.</p></section>
        <section><h3>Where AI is involved</h3>{rows(record.ai_uses).map((u,i)=><p key={i}><strong>{str(u.name)}</strong> — {str(u.public_summary)||"No public summary supplied."}</p>)}</section>
        <section><h3>Who has authority</h3>{rows(record.system_versions).flatMap(v=>rows(v.decisions).map((d,i)=><p key={str(v.id)+i}>{str(d.name)} — {str(d.authority)} (version {str(v.version)})</p>))}</section>
        <section><h3>SAYS</h3>{claims.length?claims.map((c,i)=><p key={i}>{str(c.statement)}</p>):<p>No declarations disclosed.</p>}</section>
        <section><h3>SHOWS</h3>{evidence.length?evidence.map((e,i)=><div key={i}><p>{str(e.summary)}</p><small>{str(e.kind)} · {str(e.id)}</small></div>):<p>No evidence disclosed.</p>}{links.map((l,i)=><p key={i}>{str(l.claim_ref)} — {str(l.relationship)} — {str(l.evidence_ref)}</p>)}</section>
        <section><h3>HAPPENED</h3><p>{rows(record.trace_views).length} disclosed case views; {rows(record.observations).length} observation records. These are not proof of all behaviour.</p></section>
        <section><h3>UNKNOWN · Questions worth asking</h3>{questions.map((q,i)=><p key={i}>{q}</p>)}{evidence.flatMap(e=>Array.isArray(e.limitations)?e.limitations.filter(x=>typeof x==="string"):[]).map((l,i)=><p key={i}>{l}</p>)}<p>What is missing, withheld or out of date? Who can answer further questions?</p></section>
        <RecordResponseEditor key={digest} digest={digest} targets={[...claims.map(c=>({id:str(c.id),label:"Declaration: "+str(c.statement)})),...evidence.map(e=>({id:str(e.id),label:"Evidence: "+str(e.summary)})),...rows(record.system_versions).map(v=>({id:str(v.id),label:"System version: "+str(v.version)}))].filter(t=>t.id)} />
        <ResponseReplyEditor key={"reply-"+digest} digest={digest} targetRefs={[...claims,...evidence,...rows(record.system_versions)].map(t=>str(t.id)).filter(Boolean)} />
        <details><summary>Inspect original disclosure data</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(record,null,2)}</pre></details>
      </article>}
    </section>
  </main>;
}
