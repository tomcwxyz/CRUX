import Link from "next/link";
import {ReportPublication} from "../../components/report-publication";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){const {id}=await searchParams;return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link></header><ReportPublication id={typeof id==="string"?id:""}/></main>}
