import {rows,str,type Row} from "./read-disclosure";
const collections=["organisations","ai_uses","systems","system_versions","claims","evidence","claim_evidence_links","trace_views","observations","evaluation_definitions","evaluation_runs","evaluation_cases"];
function stable(v:unknown):string {
 if(Array.isArray(v))return "["+v.map(stable).join(",")+"]";
 if(v!==null&&typeof v==="object")return "{"+Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,x])=>JSON.stringify(k)+":"+stable(x)).join(",")+"}";
 return JSON.stringify(v)??"null";
}
export type Change={collection:string;ref:string;kind:"added"|"removed"|"changed";before?:Row;after?:Row};
export function compareDisclosures(before:Row,after:Row):Change[]{
 if(before.disclosure_level!==after.disclosure_level)throw new Error("Compare records with the same disclosure level.");
 const changes:Change[]=[];
 for(const collection of collections){
  function index(record:Row){
   const result=new Map<string,Row>();
   for(const row of rows(record[collection])){
    const key=str(row.id)|| (collection==="claim_evidence_links"?stable([row.claim_ref,row.evidence_ref,row.relationship]):stable(row));
    if(result.has(key))throw new Error("Duplicate entry in "+collection);
    result.set(key,row);
   }
   return result;
  }
  const a=index(before),b=index(after);
  for(const [ref,row] of a){
   const next=b.get(ref);
   if(!next)changes.push({collection,ref,kind:"removed",before:row});
   else if(stable(row)!==stable(next))changes.push({collection,ref,kind:"changed",before:row,after:next});
  }
  for(const [ref,row] of b)if(!a.has(ref))changes.push({collection,ref,kind:"added",after:row});
 }
 return changes;
}
