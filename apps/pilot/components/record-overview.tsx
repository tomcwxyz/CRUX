import type { ReaderModel } from "../lib/reader-model";
import { recordOverview } from "../lib/record-view/record";
import { RecordView } from "./record-view";

/** The same process-first heading for examples, drafts and disclosure previews. */
export function RecordOverview({ model, kicker = "The process at a glance" }: { model: ReaderModel; kicker?: string }) {
  return <div className="crux-scope"><RecordView tree={recordOverview(model, kicker)} /></div>;
}
