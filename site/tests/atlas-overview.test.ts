import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { browserFixture } from "./atlas-browser-fixture.mjs";
import { bundle } from "./atlas-fixture";
import { prepareBrowserView, type AtlasBrowserCore } from "../src/lib/atlas-browser";
import { project } from "../atlas-worker/overview.mjs";

async function overview(bytes: Buffer, kind: string) {
  const view = project(kind);
  for (let i = 0; i < bytes.length; i += 8191) view.write(bytes.subarray(i, i + 8191));
  return view.result();
}

test("Trends preserves filtered map, journey and disease selections without the research tables", async () => {
  const map = JSON.parse(readFileSync(".cache/atlas-fixture/map.json", "utf8"));
  const fixture = browserFixture(bundle, map);
  const bytes = Object.entries(fixture.bodies).find(([key]) => key.endsWith("/core.json"))![1] as Buffer;
  const core = JSON.parse(bytes.toString());
  const compact = await overview(bytes, "overview") as AtlasBrowserCore;
  assert.ok(JSON.stringify(compact).length < bytes.length);
  assert.deepEqual(compact.tables["metrics.measures"].rows, []);
  const full = prepareBrowserView(core, fixture.release.export_id);
  const trends = prepareBrowserView(compact, fixture.release.export_id);
  for (const name of ["documents", "records", "places", "relationships", "location_memberships", "disease_reviews", "topics"] as const)
    assert.deepEqual(trends.data[name], full.data[name]);
  const { publication_from: from, publication_until: until } = full.data.snapshot;
  for (const ids of [[], full.data.records.slice(0, 3).map(r => r.id), full.data.records.map(r => r.id)]) {
    const a = full.select(from, until, "publication", null, ids);
    const b = trends.select(from, until, "publication", null, ids);
    for (const field of ["record_ids", "document_ids", "reviewed_chains", "disease_composition", "place_ids", "location_membership_ids", "relationship_ids"] as const)
      assert.deepEqual(b[field], a[field]);
  }
});

test("The title view keeps the exact translation pairs and excludes quotation text", async () => {
  const texts = [{ kind: "document_title", id: "x", english_translation_id: "a" }, { kind: "evidence", id: "y", english_translation_id: "b" }];
  const translations = [{ id: "b", original_text_id: "y" }, { id: "a", original_text_id: "x", text: "Report" }];
  const data = await overview(Buffer.from(JSON.stringify({ translations, texts, claim_bindings: [{ text_id: "y" }] })), "titles");
  assert.ok("texts" in data);
  assert.deepEqual(data.texts, [texts[0]]);
  assert.deepEqual(data.translations, [translations[1]]);
  assert.deepEqual(data.claim_bindings, []);
});

test("The compact response must identify the verified source and match its own digest", async () => {
  const { viewDescriptor } = await import("../src/lib/atlas-json");
  const source = { sha256: "a".repeat(64), bytes: 42 };
  const headers = new Headers({ "X-Atlas-Source": source.sha256, "X-Atlas-Source-Bytes": "42", "X-Atlas-SHA256": "b".repeat(64), "X-Atlas-Bytes": "12" });
  assert.deepEqual(viewDescriptor(headers, source), { sha256: "b".repeat(64), bytes: 12 });
  for (const [name, value] of [["X-Atlas-Source", "c".repeat(64)], ["X-Atlas-Source-Bytes", "43"], ["X-Atlas-SHA256", "invalid"], ["X-Atlas-Bytes", "-1"]]) {
    const bad = new Headers(headers);
    bad.set(name, value);
    assert.throws(() => viewDescriptor(bad, source));
  }
});
