import Link from "next/link";
import {DeclarationWorkbench} from "../../components/declaration-workbench";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){const {id}=await searchParams;return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link><Link className="btn ghost" href="/records/published">My published records</Link></header><DeclarationWorkbench revisionId={typeof id==="string"?id:""}/></main>}
