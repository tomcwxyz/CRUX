type StorageLike=Pick<Storage,"getItem"|"setItem"|"removeItem">;
export type LocalPublication={id:string;key:string;version:number;fingerprint:string};
const prefix="crux:publication:v1:";
export function readLocalPublication(storage:StorageLike,recordId:string):LocalPublication|null{
  const raw=storage.getItem(prefix+recordId);
  if(!raw)return null;
  try{const p=JSON.parse(raw) as LocalPublication;return /^[a-f0-9]{32}$/.test(p.id)&&/^[a-f0-9]{64}$/.test(p.key)&&Number.isInteger(p.version)&&p.version>0&&/^[a-f0-9]{64}$/.test(p.fingerprint)?p:null;}catch{return null;}
}
export function rememberLocalPublication(storage:StorageLike,recordId:string,value:LocalPublication){storage.setItem(prefix+recordId,JSON.stringify(value));}
export function forgetLocalPublication(storage:StorageLike,recordId:string){storage.removeItem(prefix+recordId);}

export type RememberedPublication=LocalPublication & {label:string;recordId:string|null;kind?:"declaration"};
const libraryPrefix="crux:published:v1:";
export function rememberPublished(storage:StorageLike,value:RememberedPublication){
 storage.setItem(libraryPrefix+value.id,JSON.stringify(value));
 if(value.recordId)rememberLocalPublication(storage,value.recordId,value);
}
export function forgetPublished(storage:StorageLike,id:string,recordId:string|null){
 storage.removeItem(libraryPrefix+id);if(recordId&&readLocalPublication(storage,recordId)?.id===id)forgetLocalPublication(storage,recordId);
}
export function listPublished(storage:Storage):RememberedPublication[]{
 const items:RememberedPublication[]=[];
 for(let i=0;i<storage.length;i++){
  const name=storage.key(i);if(!name?.startsWith(libraryPrefix))continue;
  try{const value=JSON.parse(storage.getItem(name)??"null") as RememberedPublication;
   if(value&&name===libraryPrefix+value.id&&/^[a-f0-9]{32}$/.test(value.id)&&/^[a-f0-9]{64}$/.test(value.key)&&/^[a-f0-9]{64}$/.test(value.fingerprint)&&Number.isInteger(value.version)&&value.version>0&&typeof value.label==="string"&&(value.recordId===null||typeof value.recordId==="string"))items.push(value);
  }catch{}
 }
 return items;
}
