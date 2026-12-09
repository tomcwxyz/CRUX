import type { CruxDisclosureBundle } from "@crux/formats";
import { portableRecord } from "./portable-record";
import { recordEmbed } from "./portable-presentation";

/** A website embed: the same record view, with detail folded under the overview. */
export async function portableEmbed(record: CruxDisclosureBundle) {
  if (record.disclosure_level !== "public") throw new Error("Only public disclosures can be embedded.");
  const {hash, json} = await portableRecord(record);
  return { fragment: recordEmbed(record, hash), json, hash };
}
