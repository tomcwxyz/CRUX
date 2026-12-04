import type { CruxDisclosureBundle } from "@crux/formats";

export const sha256 = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), b=>b.toString(16).padStart(2,"0")).join("");

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
const list = (items: string[], empty: string) => items.length ? "<ul>"+items.map(i=>"<li>"+i+"</li>").join("")+"</ul>" : "<p>"+escape(empty)+"</p>";
export async function portableRecord(record: CruxDisclosureBundle) {
  const json = JSON.stringify(record, null, 2);
  const hash = await sha256(json);
  const title = record.ai_uses.map(u=>u.name).join(" / ") || "AI use record";
  const sections = [
    ["Where AI is involved", list(record.ai_uses.map(u=>"<strong>"+escape(u.name)+"</strong> — "+escape(u.public_summary ?? "No public summary supplied")), "No AI use disclosed.")],
    ["AI tools and models (declared)", list(record.system_versions.flatMap(v=>v.components.filter(c=>c.kind==="application"||c.kind==="model").map(c=>escape(c.name)+(c.kind==="model"?" — "+escape(c.model_identifier?.status==="known"?c.model_identifier.value:"Exact model not disclosed"):" — application")+" (version "+escape(v.version)+")")), "No tool or model details disclosed.")],
    ["Who has authority", list(record.system_versions.flatMap(v=>v.decisions.map(d=>escape(d.name)+" — authority: "+escape(d.authority)+" (system version "+escape(v.version)+")")), "No decision authority disclosed.")],
    ["SAYS · Declarations", list(record.claims.map(c=>escape(c.statement)+" <small>"+escape(c.id)+" · "+escape(c.status)+"</small>"), "No declarations disclosed.")],
    ["SHOWS · Evidence", list(record.evidence.map(e=>escape(e.summary)+" <small>"+escape(e.id)+" · "+escape(e.kind)+"</small>"), "No evidence disclosed.") + list(record.claim_evidence_links.map(l=>escape(l.claim_ref)+" — "+escape(l.relationship)+" — "+escape(l.evidence_ref)), "No claim-to-evidence links disclosed.")],
    ["HAPPENED · Particular cases", list(record.trace_views.map(v=>"<pre>"+escape(JSON.stringify(v,null,2))+"</pre>"), "No particular case disclosed. This does not mean none occurred.")],
    ["UNKNOWN · Limits and gaps", list([...record.evidence.flatMap(e=>e.limitations.map(l=>escape(l))), ...record.claims.filter(c=>!record.claim_evidence_links.some(l=>l.claim_ref===c.id)).map(c=>escape(c.statement)+" — no linked evidence disclosed.")], "No explicit limitations disclosed. This is not proof of completeness.")],
  ];
  const html = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escape(title)+' — CRUX</title><style>body{margin:0;background:#f8f6ef;color:#24352f;font:17px/1.6 system-ui}main{max-width:780px;margin:auto;padding:40px 24px}h1,h2{font-family:Georgia,serif;line-height:1.2}h1{font-size:clamp(32px,6vw,56px)}section{border-top:1px solid #b9c2b8;padding:18px 0}small{display:block;color:#52645b;overflow-wrap:anywhere}pre,code{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}li{margin:8px 0}@media print{body{background:white}main{padding:0}details{display:none}section{break-inside:avoid}}</style></head><body><main><p>CRUX / PORTABLE ACCOUNTABILITY RECORD</p><h1>'+escape(title)+'</h1><p>'+escape(record.organisations.map(o=>o.name).join(" / "))+'</p><p>Disclosure: '+escape(record.disclosure_level)+' · Snapshot: '+escape(record.generated_at)+'</p><p>This is a disclosed account, not a certification. Missing information may be withheld or unknown. Review before onward sharing.</p>'+sections.map(([h,b])=>"<section><h2>"+escape(h)+"</h2>"+b+"</section>").join("")+'<section><h2>Provenance</h2><p>Unsigned export. SHA-256 of the exact UTF-8 JSON payload below. A matching digest checks consistency only, not authorship or truth.</p><code id="crux-digest">'+hash+'</code><details><summary>Machine-readable disclosure</summary><pre id="crux-payload">'+escape(json)+'</pre></details></section><footer>Open offline. Print to PDF using your browser. No external assets or network requests.</footer></main></body></html>';
  return {html,json,hash};
}
