export const labels={human_made:"100% human made",ai_assisted:"AI assisted",collaboration:"Human–AI collaboration",ai_generated:"AI generated",unknown:"Not known"} as const;
export type Production=keyof typeof labels;
export const kinds=["article","image","audio","video","report","software","process","decision","other"] as const;
export type Declaration={format:"crux-declaration/0.1";disclosure_level:"public";subject:{id:string;title:string;kind:typeof kinds[number];url:string;version:string;sha256:string};creator:string;production:Production;scope:string;explanation:string;evidence:string[];created_at:string};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const fields=(v:Record<string,unknown>,k:string[])=>Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const str=(v:unknown,max:number,min=0):v is string=>typeof v==="string"&&v.length<=max&&v.trim().length>=min;
const safeUrl=(v:string)=>{try{const u=new URL(v);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
export const isDeclaration=(v:unknown):v is Declaration=>obj(v)&&v.format==="crux-declaration/0.1";
export function parseDeclaration(v:unknown):Declaration{
 if(!obj(v)||!fields(v,["format","disclosure_level","subject","creator","production","scope","explanation","evidence","created_at"])||v.format!=="crux-declaration/0.1"||v.disclosure_level!=="public")throw new Error("Invalid declaration.");
 const s=v.subject;
 if(!obj(s)||!fields(s,["id","title","kind","url","version","sha256"])||!str(s.id,100,1)||!str(s.title,200,1)||!kinds.includes(s.kind as typeof kinds[number])||!str(s.url,2000)||(s.url!==""&&!safeUrl(s.url))||!str(s.version,100)||!str(s.sha256,64)||(s.sha256!==""&&!/^[a-f0-9]{64}$/.test(s.sha256)))throw new Error("Invalid subject.");
 if(!str(v.creator,200,1)||typeof v.production!=="string"||!Object.hasOwn(labels,v.production)||!str(v.scope,1500,1)||!str(v.explanation,5000,1)||!Array.isArray(v.evidence)||v.evidence.length>10||!v.evidence.every(x=>str(x,1000,1))||!str(v.created_at,40)||!Number.isFinite(Date.parse(v.created_at)))throw new Error("Complete creator, scope and explanation.");
 return v as unknown as Declaration;
}
export const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function declarationFragment(d:Declaration){
 return '<article style="max-width:760px;margin:auto;font:16px/1.65 system-ui,sans-serif;color:#26382e"><p style="letter-spacing:.12em;font-weight:700">CRUX · PRODUCTION DECLARATION</p><h1 style="font:400 38px/1.1 Georgia,serif">'+esc(d.subject.title)+'</h1><p>'+esc(d.creator)+' · '+esc(d.subject.kind)+'</p><p style="border:1px solid #829287;padding:12px"><strong>'+esc(labels[d.production])+'</strong> · creator declaration, not certification</p><h2>Subject and scope</h2><p>'+esc(d.scope)+'</p>'+(d.subject.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(d.subject.url)+'">Open the declared work</a>':'<p>No subject URL provided.</p>')+(d.subject.version?'<p>Work version: '+esc(d.subject.version)+'</p>':'')+'<h2>SAYS</h2><p style="white-space:pre-wrap">'+esc(d.explanation)+'</p><h2>SHOWS</h2>'+(d.evidence.length?'<ul>'+d.evidence.map(x=>'<li style="overflow-wrap:anywhere">'+esc(x)+'</li>').join("")+'</ul>':'<p>No evidence supplied.</p>')+(d.subject.sha256?'<p style="overflow-wrap:anywhere">Declared SHA-256 of exact file bytes: '+esc(d.subject.sha256)+'</p><p>This cannot prove authorship.</p>':'<p>No content fingerprint supplied.</p>')+'<h2>UNKNOWN</h2><p>Creator identity, evidence and production method have not been independently verified by CRUX.</p><p>Declared '+esc(d.created_at)+'</p></article>';
}
export function declarationDocument(d:Declaration,hash:string){return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(d.subject.title)+' · CRUX</title></head><body style="margin:0;padding:clamp(16px,4vw,48px);background:#f7f7f1">'+declarationFragment(d)+'<p style="max-width:760px;margin:auto;overflow-wrap:anywhere;font:12px system-ui">Declaration fingerprint: <code id="crux-digest">'+esc(hash)+'</code></p><details style="max-width:760px;margin:16px auto"><summary>Machine-readable declaration</summary><pre id="crux-payload" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify(d,null,2))+'</pre></details></body></html>';}
export type MarkStatus=Production|"record"|"unavailable"|"superseded"|"challenged";
export type MarkFormat="full"|"compact";
export function markSvg(kind:MarkStatus,format:MarkFormat="full"){
 const label=kind==="record"?"AI transparency record":kind==="unavailable"?"Record unavailable":kind==="superseded"?"Record superseded":kind==="challenged"?"Challenge on record":labels[kind];
 if(format==="compact"){
 const short=kind==="collaboration"?"Human–AI":kind==="record"?"AI transparency":kind==="challenged"?"Challenged":kind==="superseded"?"Superseded":kind==="unavailable"?"Unavailable":label;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="216" height="28" viewBox="0 0 216 28" role="img" aria-label="'+esc("CRUX: "+label)+'"><title>'+esc("CRUX: "+label)+'</title><rect x=".5" y=".5" width="215" height="27" rx="4" fill="#f4f5ef" stroke="#7b9380"/><g transform="translate(7 7)"><rect width="6" height="6" rx=".5" fill="#46634f"/><rect x="8" width="6" height="6" rx=".5" fill="#a9baaa"/><rect y="8" width="6" height="6" rx=".5" fill="#c1a478"/><rect x="8" y="8" width="6" height="6" rx=".5" fill="#87919a"/></g><g font-family="system-ui,sans-serif" font-size="11" fill="#304b39"><text x="27" y="18" font-weight="700">CRUX</text><text x="68" y="18">'+esc(short)+'</text></g><path d="M201 10h7v7m0-7-7 7" fill="none" stroke="#46634f" stroke-width="1.2"/></svg>';
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="56" viewBox="0 0 260 56" role="img" aria-label="'+esc("CRUX: "+label)+'"><title>'+esc("CRUX: "+label)+'</title><rect x=".5" y=".5" width="259" height="55" rx="5" fill="#f4f5ef" stroke="#7b9380"/><g transform="translate(12 12)"><rect width="14" height="14" rx="1" fill="#46634f"/><rect x="17" width="14" height="14" rx="1" fill="#a9baaa"/><rect y="17" width="14" height="14" rx="1" fill="#c1a478"/><rect x="17" y="17" width="14" height="14" rx="1" fill="#87919a"/></g><g font-family="system-ui,sans-serif" fill="#304b39"><text x="54" y="21" font-size="13" font-weight="700" letter-spacing="1.5">CRUX · DECLARED</text><text x="54" y="40" font-size="14">'+esc(label)+'</text></g><path d="M238 15h8v8m0-8-9 9" fill="none" stroke="#46634f" stroke-width="1.5"/></svg>';
}
/** All snippets link to one exact version. Generic alt text stays accurate when a mark's live state changes. */
export function markLinks(origin:string,id:string,version:number,_label:string,format:MarkFormat="full"){
 const address=origin+"/r/"+id+"/v/"+version,image=address+"/"+(format==="compact"?"mark-compact.svg":"mark.svg");
 const width=format==="compact"?216:260,height=format==="compact"?28:56;
 const alt="CRUX production declaration — inspect the record and current status";
 return {address,image,width,height,alt,html:'<a href="'+esc(address)+'" rel="noreferrer"><img src="'+esc(image)+'" alt="'+esc(alt)+'" width="'+width+'" height="'+height+'" loading="lazy" referrerpolicy="no-referrer"></a>',markdown:"[!["+alt+"]("+image+")]("+address+")",text:"How this was made · CRUX: "+address,textHtml:'<a href="'+esc(address)+'" rel="noreferrer">How this was made · CRUX</a>'};
}
