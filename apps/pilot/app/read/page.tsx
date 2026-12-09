"use client";
import Link from "next/link";
import {isDeclaration,parseDeclaration,declarationFragment} from "../../lib/declaration";
import { useMemo, useState } from "react";
import type { CruxDisclosureBundle } from "@crux/formats";
import { RecordView } from "../../components/record-view";
import { recordBodies } from "../../lib/portable-presentation";
import { ResponseReplyEditor } from "../../components/response-reply";
import { RecordResponseEditor } from "../../components/record-response";
import { readDisclosure, rows, str, type Row } from "../../lib/read-disclosure";
import { DisclosureComparison } from "../../components/disclosure-comparison";

export default function ReadPage() {
  const [record, setRecord] = useState<Row | null>(null);
  const [digest, setDigest] = useState("");
  const [expected, setExpected] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function open(file: File) {
    setRecord(null);
    setDigest("");
    setExpected("");
    setError("");
    setBusy(true);
    try {
      const result = await readDisclosure(file);
      setRecord(result.record);
      setDigest(result.digest);
      setExpected(result.expected);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
    } finally {
      setBusy(false);
    }
  }
  // The same record view as the app and exports; fall back to a plain listing
  // if this file's structure is too unusual to render that way.
  const bodies = useMemo(() => {
    if (!record || isDeclaration(record)) return null;
    try {
      return recordBodies(record as unknown as CruxDisclosureBundle);
    } catch {
      return null;
    }
  }, [record]);
  const claims = rows(record?.claims),
    evidence = rows(record?.evidence),
    links = rows(record?.claim_evidence_links);
  const questions = claims
    .filter(
      (c) =>
        !links.some(
          (l) =>
            l.claim_ref === c.id &&
            evidence.some((e) => e.id === l.evidence_ref),
        ),
    )
    .map((c) => "What evidence supports or challenges: " + str(c.statement));
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <Link className="wordmark" href="/">
            CRUX
          </Link>
          <span className="beta">Inspect a record</span>
        </div>
        <Link className="btn ghost" href="/records">
          Your records
        </Link>
      </header>
      <section className="inspect">
        <div className="inspect-intro">
          <div className="eyebrow">Independent inspection</div>
          <h1>Open a CRUX record.</h1>
          <p>
            Read a disclosure without creating an account or adding it to your
            working records. Files stay in this browser.
          </p>
        </div>
        <label className="inspect-open">
          Choose a CRUX HTML or JSON record{" "}
          <input
            type="file"
            accept=".html,.json"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void open(f);
            }}
          />
        </label>
        {busy && (
          <p role="status" className="muted mt-3">
            Reading record…
          </p>
        )}
        {error && (
          <div role="alert" className="error-box mt-3">
            {error}
          </div>
        )}
        {record && isDeclaration(record) && <article className="inspect-record"><div dangerouslySetInnerHTML={{__html:declarationFragment(parseDeclaration(record))}}/><section className="inspect-section"><h3>Record fingerprint</h3><label>Expected SHA-256<input value={expected} onChange={e=>setExpected(e.target.value)}/></label><p className="mono-wrap">Computed: {digest}</p><p role="status">{!expected?"No expected fingerprint provided.":expected.trim().toLowerCase()===digest?"Payload fingerprint matches.":"Fingerprint does not match."}</p><p>A match does not verify authorship or the truth of the declaration.</p></section><details className="inspect-section"><summary>Inspect original declaration data</summary><pre>{JSON.stringify(record,null,2)}</pre></details></article>}
        {record && !isDeclaration(record) && (
          <article className="inspect-record">
            <header>
              <div className="eyebrow">Opened record</div>
              <p>
                {rows(record.organisations)
                  .map((o) => str(o.name))
                  .join(" / ")}{" "}
                · {str(record.disclosure_level)} · {str(record.generated_at)}
              </p>
            </header>
            <section className="inspect-section">
              <h3>Provenance</h3>
              <label>
                Expected SHA-256 (from the file or a separately trusted source)
                <input
                  value={expected}
                  onChange={(e) => setExpected(e.target.value)}
                />
              </label>
              <p className="mono-wrap">Computed: {digest}</p>
              <p role="status">
                <strong>
                  {!expected
                    ? "No expected fingerprint provided."
                    : expected.trim().toLowerCase() === digest
                      ? "Payload fingerprint matches."
                      : "Fingerprint does not match."}
                </strong>
              </p>
              <p className="small muted">
                Unsigned. A match does not establish authorship, truth,
                disclosure safety or integrity of the surrounding HTML. Basic
                structure checked; not full schema validation.
              </p>
            </section>
            {bodies ? (
              <RecordView tree={bodies} />
            ) : (
              <>
            <section className="inspect-section">
              <h3>Where AI is involved</h3>
              {rows(record.ai_uses).map((u, i) => (
                <p key={i}>
                  <strong>{str(u.name)}</strong> —{" "}
                  {str(u.public_summary) || "No public summary supplied."}
                </p>
              ))}
            </section>
            <section className="inspect-section">
              <h3>Who has authority</h3>
              {rows(record.system_versions).flatMap((v) =>
                rows(v.decisions).map((d, i) => (
                  <p key={str(v.id) + i}>
                    {str(d.name)} — {str(d.authority)} (version {str(v.version)}
                    )
                  </p>
                )),
              )}
            </section>
            <section className="inspect-section says">
              <h3>SAYS</h3>
              {claims.length ? (
                claims.map((c, i) => <p key={i}>{str(c.statement)}</p>)
              ) : (
                <p className="muted">No declarations disclosed.</p>
              )}
            </section>
            <section className="inspect-section shows">
              <h3>SHOWS</h3>
              {evidence.length ? (
                evidence.map((e, i) => (
                  <div key={i}>
                    <p>{str(e.summary)}</p>
                    <small>
                      {str(e.kind)} · {str(e.id)}
                    </small>
                  </div>
                ))
              ) : (
                <p className="muted">No evidence disclosed.</p>
              )}
              {links.map((l, i) => (
                <p key={i} className="small muted">
                  {str(l.claim_ref)} — {str(l.relationship)} —{" "}
                  {str(l.evidence_ref)}
                </p>
              ))}
            </section>
            <section className="inspect-section happened">
              <h3>HAPPENED</h3>
              <p>
                {rows(record.trace_views).length} disclosed case views;{" "}
                {rows(record.observations).length} observation records. These
                are not proof of all behaviour.
              </p>
            </section>
              </>
            )}
            <section className="inspect-section">
              <h3>Questions worth asking</h3>
              {questions.map((q, i) => (
                <p key={i}>{q}</p>
              ))}
              {evidence
                .flatMap((e) =>
                  Array.isArray(e.limitations)
                    ? e.limitations.filter((x) => typeof x === "string")
                    : [],
                )
                .map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              <p>
                What is missing, withheld or out of date? Who can answer further
                questions?
              </p>
            </section>
            <RecordResponseEditor
              key={digest}
              digest={digest}
              targets={[
                ...claims.map((c) => ({
                  id: str(c.id),
                  label: "Declaration: " + str(c.statement),
                })),
                ...evidence.map((e) => ({
                  id: str(e.id),
                  label: "Evidence: " + str(e.summary),
                })),
                ...rows(record.system_versions).map((v) => ({
                  id: str(v.id),
                  label: "System version: " + str(v.version),
                })),
              ].filter((t) => t.id)}
            />
            <ResponseReplyEditor
              key={"reply-" + digest}
              digest={digest}
              targetRefs={[
                ...claims,
                ...evidence,
                ...rows(record.system_versions),
              ]
                .map((t) => str(t.id))
                .filter(Boolean)}
            />
            <DisclosureComparison
              key={"compare-" + digest}
              original={record}
              digest={digest}
            />
            <details className="inspect-section">
              <summary>Inspect original disclosure data</summary>
              <pre>{JSON.stringify(record, null, 2)}</pre>
            </details>
          </article>
        )}
      </section>
    </main>
  );
}
