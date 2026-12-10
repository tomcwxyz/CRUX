import Link from "next/link";import {ReleaseWorkbench} from "../../components/release-workbench";
export const metadata={robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){const {id}=await searchParams;return <main className="shell public-journey"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link><Link className="btn" href="/records/published">My published records</Link></header><ReleaseWorkbench id={typeof id==="string"?id:""}/></main>}
