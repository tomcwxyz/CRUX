import Link from "next/link";import {ModerationWorkbench} from "../../components/moderation-workbench";
export const metadata={robots:{index:false,follow:false}};
export default function Page(){return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link></header><ModerationWorkbench/></main>}
