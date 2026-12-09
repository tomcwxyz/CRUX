import { recordSansWoff2, recordSerifWoff2 } from "./fonts";

/**
 * Styles for every view of a record. The app injects this once (app/layout.tsx);
 * downloads, hosted pages and embeds carry it inline. Rules are scoped to
 * .crux-record / .crux-page so an embed cannot leak into, or be broken by, the
 * host page. Token values mirror app/globals.css (checked by a test).
 */
export const recordTokens = {
  paper: "#eef0eb",
  paperDeep: "#e2e6df",
  surface: "#fbfcf9",
  surfaceRaised: "#ffffff",
  ink: "#17211d",
  muted: "#4f5853",
  subtle: "#6a726d",
  line: "#d4d9d3",
  lineStrong: "#a9b0aa",
  says: "#34478f",
  shows: "#276146",
  happened: "#85540c",
  unknown: "#59606b",
  ai: "#f1dc6a",
  aiSoft: "#faf3c8",
  aiEdge: "#8a7612",
  aiInk: "#5a4c06",
  attention: "#a2352a",
} as const;

const t = recordTokens;
const serif = '"Newsreader Variable","Newsreader",Georgia,"Times New Roman",serif';
const sans = '"Atkinson Hyperlegible Next Variable","Atkinson Hyperlegible Next",system-ui,-apple-system,"Segoe UI",sans-serif';

export const recordCss = `
.crux-record,.crux-page,.crux-scope,.crux-embed-scope{--cr-paper:${t.paper};--cr-paper-deep:${t.paperDeep};--cr-surface:${t.surface};--cr-raised:${t.surfaceRaised};--cr-ink:${t.ink};--cr-muted:${t.muted};--cr-subtle:${t.subtle};--cr-line:${t.line};--cr-line-strong:${t.lineStrong};--cr-says:${t.says};--cr-shows:${t.shows};--cr-happened:${t.happened};--cr-unknown:${t.unknown};--cr-ai:${t.ai};--cr-ai-soft:${t.aiSoft};--cr-ai-edge:${t.aiEdge};--cr-ai-ink:${t.aiInk};--cr-attention:${t.attention};--cr-serif:${serif};--cr-sans:${sans}}
.crux-record{box-sizing:border-box;width:100%;min-width:0;max-width:1240px;margin:0 auto;padding:clamp(20px,3.6vw,48px);background:var(--cr-raised);color:var(--cr-ink);border:1px solid var(--cr-line);border-radius:20px;box-shadow:0 1px 2px rgba(23,33,29,.05),0 10px 30px -18px rgba(23,33,29,.22);font:400 16px/1.55 var(--cr-sans);text-align:left;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased}
.crux-record *,.crux-record *::before,.crux-record *::after{box-sizing:border-box}
.crux-record p{margin:0 0 10px}.crux-record p:last-child{margin-bottom:0}
.crux-record h2,.crux-record h3{font-family:var(--cr-serif);font-weight:400;color:var(--cr-ink);letter-spacing:-.018em;text-wrap:balance}
.crux-record a{color:var(--cr-ink);text-underline-offset:3px}
.crux-record small{display:block;color:var(--cr-muted);font-size:13px;line-height:1.45;margin-top:6px}
.crux-record details>summary{cursor:pointer;font-weight:650;font-size:14px}
.crux-record :focus-visible{outline:2px solid var(--cr-ink);outline-offset:3px;border-radius:4px}

.crux-overview{margin-bottom:8px}
.crux-record-header{display:flex;flex-direction:column;gap:12px;margin-bottom:28px}
.crux-record-intro{max-width:760px;min-width:0}
.crux-kicker{display:block;font-size:14px;font-weight:650;color:var(--cr-muted)}
.crux-record .crux-title{font-size:clamp(34px,4.4vw,56px);line-height:1.05;margin:8px 0 12px;letter-spacing:-.028em}
.crux-record .crux-summary{color:var(--cr-muted);font-size:clamp(16px,1.5vw,18px);line-height:1.55;margin:0}
.crux-impact{align-self:flex-start;border:1px solid color-mix(in srgb,var(--cr-attention) 38%,transparent);background:color-mix(in srgb,var(--cr-attention) 8%,transparent);color:var(--cr-attention);border-radius:999px;padding:4px 12px;font-size:12px;font-weight:650}
.crux-missing{color:var(--cr-muted);padding:20px;border:1px dashed var(--cr-line-strong);border-radius:14px}

.crux-flow-wrap{container-type:inline-size;width:100%;min-width:0}
.crux-flow{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(18px,3cqw,40px);list-style:none;padding:6px 0 16px;margin:0;align-items:stretch}
.crux-flow-item{position:relative;min-width:0;display:flex;margin:0}
.crux-step{position:relative;width:100%;min-width:0;min-height:160px;display:flex;flex-direction:column;gap:8px;padding:clamp(14px,1.8cqw,22px);background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:14px}
.crux-step-role{font-size:12px;font-weight:700;color:var(--cr-muted);line-height:1.25}
.crux-step-name{display:block;font:400 clamp(17px,2.2cqw,24px)/1.25 var(--cr-serif);letter-spacing:-.018em}
.crux-record .crux-step-description{font-size:13px;line-height:1.45;color:var(--cr-muted);margin:0}
.crux-step[data-role=ai]{background:var(--cr-ai-soft);border:1.5px solid var(--cr-ai-edge)}
.crux-step[data-role=ai] .crux-step-role{color:var(--cr-ai-ink)}
.crux-step[data-role=person],.crux-step[data-role=decision]{background:var(--cr-raised);border:1.5px solid var(--cr-ink)}
.crux-step[data-role=action]{border-style:dashed;border-color:var(--cr-line-strong)}
.crux-handoff{align-self:flex-start;margin-top:auto;padding:4px 8px;background:var(--cr-ai);color:var(--cr-ai-ink);border-radius:6px;font-size:12px;font-weight:700;line-height:1.2}
.crux-connector{position:absolute;top:50%;left:calc(-1 * clamp(18px,3cqw,40px));width:clamp(18px,3cqw,40px);transform:translateY(-50%);display:flex;justify-content:center;color:var(--cr-muted);font-size:20px;pointer-events:none}
.crux-connector[data-handoff=true]{color:var(--cr-ink)}
@container (max-width:680px){.crux-flow{grid-auto-flow:row;grid-auto-columns:auto;gap:22px}.crux-step{min-height:0;padding:16px 18px;gap:6px}.crux-step-name{font-size:clamp(18px,4.4cqw,23px)}.crux-handoff{margin-top:4px}.crux-connector{top:-22px;left:20px;width:22px;transform:rotate(90deg);font-size:17px}}
@container (max-width:940px){.crux-flow[data-steps="5"],.crux-flow[data-steps="6"],.crux-flow[data-steps="7"],.crux-flow[data-steps="8"]{grid-auto-flow:row;grid-auto-columns:auto;gap:22px;max-width:640px}.crux-flow[data-steps="5"] .crux-step,.crux-flow[data-steps="6"] .crux-step,.crux-flow[data-steps="7"] .crux-step,.crux-flow[data-steps="8"] .crux-step{min-height:0}.crux-flow[data-steps="5"] .crux-connector,.crux-flow[data-steps="6"] .crux-connector,.crux-flow[data-steps="7"] .crux-connector,.crux-flow[data-steps="8"] .crux-connector{top:-22px;left:20px;width:22px;transform:rotate(90deg)}}

.crux-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0 0;padding-top:22px;border-top:1px solid var(--cr-line)}
.crux-facts>div{min-width:0;padding:0 20px;border-left:1px solid var(--cr-line)}
.crux-facts>div:first-child{padding-left:0;border-left:0}
.crux-facts dt,.crux-case-facts dt{font-size:12px;font-weight:700;color:var(--cr-muted);margin-bottom:6px}
.crux-facts dd{margin:0;font:400 clamp(17px,1.8vw,22px)/1.3 var(--cr-serif)}

.crux-tools{border-top:1px solid var(--cr-line);margin-top:24px;padding:16px 0}
.crux-tools ul{padding-left:20px;margin:10px 0 0}.crux-tools li{font-size:14px;margin:4px 0}

.crux-check,.crux-section{border-top:1px solid var(--cr-line);padding:24px 0 8px}
.crux-check-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:14px}
.crux-check-head h3,.crux-section>h3{font-size:clamp(22px,2.5vw,29px);line-height:1.15;margin:0}
.crux-check-head span{color:var(--cr-muted);font-size:13px}
.crux-section>h3{margin-bottom:12px}
.crux-section ul{padding-left:20px;margin:0}.crux-section li{margin:6px 0}
.crux-reasoning{border:1px solid var(--cr-line);border-radius:20px;overflow:hidden;background:var(--cr-surface)}
.crux-reason{position:relative;display:grid;grid-template-columns:minmax(120px,.3fr) minmax(0,1fr);gap:18px;padding:22px 22px 22px 26px;border-top:1px solid var(--cr-line)}
.crux-reason:first-child{border-top:0}
.crux-reason::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--cr-state)}
.crux-reason[data-state=says]{--cr-state:var(--cr-says)}.crux-reason[data-state=shows]{--cr-state:var(--cr-shows)}.crux-reason[data-state=happened]{--cr-state:var(--cr-happened)}
.crux-reason[data-state=unknown]::before{background:repeating-linear-gradient(180deg,var(--cr-unknown) 0 6px,transparent 6px 11px)}
.crux-reason-body{min-width:0}
.crux-edit-slot{grid-column:2;min-width:0}
.crux-state{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;line-height:1.4}
.crux-state::before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;background:currentColor;margin-right:8px;vertical-align:-1px}
.crux-state[data-state=says]{color:var(--cr-says)}.crux-state[data-state=shows]{color:var(--cr-shows)}.crux-state[data-state=happened]{color:var(--cr-happened)}.crux-state[data-state=unknown]{color:var(--cr-unknown)}
.crux-state[data-state=unknown]::before{background:transparent;border:1.5px dashed currentColor}
.crux-state span{display:block;margin-top:6px;font-size:13px;font-weight:400;letter-spacing:0;color:var(--cr-muted)}
p .crux-state,.crux-case-note .crux-state{display:inline}
.crux-evidence-list{display:grid;gap:14px}
.crux-evidence{border-left:3px solid var(--cr-shows);padding-left:12px}
.crux-evidence[data-tone=caution]{border-left-color:var(--cr-happened)}
.crux-evidence[data-tone=unlinked]{border-left-style:dashed;border-left-color:var(--cr-line-strong)}
.crux-source{display:inline-block;margin-top:6px;font-size:13px;font-weight:650}
.crux-record .crux-caution{color:var(--cr-attention);font-size:14px;font-weight:650;margin-top:12px}
.crux-record .crux-note{color:var(--cr-muted);font-size:14px;margin-top:14px}

.crux-case{margin:20px 0;padding:20px 22px;border:1px solid var(--cr-line);border-left:4px solid var(--cr-happened);border-radius:14px;background:color-mix(in srgb,var(--cr-happened) 7%,var(--cr-raised))}
.crux-case-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;margin:14px 0}
.crux-case-facts dd{margin:0}
.crux-record .crux-case-note{margin:16px 0;padding:14px 18px;border-left:3px solid var(--cr-happened);border-radius:0 10px 10px 0;background:color-mix(in srgb,var(--cr-happened) 7%,var(--cr-raised));font-size:14px}
.crux-fold{border-top:1px solid var(--cr-line);margin-top:20px;padding-top:16px}.crux-fold>summary{font-size:15px}.crux-fold[open]>summary{margin-bottom:8px}
.crux-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:16px 0 0}
.crux-digest{display:block;padding:10px 12px;border-radius:10px;background:var(--cr-paper);font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere}
.crux-record pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--cr-paper);padding:14px;border-radius:10px;max-height:420px;overflow:auto}

@media (max-width:650px){
.crux-record{padding:20px 16px;border-radius:14px}
.crux-facts{grid-template-columns:1fr;gap:14px;padding-top:18px}
.crux-facts>div,.crux-facts>div:first-child{padding:0 0 12px;border-left:0;border-bottom:1px solid var(--cr-line)}
.crux-facts>div:last-child{border-bottom:0;padding-bottom:0}
.crux-reason{grid-template-columns:1fr;gap:8px;padding:16px 16px 16px 20px}
.crux-edit-slot{grid-column:1}
.crux-state span{display:inline;margin-left:8px}
.crux-check-head{flex-direction:column;gap:2px}
.crux-case-facts{grid-template-columns:1fr}
}

.crux-embed-scope{display:grid;gap:10px;color:var(--cr-ink);font:400 15px/1.55 var(--cr-sans)}
.crux-embed-scope .crux-record{max-width:100%;box-shadow:none;padding:clamp(16px,3vw,28px);font-size:15px}
.crux-embed-scope .crux-record .crux-title{font-size:clamp(26px,4vw,38px)}
.crux-embed-mark{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font:400 12px/1.4 var(--cr-sans);color:var(--cr-muted)}

/* Page shell for downloaded and hosted records: mirrors the app header. */
.crux-page{margin:0;min-height:100vh;background:var(--cr-paper);color:var(--cr-ink);font:400 16px/1.55 var(--cr-sans)}
.crux-page main{max-width:1240px;margin:0 auto;padding:16px clamp(16px,4vw,56px) 64px}
.crux-topbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0 22px;margin-bottom:32px;border-bottom:1px solid var(--cr-line)}
.crux-brand{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.crux-wordmark,.crux-embed-mark b{display:inline-flex;align-items:center;gap:10px;font:500 clamp(26px,3vw,34px)/1 var(--cr-serif);letter-spacing:-.01em;color:var(--cr-ink)}
.crux-embed-mark b{font-size:15px;gap:6px}
.crux-wordmark::before,.crux-embed-mark b::before{content:"";width:.78em;height:.78em;flex:none;border-radius:3px;background:linear-gradient(var(--cr-says),var(--cr-says)) 0 0/50% 50% no-repeat,linear-gradient(var(--cr-shows),var(--cr-shows)) 100% 0/50% 50% no-repeat,linear-gradient(var(--cr-happened),var(--cr-happened)) 0 100%/50% 50% no-repeat,linear-gradient(var(--cr-unknown),var(--cr-unknown)) 100% 100%/50% 50% no-repeat;box-shadow:inset 0 0 0 1.5px var(--cr-paper)}
.crux-tag{font-size:14px;color:var(--cr-muted);font-weight:500;padding-left:12px;border-left:1px solid var(--cr-line-strong);line-height:1.2}
.crux-meta{color:var(--cr-muted);font-size:14px;text-align:right}
.crux-page footer{max-width:1240px;margin:20px auto 0;color:var(--cr-muted);font-size:13px}
@media (max-width:620px){.crux-topbar{flex-direction:column;align-items:flex-start;gap:6px}.crux-meta{text-align:left}}
@media print{.crux-page{background:#fff}.crux-page main{padding:0}.crux-record{border:0;box-shadow:none;padding:0}.crux-record details{display:none}.crux-reason,.crux-case,.crux-section{break-inside:avoid}}
`;

/** @font-face rules with the fonts inlined, for documents that must work offline. */
export const recordFontFaces = () =>
  '@font-face{font-family:"Newsreader Variable";font-style:normal;font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,' + recordSerifWoff2 + ') format("woff2")}' +
  '@font-face{font-family:"Atkinson Hyperlegible Next Variable";font-style:normal;font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,' + recordSansWoff2 + ') format("woff2")}';
