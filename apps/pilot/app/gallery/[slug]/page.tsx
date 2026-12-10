import Link from "next/link";import {notFound} from "next/navigation";
import {exampleContext} from "../../../lib/process-examples";
import {ExampleEvidence} from "../../../components/example-evidence";
import {declarationExamples} from "../../../lib/declaration-examples";
import {declarationFragment,markSvg} from "../../../lib/declaration";
export function generateStaticParams(){return declarationExamples.map(x=>({slug:x.slug}));}
export default async function Example({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const example=declarationExamples.find(x=>x.slug===slug);if(!example)notFound();return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CRUX</Link><Link className="btn" href="/gallery">All examples</Link></header><section className="stack-lg"><p className="eyebrow">Fictional worked example · not a live declaration</p><div dangerouslySetInnerHTML={{__html:markSvg(example.record.production)}}/><div dangerouslySetInnerHTML={{__html:declarationFragment(example.record)}}/>{exampleContext[slug]&&<ExampleEvidence record={example.record} {...exampleContext[slug]}/>}<div className="cluster"><a className="btn" href={"/spec/examples/"+slug+".json"} download>Download example JSON</a><Link className="btn primary" href="/declare">Create your own declaration</Link></div></section></main>}
