import type { DiscoveryCandidate, DiscoveryReport } from "@crux/schemas";

/** Technical summary only. Never infer organisational intent, human authority or affected people. */
export function discoveryPrefill(report: DiscoveryReport, candidate: DiscoveryCandidate) {
  const signals = report.signals.filter(s => candidate.signal_refs.includes(s.id));
  const calls = signals.filter(s => s.kind === "model_call" && s.scope_hint !== "shared");
  const paths = [...new Set(calls.flatMap(s => s.evidence.map(e => e.path).filter((p): p is string => Boolean(p))))];
  const technologies = [...new Set(calls.map(s=>s.technology || s.label))];
  const hints = [...new Set(calls.map(s=>s.workflow_hint).filter(Boolean))];
  const toolLoop = signals.some(s=>s.label==="Model requests tools and receives tool results");
  const composition = signals.some(s=>s.label==="Answer composition boundary");
  const purpose = toolLoop ? `The ${candidate.name} workflow uses ${technologies.join(", ") || "an AI model"} to request application tools and receive their results${composition ? ", then compose an answer" : ""}.` : calls.length
    ? "AI is used in the " + (hints.length ? hints.join(", ") : candidate.name) + " workflow via " + technologies.join(", ") + "."
    : "";
  const models = signals.filter(s=>s.kind==="provider_configuration" && s.scope_hint==="use" && s.label.startsWith("Configured model: ")).map(s=>({name:s.label.slice("Configured model: ".length),sources:s.evidence.map(e=>({path:e.path,line:e.line}))}));
  return { purpose, paths, technologies, models };
}

/** Preserve the source scan as private, inconclusive evidence alongside the human-confirmed purpose. */
import { portableBundleFromDiscoveryDeclaration, portableBundleSchema, validateBundleReferences } from "@crux/formats";
import type { DiscoveryDeclaration } from "@crux/core";
export function buildDiscoveredRecord(report:DiscoveryReport,candidate:DiscoveryCandidate,declaration:DiscoveryDeclaration){
 const bundle=portableBundleFromDiscoveryDeclaration(declaration);
 const use=bundle.ai_uses[0]!,version=bundle.system_versions[0]!;
 const summary=discoveryPrefill(report,candidate);
 use.public_summary=use.purpose;
 bundle.systems[0]!.description=use.purpose;
 const target={kind:"system_version" as const,ref:version.id};
 bundle.claims.push({schema_version:"0.1",id:"claim:confirmed-purpose",type:"descriptive",statement:use.purpose,applies_to:[target],status:"active",disclosure:"internal",created_at:bundle.generated_at});
 summary.technologies.forEach((name,index)=>version.components.push({id:"component:discovered-provider-"+(index+1),kind:"application",name,externally_provided:true,disclosure:"internal",external_refs:[]}));
 summary.models.forEach((model,index)=>{
 const component={id:"component:configured-model-"+(index+1),kind:"model" as const,name:"Configured model (source scan)",model_identifier:{status:"known" as const,value:model.name},externally_provided:true,disclosure:"internal" as const,external_refs:[]};
 if(index===0){const existing=version.components[0];if(existing){existing.name=component.name;existing.model_identifier=component.model_identifier;}else version.components.push(component);}else version.components.push(component);
 });
 const signals=report.signals.filter(s=>candidate.signal_refs.includes(s.id));
 signals.forEach((signal,index)=>{
 const id="evidence:discovery-"+(index+1);
 const locations=signal.evidence.map(e=>[e.path,e.line?"line "+e.line:""].filter(Boolean).join(": ")).filter(Boolean);
 bundle.evidence.push({schema_version:"0.1",id,kind:"system_configuration",title:signal.label.slice(0,240),summary:(signal.label+(locations.length?" — "+locations.join("; "):"")).slice(0,4000),source:{kind:"external_tool",producer:{name:"CRUX repository discovery"}},targets:[target],freshness:{observed_at:report.generated_at},limitations:["Static source scan. This does not establish runtime behaviour or organisational intent.",...signal.evidence.map(e=>e.detail.slice(0,2000))],external_refs:[],disclosure:"internal"});
 bundle.evidence_links.push({schema_version:"0.1",id:"evidence-link:discovery-"+(index+1),claim_ref:"claim:confirmed-purpose",evidence_ref:id,relationship:"inconclusive",created_at:bundle.generated_at});
 });
 const parsed=portableBundleSchema.parse(bundle);
 if(!validateBundleReferences(parsed).valid)throw new Error("Discovered record has invalid references.");
 return parsed;
}
