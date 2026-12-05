"use client";
import {useState} from "react";
import {portableBundleSchema,validateBundleReferences,type CruxPortableBundle} from "@crux/formats";

export function DeclaredPracticeEditor({bundle,onChange,mode="both"}:{bundle:CruxPortableBundle;onChange:(b:CruxPortableBundle)=>void;mode?:"both"|"practice"|"tools"}){
 const [practice,setPractice]=useState("");
 const [tool,setTool]=useState("");
 const [model,setModel]=useState("");
 const [error,setError]=useState("");
 const system=bundle.systems.find(s=>bundle.ai_uses[0]?.system_refs.includes(s.id));
 const version=bundle.system_versions.find(v=>v.id===system?.current_version_ref);
 if(!version)return null;
 const commit=(edit:(next:CruxPortableBundle,v:NonNullable<typeof version>)=>void)=>{
  try{
   const next=structuredClone(bundle),v=next.system_versions.find(x=>x.id===version.id)!;
   edit(next,v);
   const parsed=portableBundleSchema.parse(next);
   if(!validateBundleReferences(parsed).valid)throw new Error("The change would leave broken references.");
   onChange(parsed);setError("");
   return true;
  }catch(e){setError(e instanceof Error?e.message:"Could not update record.");return false;}
 };
 return <section style={{display:"grid",gap:12,paddingTop:12}}>
  {mode!=="tools" && <>
  <label htmlFor="practice">Working practice</label>
  <textarea id="practice" className="textarea" rows={3} maxLength={2000} value={practice} onChange={e=>setPractice(e.target.value)} placeholder="For example: Every blog is written and checked by a person."/>
  <button className="btn" disabled={!practice.trim()} onClick={()=>{if(commit((n,v)=>{n.claims.push({schema_version:"0.1",id:"claim:practice-"+crypto.randomUUID(),type:"descriptive",statement:practice.trim(),applies_to:[{kind:"system_version",ref:v.id}],status:"active",disclosure:"internal",created_at:new Date().toISOString()});}))setPractice("");}}>Add declaration</button>
  </>}
  {mode!=="practice" && <>
  {version.components.filter(c=>c.kind==="application"||c.kind==="model").map(c=><p key={c.id}>{c.name}{c.model_identifier?.status==="known"?" · "+c.model_identifier.value:c.kind==="model"?" · Model unknown":""}</p>)}
  <label htmlFor="tool-name">Application or tool</label><input id="tool-name" className="input" maxLength={240} value={tool} onChange={e=>setTool(e.target.value)} placeholder="ChatGPT, Claude, etc."/>
  <label htmlFor="tool-model">Exact model (optional)</label><input id="tool-model" className="input" maxLength={500} value={model} onChange={e=>setModel(e.target.value)} placeholder="Leave blank if you don't know"/>
  <button className="btn" disabled={!tool.trim()&&!model.trim()} onClick={()=>{if(commit((_n,v)=>{
   const id=crypto.randomUUID(),disclosure="internal" as const;
   if(tool.trim())v.components.push({id:"component:tool-"+id,kind:"application",name:tool.trim(),externally_provided:true,disclosure,external_refs:[]});
   if(model.trim()){const unknown=v.components.find(c=>c.kind==="model"&&c.model_identifier?.status==="unknown");if(unknown){unknown.model_identifier={status:"known",value:model.trim()};if(tool.trim())unknown.name=tool.trim();}else v.components.push({id:"component:model-"+id,kind:"model",name:tool.trim()||"AI model",model_identifier:{status:"known",value:model.trim()},externally_provided:true,disclosure,external_refs:[]});}
  })){setTool("");setModel("");}}}>Add tool or model</button>
  </>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
