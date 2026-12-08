import type {CruxDisclosureBundle} from "@crux/formats";

/** A publication must still reflect the current disclosure selections, not just an earlier preview.
 * generated_at is snapshot metadata; it does not change which material is disclosed. */
export function sameDisclosure(review:string,record:CruxDisclosureBundle):boolean{
  if(!review)return false;
  try{
    const {generated_at: _previous,...before}=JSON.parse(review) as CruxDisclosureBundle;
    const {generated_at: _current,...after}=record;
    return JSON.stringify(before)===JSON.stringify(after);
  }catch{return false;}
}
