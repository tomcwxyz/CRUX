import Link from "next/link";
import {ChallengeWorkbench} from "../../components/challenge-workbench";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string;version?:string}>}){const {id,version}=await searchParams;return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link></header><ChallengeWorkbench id={typeof id==="string"?id:""} version={typeof version==="string"?version:""}/></main>}
