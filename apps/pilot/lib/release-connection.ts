export type ReleaseReport={release_ref:string;commit_sha:string;deployed_at:string};
export type ReleaseReview={publication_version:number;target_fingerprint:string;note:string;reviewed_at:string};
export type ApplicationRelease=ReleaseReport&{id:string;connection_id:string;received_at:string;reviews:ReleaseReview[]};
export type ReleaseConnection={id:string;label:string;created_at:string;disabled_at:string|null;latest:ApplicationRelease|null;pending_count:number};
export type ReleaseFeed={publication_id:string;current_version:number;current_fingerprint:string;connections:ReleaseConnection[];items:ApplicationRelease[];next_offset:number|null};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export function parseRelease(v:unknown,now=Date.now()):ReleaseReport{
 if(!obj(v)||Object.keys(v).length!==3||typeof v.release_ref!=="string"||!/^[a-zA-Z0-9_.:-]{1,120}$/.test(v.release_ref)||typeof v.commit_sha!=="string"||!/^[a-f0-9]{40}$/i.test(v.commit_sha)||typeof v.deployed_at!=="string"||!/^\d{4}-\d{2}-\d{2}T/.test(v.deployed_at)||v.deployed_at.length>40||!Number.isFinite(Date.parse(v.deployed_at))||Date.parse(v.deployed_at)>now+300000)throw new Error("Report only an actual successful production deployment, with a unique release reference, exact Git commit and deployment time.");
 return {release_ref:v.release_ref,commit_sha:v.commit_sha.toLowerCase(),deployed_at:new Date(v.deployed_at).toISOString()};
}
export const releaseState=(r:ApplicationRelease,currentVersion:number)=>r.reviews.some(x=>x.publication_version===currentVersion)?"reviewed against current declaration":r.reviews.length?"reviewed against an earlier declaration":"awaiting review";
