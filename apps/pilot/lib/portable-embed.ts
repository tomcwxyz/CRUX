import type { CruxDisclosureBundle } from "@crux/formats";
import { portableRecord } from "./portable-record";
import { portableOverview } from "./portable-presentation";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));

export async function portableEmbed(record: CruxDisclosureBundle) {
  if (record.disclosure_level !== "public") throw new Error("Only public disclosures can be embedded.");
  const {hash, json} = await portableRecord(record);
  const items=(values:string[], fallback:string)=>values.length?"<ul>"+values.map(v=>"<li>"+escape(v)+"</li>").join("")+"</ul>":"<p>"+escape(fallback)+"</p>";
  const tools=record.system_versions.flatMap(v=>v.components.filter(c=>c.kind==="model"||c.kind==="application").map(c=>c.name+(c.model_identifier?.status==="known"?" — "+c.model_identifier.value:"")));
  const unknowns=[...record.evidence.flatMap(e=>e.limitations),...record.claims.filter(c=>!record.claim_evidence_links.some(l=>l.claim_ref===c.id)).map(c=>c.statement+" — no linked evidence disclosed.")];
  const fragment='<article aria-label="AI transparency disclosure" style="border:1px solid #d7d0c4;border-radius:18px;padding:clamp(14px,3vw,28px);max-width:100%;background:#fffefa;color:#20231f;font:15px/1.55 Arial,sans-serif;overflow-wrap:anywhere"><small style="font:700 11px Arial,sans-serif;color:#40584a;letter-spacing:.1em">AI TRANSPARENCY · CRUX</small>'+(portableOverview(record,true)||"<p>No public AI use disclosed.</p>")+'<details><summary>How AI is used</summary><h3>Tools and models</h3>'+items(tools,"No details disclosed.")+'<h3>SAYS · Declarations</h3>'+items(record.claims.map(c=>c.statement),"No declarations disclosed.")+'<h3>SHOWS · Evidence</h3>'+items(record.evidence.map(e=>e.summary),"No evidence disclosed.")+'<h3>HAPPENED · Cases</h3><p>'+escape(record.trace_views.length?record.trace_views.length+" case view(s) disclosed in the accompanying full record.":"No particular case disclosed.")+'</p><h3>UNKNOWN · Limits</h3>'+items(unknowns,"No explicit limitations disclosed. This is not proof of completeness.")+'<p><small>Snapshot: '+escape(record.generated_at)+' · Unsigned disclosure, not a certification.</small></p><details><summary>Record fingerprint</summary><code>'+hash+'</code></details></details><p><small>CRUX · Portable AI accountability record</small></p></article>';
  return {fragment, json, hash};
}
