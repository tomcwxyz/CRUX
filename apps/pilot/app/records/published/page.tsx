import Link from "next/link";
import {PublishedLibrary} from "../../../components/published-library";
export default function Page(){return <main className="shell"><header className="topbar"><div className="brand"><Link className="wordmark" href="/">CRUX</Link><span className="beta">Published records</span></div><Link className="btn" href="/records">Saved working records</Link></header><PublishedLibrary/></main>}
