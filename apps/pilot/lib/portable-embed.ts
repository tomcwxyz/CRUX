import type { CruxDisclosureBundle } from "@crux/formats";
import { portableRecord } from "./portable-record";
import { portableOverview,portableEvidence } from "./portable-presentation";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));

export async function portableEmbed(record: CruxDisclosureBundle) {
  if (record.disclosure_level !== "public") throw new Error("Only public disclosures can be embedded.");
  const {hash, json} = await portableRecord(record);
  const items=(values:string[], fallback:string)=>values.length?"<ul>"+values.map(v=>"<li>"+escape(v)+"</li>").join("")+"</ul>":"<p>"+escape(fallback)+"</p>";
  const tools=record.system_versions.flatMap(v=>v.components.filter(c=>c.kind==="model"||c.kind==="application").map(c=>c.name+(c.model_identifier?.status==="known"?" — "+c.model_identifier.value:"")));
  const fragment='<article aria-label="AI transparency disclosure" style="border:1px solid #cdd3cc;border-radius:18px;padding:clamp(14px,3vw,28px);max-width:100%;background:#fbfcf9;color:#17211d;font:15px/1.55 system-ui,sans-serif;overflow-wrap:anywhere"><small style="font:700 11px system-ui,sans-serif;color:#4f5853;letter-spacing:0">AI TRANSPARENCY · CRUX</small>'+(portableOverview(record,true)||"<p>No public AI use disclosed.</p>")+'<details><summary>How AI is used</summary><h3>Tools and models</h3>'+items(tools,"No details disclosed.")+portableEvidence(record,true)+'<h3>HAPPENED · Cases</h3><p>'+escape(record.trace_views.length?record.trace_views.length+" case view(s) disclosed in the accompanying full record.":"No particular case disclosed.")+'</p><p><small>Snapshot: '+escape(record.generated_at)+' · Unsigned disclosure, not a certification.</small></p><details><summary>Record fingerprint</summary><code>'+hash+'</code></details></details><p><small>CRUX · Portable AI accountability record</small></p></article>';
  return {fragment, json, hash};
}
