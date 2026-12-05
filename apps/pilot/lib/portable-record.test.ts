import { describe, expect, it } from "vitest";
import type { CruxDisclosureBundle } from "@crux/formats";
import { portableRecord } from "./portable-record";

describe("portable record", () => {
  it("renders an offline disclosure without executable user content", async () => {
    const record = {
      format: "crux-disclosure/0.1", source_format: "crux-bundle/0.1",
      generated_at: "2026-12-04T00:00:00Z", disclosure_level: "public",
      organisations: [], ai_uses: [], systems: [], system_versions: [],
      claims: [], evidence: [], claim_evidence_links: [], evaluation_definitions: [],
      evaluation_runs: [], evaluation_cases: [], observations: [], trace_views: []
    } satisfies CruxDisclosureBundle;
    const result = await portableRecord(record);
    expect(result.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.html).toContain(result.hash);
    expect(result.html).toContain("Unsigned export");
    expect(result.html).toContain("No evidence disclosed.");
    expect(result.html).not.toContain("<script");
    const hostile = { ...record, organisations: [{ id: "test", name: "<script>alert(1)</script>" }] };
    const rendered = await portableRecord(hostile);
    expect(rendered.html).not.toContain("<script");
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.hash).not.toBe(result.hash);
  });
});
