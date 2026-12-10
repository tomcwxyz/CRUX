import Link from "next/link";
import { GithubDiscoveryExperience } from "../../components/github-discovery-experience";

export default function DiscoverPage() {
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><Link className="wordmark" href="/">CRUX</Link><span className="beta">Connect a project</span></div>
        <Link className="btn ghost" href="/author">Describe it yourself</Link>
      </header>
      <section className="hero compact">
        <div><h1 className="text-3xl">Understand how your application was made and how it operates.</h1></div>
        <p className="hero-copy">Review the whole application, including conventional software, AI inference and external assistants. Technical signals are a starting point, not proof of runtime behaviour.</p>
      </section>
      <GithubDiscoveryExperience />
    </main>
  );
}
