"use client";

import type { ReactNode } from "react";
import type { ReaderModel } from "../lib/reader-model";
import type { PilotObservedBehaviour } from "../lib/observed";
import { CruxReader } from "./crux-reader";
import { RecordView } from "./record-view";
import { recordView, toolsList } from "../lib/record-view/record";
import styles from "./simple-ai-use.module.css";

type SimpleUseCardProps = {
  model: ReaderModel;
  actions?: ReactNode;
  note?: ReactNode;
  observed?: PilotObservedBehaviour | undefined;
  /** Example route already has a process and key facts; avoid repeating them. */
  showOverview?: boolean;
  editor?: { declarations?: ReactNode; evidence?: ReactNode; unknowns?: ReactNode; tools?: ReactNode };
};

/** A concise explanation, with the complete, audience-safe reader underneath.
 * The record itself is the shared presentation used by every export and share. */
export function SimpleUseCard({ model, actions, note, observed, showOverview = true, editor }: SimpleUseCardProps) {
  const observations = model.activity?.modelComparisons ?? 0;
  const attached = model.activity?.attachedObservations ?? 0;
  const differences = model.activity?.differencesToReview ?? 0;
  const fields = observed?.comparisons.flatMap((comparison) => comparison.fields) ?? [];
  const checkedFields = fields.filter((field) => field.status === "match" || field.status === "divergence");
  const changedFields = fields.filter((field) => field.status === "divergence");
  const newFields = fields.filter((field) => field.status === "declared_unknown" && field.observed);
  const runtimeMessage = !fields.length || !checkedFields.length
    ? "Observations are available, but there isn't enough declared model information to compare them."
    : changedFields.length
      ? changedFields.length + " difference(s) in model/provider metadata need reviewing."
      : "The model/provider metadata we could compare matched. Other controls are not verified.";
  const editable = Boolean(editor);
  const tree = recordView(model, { editable, showOverview });

  const after = (
    <>
      {model.audience === "internal" && (!editor || observations || attached || model.use?.consequential) ? (
        <section className="crux-section">
          <div className="crux-check-head"><h3>What&apos;s actually happening?</h3><span>{observations || attached ? "System data available" : "Not connected"}</span></div>
          {observations || attached ? (
            <>
              <p>{observations ? observations + " model observation(s) compared with this version." : attached + " runtime observation(s) attached to this version."}</p>
              <p className={differences ? "crux-caution" : undefined}>{runtimeMessage}</p>
              {changedFields.slice(0, 3).map((field, index) => <p className="crux-caution" key={index}>{field.field === "provider" ? "Provider" : "Model"}: expected {field.declared}; observed {field.observed}</p>)}
              {newFields.slice(0, 2).map((field, index) => <p key={index}>{field.field === "provider" ? "Provider" : "Model"} observed: {field.observed} (not yet declared)</p>)}
              <small>Only recorded provider/model metadata is compared. One run cannot prove how every decision or action works.</small>
            </>
          ) : <p>No runtime evidence is linked to this AI use yet. That doesn&apos;t mean the system has never run.</p>}
        </section>
      ) : null}
      {note ? <p className="crux-note">{note}</p> : null}
      {actions ? <div className="crux-actions">{actions}</div> : null}
      {!editor && <details className={styles.more}>
        <summary>See the full explanation and evidence</summary>
        <CruxReader model={model} framed={false} />
      </details>}
    </>
  );

  return (
    <RecordView
      tree={tree}
      slots={{
        tools: editor?.tools ?? <RecordView tree={toolsList(model)} />,
        declarations: editor?.declarations,
        evidence: editor?.evidence,
        unknowns: editor?.unknowns,
        after,
      }}
    />
  );
}
