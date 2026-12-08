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
