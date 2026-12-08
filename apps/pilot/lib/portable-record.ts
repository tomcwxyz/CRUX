import type { CruxDisclosureBundle } from "@crux/formats";
import {portableOverview,portableStyles} from "./portable-presentation";

export const sha256 = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), b=>b.toString(16).padStart(2,"0")).join("");

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
const list = (items: string[], empty: string) => items.length ? "<ul>"+items.map(i=>"<li>"+i+"</li>").join("")+"</ul>" : "<p>"+escape(empty)+"</p>";
export async function portableRecord(record: CruxDisclosureBundle) {
  const json = JSON.stringify(record, null, 2);
  const hash = await sha256(json);
  const title = record.ai_uses.map(u=>u.name).join(" / ") || "AI use record";
  const sections = [
    ["AI tools and models (declared)", list(record.system_versions.flatMap(v=>v.components.filter(c=>c.kind==="application"||c.kind==="model").map(c=>escape(c.name)+(c.kind==="model"?" — "+escape(c.model_identifier?.status==="known"?c.model_identifier.value:"Exact model not disclosed"):" — application")+" (version "+escape(v.version)+")")), "No tool or model details disclosed.")],
    ["Who has authority", list(record.system_versions.flatMap(v=>[...v.decisions.map(d=>escape(d.name)+" — authority: "+escape(d.authority)), ...v.human_roles.map(h=>"<strong>"+escape(h.name)+"</strong> — "+escape(h.responsibilities.join(" ")))]), "No formal decision authority or human role disclosed.")],
    ["SAYS · Declarations", list(record.claims.map(c=>escape(c.statement)), "No declarations disclosed.")],
    ["SHOWS · Evidence", list(record.evidence.map(e=>escape(e.summary)+" <small>"+escape(e.kind.replaceAll("_"," "))+"</small>"+e.limitations.map(l=>"<small>"+escape(l)+"</small>").join("")), "No evidence disclosed.") + list(record.claim_evidence_links.map(l=>escape(record.claims.find(c=>c.id===l.claim_ref)?.statement ?? "Disclosed declaration")+" — "+escape(l.relationship)+" — "+escape(record.evidence.find(e=>e.id===l.evidence_ref)?.summary ?? "Disclosed evidence")), "No links between declarations and evidence disclosed.")],
    ["HAPPENED · Particular cases", list(record.trace_views.map(v=>"<pre>"+escape(JSON.stringify(v,null,2))+"</pre>"), "No particular case disclosed. This does not mean none occurred.")],
    ["UNKNOWN · Limits and gaps", list([...record.evidence.flatMap(e=>e.limitations.map(l=>escape(l))), ...record.claims.filter(c=>!record.claim_evidence_links.some(l=>l.claim_ref===c.id)).map(c=>escape(c.statement)+" — no linked evidence disclosed.")], "No explicit limitations disclosed. This is not proof of completeness.")],
  ];
  const html = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escape(title)+' — CRUX</title><style>'+portableStyles+'</style></head><body><main><p class="crux-brand">CRUX <small>PORTABLE ACCOUNTABILITY RECORD</small></p><article class="crux-paper">'+(record.ai_uses.length?portableOverview(record):'<h1>'+escape(title)+'</h1><p>No AI use disclosed.</p>')+'<p>'+escape(record.organisations.map(o=>o.name).join(" / "))+'</p><p>Disclosure: '+escape(record.disclosure_level)+' · Snapshot: '+escape(record.generated_at)+'</p><p>This is a disclosed account, not a certification. Missing information may be withheld or unknown. Review before onward sharing.</p>'+sections.map(([h,b])=>"<section><h2>"+escape(h)+"</h2>"+b+"</section>").join("")+'<section><h2>Provenance</h2><p>Unsigned export. SHA-256 of the exact UTF-8 JSON payload below. A matching digest checks consistency only, not authorship or truth.</p><code id="crux-digest">'+hash+'</code><details><summary>Machine-readable disclosure</summary><pre id="crux-payload">'+escape(json)+'</pre></details></section><footer>Open offline. Print to PDF using your browser. No external assets or network requests.</footer></article></main></body></html>';
  return {html,json,hash};
}
