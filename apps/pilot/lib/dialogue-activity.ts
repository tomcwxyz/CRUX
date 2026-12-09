export type PublicActivity={id:string;contributions:number;challenges:number;unanswered:number;last_approved_at:string|null};
const prefix="crux:dialogue-seen:v1:";
export function lastSeen(storage:Pick<Storage,"getItem">,id:string){try{return storage.getItem(prefix+id)||"";}catch{return "";}}
export function markSeen(storage:Pick<Storage,"setItem">,id:string,date:string|null){if(date)try{storage.setItem(prefix+id,date);}catch{}}
export function hasNewActivity(activity:PublicActivity,seen:string){return !!activity.last_approved_at&&(!seen||Date.parse(activity.last_approved_at)>Date.parse(seen));}
