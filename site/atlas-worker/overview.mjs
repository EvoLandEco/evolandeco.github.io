import { JSONParser } from "@streamparser/json";

const trendTables = [
  "records", "topics", "location_memberships", "relationships", "disease_reviews",
  "places", "display_groups", "channels", "organizations", "documents", "areas",
  "diseases", "source_coverage", "report_assessments",
];

function coreView() {
  const tables = Object.create(null);
  const data = { tables };
  const parser = new JSONParser({
    keepStack: false, stringBufferSize: 65536,
    paths: ["$.transport_version", "$.source_export_id", "$.metadata", "$.strings",
      "$.eligibility_record_sets", "$.tables.*.columns", "$.tables.*.encoding",
      ...trendTables.map(name => "$.tables." + name + ".rows")],
  });
  parser.onValue = ({ key, stack, value }) => {
    if (stack.length === 1) data[key] = value;
    else {
      const table = tables[stack[2].key] ??= {};
      table[key] = value;
    }
  };
  function result() {
    const dictionary = data.strings, strings = [], ids = new Map();
    function remap(id) {
      if (!Number.isSafeInteger(id) || typeof dictionary[id] !== "string") throw new Error("Invalid string reference");
      if (!ids.has(id)) { ids.set(id, strings.length); strings.push(dictionary[id]); }
      return ids.get(id);
    }
    data.eligibility_record_sets = data.eligibility_record_sets.map(row => row.map(remap));
    for (const [name, table] of Object.entries(tables)) {
      if (!trendTables.includes(name)) { table.rows = []; continue; }
      for (const row of table.rows) {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === null) continue;
          if (table.encoding[i] === "string") row[i] = remap(row[i]);
          if (table.encoding[i] === "strings") row[i] = row[i].map(remap);
        }
      }
    }
    data.strings = strings;
    return data;
  }
  return { parser, result };
}

function titleView() {
  const data = { texts: [], translations: [], claim_bindings: [] };
  const paths = ["catalogue_scope", "display_version", "full_coverage", "omission_rule",
    "omitted_text_count", "selection_policy", "source_export_id", "source_text_sha256",
    "source_text_version", "unlisted_language_status", "unlisted_language_tag", "unlisted_reason",
    "unlisted_translation_status", "unmapped_scopes", "texts.*", "translations.*"];
  const parser = new JSONParser({ keepStack: false, paths: paths.map(p => "$." + p), stringBufferSize: 65536 });
  parser.onValue = ({ key, stack, value }) => {
    if (stack.length === 1) data[key] = value;
    else if (stack[1].key === "translations") data.translations.push(value);
    else if (value.kind !== "evidence" && value.english_translation_id) data.texts.push(value);
  };
  function result() {
    const ids = new Set(data.texts.map(row => row.id));
    data.translations = data.translations.filter(row => ids.has(row.original_text_id));
    return data;
  }
  return { parser, result };
}

export function project(kind) {
  const { parser, result } = kind === "overview" ? coreView() : titleView();
  return {
    write(chunk) { parser.write(chunk); },
    result() {
      if (!parser.isEnded) parser.end();
      return result();
    },
  };
}

const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");

export async function renderView(body, kind, exportId) {
  const projection = project(kind);
  const digest = new crypto.DigestStream("SHA-256");
  const writer = digest.getWriter();
  let length = 0;
  for await (const chunk of body.pipeThrough(new DecompressionStream("gzip"))) {
    await writer.write(chunk);
    length += chunk.byteLength;
    projection.write(chunk);
  }
  await writer.close();
  const view = projection.result();
  if (view.source_export_id !== exportId) throw new Error("Export mismatch");
  const bytes = new TextEncoder().encode(JSON.stringify(view));
  return { bytes, source: hex(await digest.digest), length, sha256: hex(await crypto.subtle.digest("SHA-256", bytes)) };
}

export async function serveView(request, env, ctx, match, headers) {
  const url = new URL(request.url);
  url.search = "";
  const cache = caches.default;
  const cached = await cache.match(url.href);
  if (cached) return cached;
  const [, exportId, folder, hash, kind] = match;
  const name = kind === "overview" ? "core" : "source-text-display";
  const input = await env.ATLAS.get(`releases/${exportId}/${folder}/${hash}/${name}.json.gz`);
  if (!input) return new Response("Not found", { status: 404, headers });
  const result = await renderView(input.body, kind, exportId);
  if (kind === "titles" && hash !== result.source) return new Response("Invalid source", { status: 502, headers });
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Atlas-Source", result.source);
  headers.set("X-Atlas-Source-Bytes", String(result.length));
  headers.set("X-Atlas-SHA256", result.sha256);
  headers.set("X-Atlas-Bytes", String(result.bytes.length));
  headers.set("Content-Encoding", "gzip");
  const response = new Response(result.bytes, { headers });
  ctx.waitUntil(cache.put(url.href, response.clone()));
  return response;
}
