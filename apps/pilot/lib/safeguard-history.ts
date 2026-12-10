import {getPublication} from "./published-records";
import {isDeclaration,parseDeclaration} from "./declaration";
import {compareSafeguards} from "./living-record";
export async function safeguardChanges(id:string,version:number,payload:unknown){
 if(version<=1)return [];
 const previous=await getPublication(id,version-1);if(!previous)return [];
 const old:unknown=JSON.parse(String(previous.payload));
 const claims=(v:unknown)=>isDeclaration(v)?parseDeclaration(v).detail?.safeguards??[]:[];
 return compareSafeguards(claims(old),claims(payload));
}
