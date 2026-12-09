import type { ReaderStep } from "../lib/reader-model";
import { processFlow } from "../lib/record-view/record";
import { RecordView } from "./record-view";

/** A process is a series of steps, drawn the same way in every view of a record.
 * A human checkpoint is shown only if the canonical reader model has a person
 * directly following an AI step. */
export function ProcessFlow({ steps }: { steps: ReaderStep[]; prominent?: boolean }) {
  return <div className="crux-scope"><RecordView tree={processFlow(steps)} /></div>;
}
