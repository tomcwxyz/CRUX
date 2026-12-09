import {isDeclaration,parseDeclaration} from "./declaration";
import { sha256 } from "./portable-record";
export type Row = Record<string, unknown>;
export const rows = (v: unknown): Row[] => Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === "object" && !Array.isArray(x)) : [];
export const str = (v: unknown) => typeof v === "string" ? v : "";
const limit = 5 * 1024 * 1024;
export async function readDisclosure(file: File) {
      if (file.size > limit) throw new Error("Choose a record smaller than 5 MB.");
      let payload = await file.text();
      let declared = "";
      // Extract only the exact escaped payload emitted by CRUX. Never parse or mount imported HTML.
      if (payload.trimStart().startsWith("<")) {
        const p = payload.match(/<pre id="crux-payload"(?: style="white-space:pre-wrap;overflow-wrap:anywhere")?>([\s\S]*?)<\/pre>/);
        const h = payload.match(/<code id="crux-digest">([a-f0-9]{64})<\/code>/);
        if (!p || !h) throw new Error("This HTML does not contain a supported CRUX payload and fingerprint.");
        const entities: Record<string,string> = {"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'"};
        payload = p[1]!.replace(/&(?:amp|lt|gt|quot|#39);/g, m => entities[m] ?? m);
        declared = h[1]!;
      }
      const data: unknown = JSON.parse(payload);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Not a CRUX disclosure.");
      const r = data as Row;
      if(isDeclaration(data)){parseDeclaration(data);return {record:r,digest:await sha256(payload),expected:declared};}
      if (r.format !== "crux-disclosure/0.1" || r.source_format !== "crux-bundle/0.1") throw new Error("Open a CRUX disclosure, not a private working bundle.");
      if (!["public","affected_party","trusted","internal"].includes(str(r.disclosure_level))) throw new Error("Unrecognised disclosure level.");
      for (const key of ["organisations","ai_uses","systems","system_versions","claims","evidence","claim_evidence_links","trace_views","observations"]) {
        if (!Array.isArray(r[key]) || rows(r[key]).length !== (r[key] as unknown[]).length) throw new Error("Invalid collection: "+key);
      }
      return {record:r,digest:await sha256(payload),expected:declared};

}
