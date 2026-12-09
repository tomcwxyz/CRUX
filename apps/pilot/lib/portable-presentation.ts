import type { CruxDisclosureBundle } from "@crux/formats";
import { buildReaderModel } from "./reader-model";
import { recordSection, recordView } from "./record-view/record";
import { recordCss, recordFontFaces } from "./record-view/styles";
import { escapeHTML, h, toHTML, type RNode } from "./record-view/tree";

export { escapeHTML };

/**
 * Exports, hosted pages and embeds render the same record view as the app.
 * Only the audience-safe projection enters here; never the private bundle.
 */

/** Evidence disclosed in the projection but not linked to any disclosed statement. */
function unlinkedEvidence(record: CruxDisclosureBundle) {
  const linked = new Set(record.claim_evidence_links.map((link) => link.evidence_ref));
  return record.evidence.filter((item) => !linked.has(item.id)).map((item) => ({ summary: item.summary, kind: item.kind, limitations: item.limitations }));
}

const list = (items: RNode[], empty: string): RNode => (items.length ? h("ul", null, items.map((item) => h("li", null, item))) : h("p", null, empty));

/** Sections that describe the record itself rather than one AI use. */
export function recordAbout(record: CruxDisclosureBundle, digest: string, json: string): RNode {
  const tools = record.system_versions.flatMap((v) =>
    v.components.filter((c) => c.kind === "application" || c.kind === "model").map((c) =>
      c.name + (c.kind === "model" ? " — " + (c.model_identifier?.status === "known" ? c.model_identifier.value : "Exact model not disclosed") : " — application") + " (version " + v.version + ")"));
  const authority = record.system_versions.flatMap((v) => [
    ...v.decisions.map((d) => [d.name, " — authority: ", d.authority] as RNode),
    ...v.human_roles.map((r) => [h("strong", null, r.name), " — ", r.responsibilities.join(" ")] as RNode),
  ]);
  return [
    recordSection("About this record",
      h("p", null, record.organisations.map((o) => o.name).join(" / ") || "Organisation not disclosed"),
      h("p", null, "Disclosure: " + record.disclosure_level + " · Snapshot: " + record.generated_at),
      h("p", { class: "crux-note" }, "This is a disclosed account, not a certification. Missing information may be withheld or unknown. Review before onward sharing."),
    ),
    recordSection("AI tools and models (declared)", list(tools, "No tool or model details disclosed.")),
    recordSection("Who has authority", list(authority, "No formal decision authority or human role disclosed.")),
    recordSection("Particular cases",
      h("p", null, h("span", { class: "crux-state", "data-state": "happened" }, "HAPPENED"), " ",
        record.trace_views.length ? record.trace_views.length + " case view(s) disclosed." : "No particular case disclosed. This does not mean none occurred."),
      record.trace_views.length ? h("details", null, h("summary", null, "Case data"), record.trace_views.map((v) => h("pre", null, JSON.stringify(v, null, 2)))) : null,
    ),
    recordSection("Provenance",
      h("p", null, "Unsigned export. SHA-256 of the exact UTF-8 JSON payload below. A matching digest checks consistency only, not authorship or truth."),
      h("div", { class: "crux-digest" }, h("code", { id: "crux-digest" }, digest)),
      h("details", null, h("summary", null, "Machine-readable disclosure"), h("pre", { id: "crux-payload" }, json)),
    ),
  ];
}

/** One record body per disclosed AI use, built from the same view as the app. */
export function recordBodies(record: CruxDisclosureBundle, options: { extra?: RNode; foldDetail?: string } = {}): RNode {
  const unlinked = unlinkedEvidence(record);
  if (!record.ai_uses.length) {
    return h("article", { class: "crux-record" },
      h("header", { class: "crux-record-header" }, h("div", { class: "crux-record-intro" },
        h("span", { class: "crux-kicker" }, "Public explanation"),
        h("h2", { class: "crux-title" }, record.organisations.map((o) => o.name).join(" / ") || "AI use record"),
        h("p", { class: "crux-summary" }, "No AI use disclosed."))),
      h("section", { class: "crux-check" }, h("p", null, "No evidence disclosed. Statements are not proof.")),
      options.extra);
  }
  const last = record.ai_uses.length - 1;
  return record.ai_uses.map((use, index) => {
    const model = buildReaderModel({ kind: "disclosure", projection: record }, use.id);
    return recordView(model, {
      complete: true,
      unlinkedEvidence: index === 0 ? unlinked : [],
      extra: index === last ? options.extra : undefined,
      foldDetail: options.foldDetail,
    });
  });
}

/** A complete, offline HTML document for one disclosure. */
export function recordDocument(record: CruxDisclosureBundle, digest: string, json: string, title: string): string {
  const organisation = record.organisations.map((o) => o.name).join(" / ");
  const body = h("body", { class: "crux-page" },
    h("main", null,
      h("header", { class: "crux-topbar" },
        h("div", { class: "crux-brand" }, h("span", { class: "crux-wordmark" }, "CRUX"), h("span", { class: "crux-tag" }, "Portable accountability record")),
        h("div", { class: "crux-meta" }, [organisation, "Snapshot " + record.generated_at.slice(0, 10)].filter(Boolean).join(" · ")),
      ),
      recordBodies(record, { extra: recordAbout(record, digest, json) }),
      h("footer", null, "Open offline. Print to PDF using your browser. No external assets or network requests."),
    ),
  );
  return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; font-src data:; base-uri \'none\'; form-action \'none\'">' +
    "<title>" + escapeHTML(title) + " — CRUX</title><style>" + recordFontFaces() + recordCss + "</style></head>" + toHTML(body) + "</html>";
}

/** A self-contained fragment for someone else's website. Fonts fall back to the host's serif and sans. */
export function recordEmbed(record: CruxDisclosureBundle, digest: string): string {
  const meta = h("div", { class: "crux-embed-mark" },
    h("b", null, "CRUX"),
    h("span", null, "AI transparency · Snapshot " + record.generated_at.slice(0, 10) + " · Unsigned disclosure, not a certification"),
  );
  const fingerprint = recordSection("Record fingerprint", h("details", null, h("summary", null, "SHA-256"), h("div", { class: "crux-digest" }, h("code", null, digest))));
  const tree = h("div", { class: "crux-embed-scope", role: "region", "aria-label": "AI transparency disclosure" },
    h("style", null, "__CRUX_CSS__"),
    recordBodies(record, { foldDetail: "How AI is used and how we know", extra: fingerprint }),
    meta,
  );
  return toHTML(tree).replace("__CRUX_CSS__", () => recordCss.replace(/<\//g, "<\\/"));
}
