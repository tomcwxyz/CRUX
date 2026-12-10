export const categories={
 inference:"Model calls or AI provider configuration",
 prompt:"Prompts, tools or model instructions",
 data:"Data collection, disclosure or retention",
 authority:"Approval, permissions or decision authority",
 dependency:"Dependencies or build configuration"
} as const;
export type Category=keyof typeof categories;
export type ChangedFile={filename:string;previous_filename?:string;status:string;additions:number;deletions:number;patch?:string};
export type FileReview={path:string;status:string;categories:{category:Category;added:number;removed:number}[];incomplete:boolean};
export type Comparison={repository:string;from:string;to:string;relationship:string;scope:string;files_returned:number;files_reviewed:number;outside_scope:number;incomplete_files:number;limited:boolean;items:FileReview[];limitations:string[]};
const rules:Record<Category,RegExp>={
 inference:/\b(?:generateText|generateObject|streamText|chat\.completions|responses\.create|messages\.create|openai|anthropic|mistral|gemini|ollama|model(?:_id|_name|Id|Name)?\s*[:=]|AI_MODEL|LLM_PROVIDER)\b/i,
 prompt:/\b(?:systemPrompt|system_prompt|prompt|toolChoice|tool_choice|function_call|system\s*:)\b/i,
 data:/\b(?:personal.data|submissions?|redact\w*|anonymi[sz]\w*|retention|consent|dataRows|dataText|encrypt\w*|deleteAfter|privacy|sensitive|messages\s*:|input\s*:)\b/i,
 authority:/\b(?:approv\w*|human.review|sign.off|authori[sz]\w*|permissions?|canEdit|moderation|reviewRequired|requireAuth|decisionAuthority|role\s*:)\b/i,
 dependency:/\b(?:dependencies|devDependencies|package-lock|pnpm|yarn|requirements|pyproject)\b/i
};
export function validScope(s:string){return s.length<=200&&(!s||s.split("/").every(x=>x&&x!=="."&&x!==".."&&/^[a-zA-Z0-9._-]+$/.test(x)));}
export function reviewChanges(files:ChangedFile[],scope:string,relationship:string){
 const inScope=(path:string)=>!scope||path===scope||path.startsWith(scope+"/");
 const selected=files.filter(f=>inScope(f.filename)||!!f.previous_filename&&inScope(f.previous_filename));
 const items:FileReview[]=selected.map(f=>{
  const counts:FileReview["categories"]=[];
  const patch=f.patch??"";
  const lines=patch.slice(0,100000).split("\n");
  const plus=lines.filter(l=>l.startsWith("+")&&!l.startsWith("+++")).map(l=>l.slice(1)),minus=lines.filter(l=>l.startsWith("-")&&!l.startsWith("---")).map(l=>l.slice(1));
  for(const [category,pattern] of Object.entries(rules) as [Category,RegExp][]){
   const added=plus.filter(l=>pattern.test(l.replace(/([a-z0-9])([A-Z])/g,"$1 $2"))||pattern.test(l)).length,removed=minus.filter(l=>pattern.test(l.replace(/([a-z0-9])([A-Z])/g,"$1 $2"))||pattern.test(l)).length;
   if(added||removed)counts.push({category,added,removed});
  }
  if(/(?:^|\/)(?:package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|requirements[^/]*\.txt|pyproject\.toml)$/.test(f.filename)&&!counts.some(c=>c.category==="dependency"))counts.push({category:"dependency",added:0,removed:0});
  const incomplete=(!f.patch&&(f.additions>0||f.deletions>0))||patch.length>100000||plus.length<f.additions||minus.length<f.deletions;
  return {path:f.filename,status:f.status,categories:counts,incomplete};
 });
 const limitations=["Static lexical change indicators only. They can miss indirect changes, detect comments or tests, and do not establish whether a safeguard was removed or AI actually ran.","GitHub comparison is limited to 300 changed files. Missing or truncated patches cannot be assessed. Nothing is published automatically."];
 if(scope)limitations.push("Only the selected path scope is considered; shared code outside it may affect the application.");
 if(!["ahead","identical"].includes(relationship))limitations.push("Commits are not in a simple forward relationship. The provider comparison may omit differences on the earlier branch; investigate rollback or divergence separately.");
 const limited=files.length>=300||items.some(x=>x.incomplete)||!["ahead","identical"].includes(relationship);
 return {scope,relationship,files_returned:files.length,files_reviewed:items.length,outside_scope:files.length-items.length,incomplete_files:items.filter(x=>x.incomplete).length,limited,items,limitations};
}
