import type { ReaderModel } from "../lib/reader-model";
import { ProcessFlow } from "./process-flow";
import styles from "./simple-examples.module.css";

/** The same process-first heading for examples, drafts and disclosure previews. */
export function RecordOverview({model,kicker="The process at a glance"}:{model:ReaderModel;kicker?:string}){
  const authority=model.decisions[0]?.authority ?? model.humanCheckpoint ?? model.canActAlone;
  const lastStep=model.process?.steps.at(-1)?.name;
  return (
          <div className={styles.overviewContent} aria-label="The AI process">
            <header className={styles.overviewHeader}>
              <div className={styles.overviewIntro}>
                <span className={styles.kicker}>{kicker}</span>
                <h2>{model.use?.name}</h2>
                <p>{model.use?.summary ?? "No plain-language description has been recorded."}</p>
              </div>
              {model.use?.consequential ? <span className={styles.impact}>May materially affect people</span> : null}
            </header>

            {model.process?.steps.length ? (
              <ProcessFlow steps={model.process.steps} prominent />
            ) : (
              <p className={styles.missing}>There is no process diagram available in this view yet.</p>
            )}

            <dl className={styles.takeaways}>
              <div>
                <dt>What AI does</dt>
                <dd>{model.aiCan.join(" · ") || "Not yet recorded"}</dd>
              </div>
              <div>
                <dt>Who decides or acts</dt>
                <dd>{authority || "Not yet recorded"}</dd>
              </div>
              <div>
                <dt>What follows</dt>
                <dd>{lastStep ?? "Not yet recorded"}</dd>
              </div>
            </dl>

          </div>
  );
}
