import type {DiscoveryReport} from "@crux/schemas";
import {parseDeclaration,type Production} from "./declaration";
import {emptyDetail} from "./living-record";
export const operationTypes={unknown:"Not established",human:"Human activity",conventional:"Conventional software / algorithms",inference:"AI inference",external_assistant:"External AI assistant / MCP",mixed:"Mixed human, software and AI"} as const;
export type OperationType=keyof typeof operationTypes;
export type Feature={name:string;type:OperationType;notes:string};
export type ApplicationInput={title:string;creator:string;url:string;scope:string;production:Production;development:string;features:Feature[];commit:string;coverage:string;includeCoverage:boolean};
export function possibleBoundaries(report:DiscoveryReport):Feature[]{
 const names=[...new Set(report.signals.filter(s=>s.kind==="model_call"&&s.scope_hint!=="shared").map(s=>s.workflow_hint||s.label))].filter(Boolean).slice(0,12);
 return names.map(name=>({name:name.slice(0,150),type:"unknown",notes:"Possible model-call boundary in inspected source; confirm whether it is used, enabled and where it operates."}));
}
export function buildApplicationDraft(input:ApplicationInput,id:string,createdAt:string){
 if(!input.development.trim())throw new Error("Describe the development process, or explicitly state what is unknown.");
 if(!input.features.length||input.features.length>30||input.features.some(x=>!x.name.trim()||!x.notes.trim()||!Object.hasOwn(operationTypes,x.type)))throw new Error("Describe each feature and its limits. Unknown is an acceptable answer.");
 const explanation=["HOW THE SOFTWARE WAS BUILT",input.development.trim(),"HOW THE SOFTWARE OPERATES",...input.features.map(f=>f.name.trim()+" — "+operationTypes[f.type]+". "+f.notes.trim()),"LIMITATIONS","Static source inspection does not establish actual deployment configuration, invocation frequency, complete absence of AI, or the development process."].join("\n\n");
 return parseDeclaration({format:"crux-declaration/0.2",disclosure_level:"public",subject:{id,title:input.title.trim(),kind:"software",url:input.url.trim(),version:input.includeCoverage?input.commit:"",sha256:""},creator:input.creator.trim(),production:input.production,scope:input.scope.trim(),explanation,evidence:input.includeCoverage&&input.coverage?[input.coverage]:[],created_at:createdAt,detail:emptyDetail()});
}
