import {releaseFeed} from "../../../../lib/release-store";
import {releaseState} from "../../../../lib/release-connection";
import {commitmentsFor} from "../../../../lib/commitment-store";
import {commitmentState,statusLabels} from "../../../../lib/commitments";
import {safeguardChanges} from "../../../../lib/safeguard-history";
import {evidenceFor} from "../../../../lib/evidence-store";
import {claimState} from "../../../../lib/living-record";
import {esc} from "../../../../lib/declaration";
import {isDeclaration,parseDeclaration,declarationDocument,declarationFragment,markSvg} from "../../../../lib/declaration";
import {countChallenges} from "../../../../lib/dialogue-store";
import {sha256} from "../../../../lib/portable-record";
import { getPublication, publicationConfigured, publicationHistory } from "../../../../lib/published-records";
import { recordFontFaces } from "../../../../lib/record-view/styles";
import { portableRecord } from "../../../../lib/portable-record";
import { recordEmbed } from "../../../../lib/portable-presentation";
import type { CruxDisclosureBundle } from "@crux/formats";

/** Render with the current record view so older publications look like every other view.
 * Falls back to the stored HTML if the payload no longer reproduces its fingerprint. */
async function current(row:Record<string,unknown>){
 try{const payload=JSON.parse(String(row.payload));if(isDeclaration(payload)){const d=parseDeclaration(payload),hash=await sha256(String(row.payload));if(hash!==String(row.fingerprint))throw new Error("Fingerprint mismatch");return {full:declarationDocument(d,hash),embed:declarationFragment(d)};}const record=payload as CruxDisclosureBundle;const full=await portableRecord(record);
  if(full.hash===String(row.fingerprint))return {full:full.html,embed:recordEmbed(record,full.hash)};}catch{}
 return {full:String(row.full_html),embed:String(row.embed_html)};
}
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'; sandbox"};
const missing=()=>new Response("Record not available.",{status:404,headers});
export async function GET(_request:Request,{params}:{params:Promise<{id:string;view?:string[]}>}){
 const {id,view=[]}=await params;
 let version:number|undefined;
 let mode="html";
 if(view[0]==="v"){
 if(!/^[1-9][0-9]{0,8}$/.test(view[1]??""))return missing();
 version=Number(view[1]); mode=view[2]??"html";if(view.length>3)return missing();
 }else{mode=view[0]??"html";if(view.length>1)return missing();}
 if(!["html","embed","json","mark.svg","mark-compact.svg","history.json"].includes(mode)||!publicationConfigured())return missing();
 try{
 if(mode==="history.json"){if(version!==undefined)return missing();const versions=await publicationHistory(id);return versions.length?Response.json({publication_id:id,versions},{headers:{...headers,"Access-Control-Allow-Origin":"*"}}):missing();}
 const row=await getPublication(id,version);
 if(mode==="mark.svg"||mode==="mark-compact.svg"){
  let status:Parameters<typeof markSvg>[0]="unavailable";
  if(row&&await sha256(String(row.payload))===String(row.fingerprint)){
   const payload=JSON.parse(String(row.payload));const latest=version===undefined?row:await getPublication(id);
   status=latest&&Number(latest.version)!==Number(row.version)?"superseded":(await countChallenges(id))>0?"challenged":isDeclaration(payload)?parseDeclaration(payload).production:"record";
  }
  return new Response(markSvg(status,mode==="mark-compact.svg"?"compact":"full"),{headers:{...headers,"Content-Type":"image/svg+xml; charset=utf-8"}});
 }
 if(!row)return missing();
 const views=mode==="json"?null:await current(row);
 let body=mode==="json"?String(row.payload):mode==="embed"?'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CRUX disclosure</title><style>'+recordFontFaces()+'body{margin:0;padding:clamp(12px,3vw,32px);background:#eef0eb}</style></head><body>'+views!.embed+'</body></html>':views!.full;
 if(mode==="html"&&isDeclaration(JSON.parse(String(row.payload))))body=body.replace("</body>",'<footer style="padding:16px;font:14px/1.6 sans-serif;overflow-wrap:anywhere">Version '+row.version+' · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/r/'+id+'">Latest version</a> · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/challenge?id='+id+'&amp;version='+row.version+'">Question or challenge this declaration</a> · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/check?id='+id+'&amp;version='+row.version+'">Check a file fingerprint</a></footer></body>');
 if(mode==="html")body=body.replace("</body>",'<footer style="padding:16px;font:14px/1.6 sans-serif;overflow-wrap:anywhere"><a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/report?id='+id+'">Report this record</a> · crux.good-ship.co.uk/report?id='+id+'</footer></body>');
 if(mode==="html"){
  const version=Number(row.version),payload:unknown=JSON.parse(String(row.payload));
  // Do not change the immutable declaration bytes or fingerprint. Live evidence is explicitly separate.
  let evidenceHtml="";
  try{const entries=await evidenceFor(id,version),claims=isDeclaration(payload)?parseDeclaration(payload).detail?.safeguards??[]:[];
  evidenceHtml='<p>'+entries.length+' dated evidence entries · '+entries.filter(e=>e.finding==="contradicts").length+' contradictory entries. Owner-submitted, not independently verified.</p>'+claims.map(c=>{const s=claimState(c,entries,Date.now(),new Date(row.created_at as string).toISOString());return '<p><strong>'+esc(c.claim)+'</strong> · '+(s.count===0?(s.stale?"No dated evidence — first review overdue":"No dated evidence"):s.stale?"Evidence review overdue":"Latest observation "+esc(s.latest?.slice(0,10)||""))+(s.contradiction?" · Contradictory evidence on record":"")+'</p>';}).join("");
  const changes=await safeguardChanges(id,version,payload);if(changes.length)evidenceHtml+='<h3>Changes since the preceding declaration</h3><p>These are changes in declared safeguards, not proof of changes in practice.</p>'+changes.map(c=>'<p><strong>'+esc(c.kind)+'</strong> · '+esc(c.before?.claim||c.after?.claim||"")+(c.kind==="changed"?' → '+esc(c.after!.claim)+' (review interval: '+(c.before!.review_days??"not set")+' → '+(c.after!.review_days??"not set")+' days)':'')+'</p>').join("");
  const checks=await commitmentsFor(id,version);if(checks.length)evidenceHtml+='<h3>Observable commitments</h3><p>Producer-reported aggregate observations, not independent verification.</p>'+checks.map(c=>{const s=commitmentState(c);return '<p><strong>'+esc(c.label)+'</strong> · '+esc(statusLabels[s.status])+' · '+c.exception_count+' report(s) with exceptions'+(c.latest?' · Latest: '+c.latest.matched+' of '+c.latest.total+' matched, '+c.latest.unknown+' unknown':'')+'</p>';}).join("");
  }catch{evidenceHtml="<p>Current evidence could not be loaded. This does not change the declaration.</p>";}
  body=body.replace("</body>",'<section style="max-width:760px;margin:24px auto;padding:16px;border:1px solid #a9baaa;font:16px/1.6 system-ui;overflow-wrap:anywhere"><h2>Living evidence</h2>'+evidenceHtml+'<a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/evidence?id='+id+'&amp;version='+version+'">Inspect dated evidence and observations</a> · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/api/evidence?id='+id+'&amp;version='+version+'">Evidence JSON</a></section></body>');
 }
 if(mode==="html"&&isDeclaration(JSON.parse(String(row.payload)))&&parseDeclaration(JSON.parse(String(row.payload))).subject.kind==="software"){
 let releaseHtml="";try{const feed=await releaseFeed(id);if(feed){releaseHtml=feed.connections.length?feed.connections.map(c=>'<p><strong>'+esc(c.label)+'</strong> · '+(c.disabled_at?"Reporting disabled":"Reporting enabled")+' · '+c.pending_count+' never-reviewed releases'+(c.latest?' · Latest reported commit '+esc(c.latest.commit_sha.slice(0,12))+' · '+esc(releaseState(c.latest,Number(row.version))):" · Awaiting first report")+'</p>').join(""):"<p>No deployment connection configured.</p>";}}catch{releaseHtml="<p>Current release history unavailable.</p>";}
 body=body.replace("</body>",'<section style="max-width:760px;margin:24px auto;padding:16px;border:1px solid #a9baaa;font:16px/1.6 system-ui;overflow-wrap:anywhere"><h2>Application releases</h2><p>Producer-reported deployments and owner reviews. The declaration does not automatically apply to later releases.</p>'+releaseHtml+'<a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/releases?id='+id+'">Inspect release history</a></section></body>');
 }
 if(mode==="html"){const count=await countChallenges(id);body=body.replace("</body>",'<section style="max-width:760px;margin:24px auto;padding:16px;border:1px solid #a9baaa;font:16px/1.6 system-ui;overflow-wrap:anywhere"><h2>Public dialogue</h2><p>'+count+' published challenge(s) across record versions. A challenge is not a finding of fact.</p><a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/challenge?id='+id+'&amp;version='+row.version+'">Read contributions or ask a question</a> · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/history?id='+id+'">Version history</a> · <a target="_blank" rel="noopener noreferrer" href="https://crux.good-ship.co.uk/share?id='+id+'&amp;version='+row.version+'">Share this record</a></section></body>');}
 return new Response(body,{headers:{...headers,...(mode==="html"?{"Content-Security-Policy":headers["Content-Security-Policy"]+" allow-popups allow-popups-to-escape-sandbox"}:{}),"Content-Type":mode==="json"?"application/json; charset=utf-8":"text/html; charset=utf-8","X-CRUX-Version":String(row.version),"X-CRUX-Fingerprint":String(row.fingerprint),...(mode==="json"?{"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"X-CRUX-Version, X-CRUX-Fingerprint"}:{})}});
 }catch{return new Response("Publication storage unavailable.",{status:503,headers});}
}
