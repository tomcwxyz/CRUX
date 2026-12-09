import type { ReaderCase, ReaderModel, ReaderStep } from "../reader-model";
import { caseVisibilityCopy, evidenceRelationshipCopy, summariseVisibleEvidence } from "../explanation-summary";
import { h, slot, type RNode } from "./tree";

/**
 * The one presentation of a CRUX record.
 *
 * Everything a reader sees of a record — the working record in the app, the
 * downloaded HTML, the hosted page, the website embed and the inspector — is
 * built from these functions, so they read and look the same. Interactive
 * controls are only ever added through named slots.
 */

export type RecordViewOptions = {
  /** Line above the title. Defaults to the audience ("Working record", "Public explanation", ...). */
  kicker?: string | undefined;
  /** Show every statement, evidence item and question (exports, editing) rather than a short summary. */
  complete?: boolean;
  /** Include slots for editing controls (app only). */
  editable?: boolean;
  /** Leave out the title, process and key facts when the page already shows them. */
  showOverview?: boolean;
  /** Disclosed evidence not linked to any statement for this use (exports only). */
  unlinkedEvidence?: Array<{ summary: string; kind: string; limitations: string[] }>;
  /** Extra sections placed at the end of the record (exports: provenance, cases, authority). */
  extra?: RNode | undefined;
  /** Keep the overview open and fold everything else into one disclosure (website embeds). */
  foldDetail?: string | undefined;
};

export const STATES = {
  says: { label: "SAYS", description: "What the organisation declares" },
  shows: { label: "SHOWS", description: "What the visible evidence says" },
  happened: { label: "HAPPENED", description: "What happened in a particular case" },
  unknown: { label: "UNKNOWN", description: "What still needs an answer" },
} as const;
export type RecordState = keyof typeof STATES;

export const audienceKicker = (model: ReaderModel) =>
  model.audience === "internal" ? "Working record" : model.audience === "public" ? "Public explanation" : "Explanation for someone affected";

const plural = (n: number, one: string, many = one + "s") => n + " " + (n === 1 ? one : many);

export function stateLabel(state: RecordState, description: string = STATES[state].description): RNode {
  return h("div", { class: "crux-state", "data-state": state }, STATES[state].label, h("span", null, description));
}

/** The process as a row of steps. AI steps are highlighted; a handoff is marked where AI stops. */
export function processFlow(steps: ReaderStep[]): RNode {
  return h("div", { class: "crux-flow-wrap" },
    h("ol", { class: "crux-flow", "aria-label": "How the work happens", "data-steps": steps.length },
      steps.map((step, index) => {
        const handsOff = step.role === "ai" && steps[index + 1]?.aiStopsBefore === true;
        return h("li", { class: "crux-flow-item" },
          h("div", { class: "crux-step", "data-role": step.role },
            h("span", { class: "crux-step-role" }, step.roleLabel),
            h("strong", { class: "crux-step-name" }, step.name),
            step.description ? h("p", { class: "crux-step-description" }, step.description) : null,
            handsOff ? h("span", { class: "crux-handoff" }, "AI stops here") : null,
          ),
          index > 0 ? h("span", { class: "crux-connector", "aria-hidden": "true", "data-handoff": step.aiStopsBefore ? "true" : undefined }, "→") : null,
        );
      }),
    ),
  );
}

/** Title, summary, process and three key facts. */
export function recordOverview(model: ReaderModel, kicker = audienceKicker(model)): RNode {
  const authority = model.decisions[0]?.authority ?? model.humanCheckpoint ?? model.canActAlone;
  const steps = model.process?.steps ?? [];
  return h("div", { class: "crux-overview" },
    h("header", { class: "crux-record-header" },
      h("div", { class: "crux-record-intro" },
        h("span", { class: "crux-kicker" }, kicker),
        h("h2", { class: "crux-title" }, model.use?.name ?? "AI use"),
        h("p", { class: "crux-summary" }, model.use?.summary ?? "No plain-language description has been recorded."),
      ),
      model.use?.consequential ? h("span", { class: "crux-impact" }, "May materially affect people") : null,
    ),
    steps.length ? processFlow(steps) : h("p", { class: "crux-missing" }, "There is no process diagram available in this view yet."),
    h("dl", { class: "crux-facts" },
      h("div", null, h("dt", null, "What AI does"), h("dd", null, model.aiCan.join(" · ") || "Not yet recorded")),
      h("div", null, h("dt", null, "Who decides or acts"), h("dd", null, authority || "Not yet recorded")),
      h("div", null, h("dt", null, "What follows"), h("dd", null, steps.at(-1)?.name ?? "Not yet recorded")),
    ),
  );
}

export function toolsList(model: ReaderModel): RNode {
  const tools = model.tools ?? [];
  return h("details", { class: "crux-tools" },
    h("summary", null, "AI tools and models · " + tools.length + " disclosed"),
    tools.length
      ? h("ul", null, tools.map((item) => h("li", null, h("strong", null, item.identifier ?? item.name), " · ", item.kind === "model" ? "Model" : "Application", item.kind === "model" && !item.identifier ? " · Exact identifier not disclosed" : "")))
      : h("p", null, "No tool or model details disclosed in this view."),
  );
}

export function caseSummary(item: ReaderCase): RNode {
  return h("section", { class: "crux-case", "aria-label": "What happened in this case" },
    stateLabel("happened", "One particular case, not proof of every case"),
    h("dl", { class: "crux-case-facts" },
      h("div", null, h("dt", null, "AI contributed"), h("dd", null, item.aiContribution)),
      h("div", null, h("dt", null, "What followed"), h("dd", null, item.effect)),
      h("div", null, h("dt", null, "Outcome"), h("dd", null, item.outcome)),
      h("div", null, h("dt", null, "Final authority"), h("dd", null, item.finalAuthority)),
    ),
    h("p", null, item.challenge ? ["Questions or challenges: ", item.challenge.text] : "There is no visible way to challenge this outcome yet."),
  );
}

/** SAYS, SHOWS and UNKNOWN for this use, with optional editing slots. */
export function reasoning(model: ReaderModel, options: RecordViewOptions = {}): RNode {
  const complete = options.complete || options.editable;
  const overview = summariseVisibleEvidence(model);
  const pairs = model.claims.flatMap((claim) => claim.evidence.map((item) => ({ claim, item })));
  const shownPairs = complete ? pairs : pairs.slice(0, 3);
  const claims = complete ? model.claims : model.claims.slice(0, 2);
  const unknowns = complete ? model.unknowns : model.unknowns.slice(0, 2);
  const unlinked = options.unlinkedEvidence ?? [];
  const evidenceCount = overview.items + unlinked.length;
  const anyGaps = overview.withoutEvidence > 0 || model.unknowns.length > 0;

  const says = h("div", { class: "crux-reason", "data-state": "says" },
    stateLabel("says"),
    h("div", { class: "crux-reason-body" },
      overview.claims ? claims.map((claim) => h("p", null, claim.statement)) : h("p", null, "No statement has been recorded."),
      !complete && overview.claims > 2 ? h("small", null, "More statements appear in the full explanation.") : null,
    ),
    options.editable ? h("div", { class: "crux-edit-slot" }, slot("declarations")) : null,
  );

  const shows = h("div", { class: "crux-reason", "data-state": "shows" },
    stateLabel("shows"),
    h("div", { class: "crux-reason-body" },
      evidenceCount
        ? h("div", { class: "crux-evidence-list" },
            shownPairs.map(({ claim, item }) => h("div", { class: "crux-evidence", "data-tone": item.tone },
              h("p", null, item.summary),
              h("small", null, evidenceRelationshipCopy(item) + " · about “" + claim.statement + "”"),
              item.limitations.length ? h("small", null, "Limitation: " + item.limitations.join(" · ")) : null,
              item.sourceUrl ? h("a", { class: "crux-source", href: item.sourceUrl, target: "_blank", rel: "noopener noreferrer" }, "Open source ↗") : null,
            )),
            unlinked.map((item) => h("div", { class: "crux-evidence", "data-tone": "unlinked" },
              h("p", null, item.summary),
              h("small", null, item.kind.replaceAll("_", " ") + " · not linked to a disclosed statement"),
              item.limitations.length ? h("small", null, "Limitation: " + item.limitations.join(" · ")) : null,
            )),
            !complete && overview.items > 3 ? h("small", null, "More evidence is in the full explanation.") : null,
          )
        : h("p", null, (model.audience === "internal" ? "No evidence is attached to the statements above yet." : "No evidence is visible in this explanation yet.") + " These remain statements, not proof."),
      overview.caveats ? h("p", { class: "crux-caution" }, "Some evidence adds a caveat, challenges a statement or leaves the question unsettled.") : null,
    ),
    options.editable ? h("div", { class: "crux-edit-slot" }, slot("evidence")) : null,
  );

  const unknown = anyGaps || options.editable
    ? h("div", { class: "crux-reason", "data-state": "unknown" },
        stateLabel("unknown"),
        h("div", { class: "crux-reason-body" },
          overview.withoutEvidence > 0 ? h("p", null, plural(overview.withoutEvidence, "statement") + " without visible evidence in this view.") : null,
          unknowns.map((item) => h("p", null, item)),
          !complete && model.unknowns.length > 2 ? h("small", null, "More open questions are in the full explanation.") : null,
          options.editable ? slot("unknowns") : null,
        ),
      )
    : null;

  return h("section", { class: "crux-check", "aria-label": "Claims and evidence" },
    h("div", { class: "crux-check-head" }, h("h3", null, "How do we know?"), h("span", null, plural(evidenceCount, "visible evidence item"))),
    h("div", { class: "crux-reasoning" }, says, shows, unknown),
    h("p", { class: "crux-note" }, "Evidence can support or challenge a statement. CRUX does not independently certify that it is true."),
  );
}

/** The whole record body for one AI use. */
export function recordView(model: ReaderModel, options: RecordViewOptions = {}): RNode {
  const affected = model.audience === "affected_party";
  const firstCase = model.cases[0];
  const caseNote = caseVisibilityCopy(model);
  const detail: RNode[] = [
    options.editable ? slot("tools") : toolsList(model),
    affected && firstCase ? caseSummary(firstCase) : null,
    reasoning(model, options),
    !affected && firstCase && model.audience !== "public" ? caseSummary(firstCase) : null,
    caseNote && model.use?.consequential ? h("p", { class: "crux-case-note" }, h("span", { class: "crux-state", "data-state": "happened" }, "HAPPENED"), " ", caseNote) : null,
    options.extra,
  ];
  return h("article", { class: "crux-record", "data-audience": model.audience },
    options.showOverview === false ? null : recordOverview(model, options.kicker),
    options.foldDetail ? h("details", { class: "crux-fold" }, h("summary", null, options.foldDetail), detail) : detail,
    slot("after"),
  );
}

/** A plain section inside a record, styled like the record's own sections. */
export function recordSection(title: string, ...children: RNode[]): RNode {
  return h("section", { class: "crux-section" }, h("h3", null, title), ...children);
}
