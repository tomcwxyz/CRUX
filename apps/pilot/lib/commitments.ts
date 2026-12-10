/** Metadata-only deterministic checks. A producer reports counts, not personal data or raw events. */
export const checkTypes=["human_approval","allowed_model","required_step"] as const;
export type CheckType=typeof checkTypes[number];
export const checkLabels:Record<CheckType,string>={human_approval:"Human approval recorded",allowed_model:"Allowed model used",required_step:"Required step recorded"};
export type CheckConfig={claim_id:string;type:CheckType;label:string;interval_hours:number};
export type CheckReport={report_id:string;window_start:string;window_end:string;total:number;matched:number;unknown:number};
export type CheckStatus="not_reported"|"overdue"|"exception"|"inconclusive"|"observed"|"disabled";
export type Commitment={id:string;publication_id:string;publication_version:number;target_fingerprint:string;claim_id:string;type:CheckType;label:string;interval_hours:number;created_at:string;disabled_at:string|null;last_received_at:string|null;latest:CheckReport|null;exception_count:number};
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const exact=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const date=(v:unknown)=>typeof v==="string"&&v.length<=40&&/^\d{4}-\d{2}-\d{2}T/.test(v)&&Number.isFinite(Date.parse(v));
export function parseConfig(x:unknown):CheckConfig{
 if(!object(x)||!exact(x,["claim_id","type","label","interval_hours"])||typeof x.claim_id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(x.claim_id)||x.claim_id==="declaration"||!checkTypes.includes(x.type as CheckType)||typeof x.label!=="string"||!x.label.trim()||x.label.length>200||!Number.isInteger(x.interval_hours)||Number(x.interval_hours)<1||Number(x.interval_hours)>8760)throw new Error("Choose a safeguard, check type, public description and reporting interval.");
 return x as unknown as CheckConfig;
}
export function parseReport(x:unknown,now=Date.now()):CheckReport{
 if(!object(x)||!exact(x,["report_id","window_start","window_end","total","matched","unknown"])||typeof x.report_id!=="string"||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.report_id)||!date(x.window_start)||!date(x.window_end))throw new Error("Invalid metadata report.");
 const start=Date.parse(x.window_start as string),end=Date.parse(x.window_end as string);
 if(start>=end||end>now+300000||end-start>31*86400000)throw new Error("Invalid observation window.");
 if(![x.total,x.matched,x.unknown].every(n=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=100000000)||Number(x.matched)+Number(x.unknown)>Number(x.total))throw new Error("Invalid aggregate counts.");
 return {...x,window_start:new Date(start).toISOString(),window_end:new Date(end).toISOString()} as CheckReport;
}
export function evaluateReport(x:CheckReport){const exceptions=x.total-x.matched-x.unknown;return {exceptions,status:exceptions>0?"exception":x.total===0||x.unknown>0?"inconclusive":"observed"} as const;}
export function commitmentState(c:Commitment,now=Date.now()){
 const base=c.latest?.window_end??c.created_at,due=Date.parse(base)+c.interval_hours*3600000;
 const overdue=now>due;
 return {status:(c.disabled_at?"disabled":overdue?"overdue":c.latest?evaluateReport(c.latest).status:"not_reported") as CheckStatus,overdue,due_at:new Date(due).toISOString(),exceptions:c.latest?evaluateReport(c.latest).exceptions:0};
}
export const statusLabels:Record<CheckStatus,string>={not_reported:"Awaiting first report",overdue:"Reporting overdue",exception:"Reported exceptions",inconclusive:"Inconclusive report",observed:"All reported cases matched",disabled:"Reporting disabled"};
