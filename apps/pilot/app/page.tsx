import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <Link className="wordmark" href="/">CRUX</Link>
          <span className="beta">beta</span>
        </div>
        <div className="toolbar-group"><Link className="btn ghost" href="/read">Open a record</Link><Link className="btn ghost" href="/records">Your saved records</Link><Link className="btn ghost" href="/examples">See an example</Link></div>
      </header>
      <section className="hero">
        <div>
          <div className="eyebrow">Understand your AI</div>
          <h1>
            Know what AI does. See what really happens.
          </h1>
        </div>
        <div className="stack-lg content-center">
          <p className="hero-copy">
            Start with your own description or a project you already use. Then explain what AI does, add evidence and check what actually happens.
          </p>
          <div className="cluster">
            <Link className="btn primary" href="/author">Describe an AI use →</Link>
            <Link className="btn" href="/author#connect">Connect a project</Link>
          </div>
        </div>
      </section>
      <footer className="footer-note">
        <span>Clear explanations. Real evidence. Questions worth asking.</span>
        <span><Link href="/examples">Worked example</Link> · <Link href="/live">Try runtime observations</Link></span>
      </footer>
    </main>
  );
}
