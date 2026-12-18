// Download OECD minimum wage data from the OECD Data Explorer SDMX API
// (https://sdmx.oecd.org/public/rest/, no key) into archive/.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Two dataflows, both small, downloaded whole:
//   OECD.ELS.SAE:DSD_EARNINGS@RMW      "Real minimum wages at constant prices" (annual and hourly,
//                                      constant prices, at USD PPPs and at USD exchange rates)
//   OECD.ELS.SAE:DSD_EARNINGS@MIN2AVE  "Minimum relative to average wages of full-time workers"
//                                      (minimum wage as a percentage of the mean and the median)
// Writes archive/rmw.csv, archive/min2ave.csv (SDMX-CSV with labels), their structures
// (*-structure.xml) and archive/sources.json (URL, bytes, sha256, date).
// Requests carry an identified User-Agent with a project contact; no personal details.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVE = join(dirname(fileURLToPath(import.meta.url)), "..", "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const API = "https://sdmx.oecd.org/public/rest";
const AGENCY = "OECD.ELS.SAE";
const FLOWS = [["DSD_EARNINGS@RMW", "rmw"], ["DSD_EARNINGS@MIN2AVE", "min2ave"]];

const sha = (b) => createHash("sha256").update(b).digest("hex");

// curl, not Node's fetch: OECD answers Node's HTTP/1.1 client with HTTP 500 on larger files and to
// GitHub Actions runners. It also rate-limits with 429 or 500, so space requests 15 s apart and
// retry with back-off. Pattern: datasets/plastic-waste-by-country, datasets/oecd-average-wages.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  await pause(15000);
  const args = ["-sS", "--fail", "--compressed", "-L", "-A", UA];
  for (let attempt = 1; ; attempt++) {
    try {
      return execFileSync("curl", [...args, url], { maxBuffer: 256 * 1024 * 1024 });
    } catch (e) {
      if (attempt >= 8) throw new Error(`${url}: ${String(e.stderr ?? e.message).trim()}`);
      await pause(30000 * attempt);
    }
  }
}

async function latestVersion(id) {
  const xml = (await get(`${API}/dataflow/${AGENCY}/${id}/all`)).toString("utf8");
  const versions = [...xml.matchAll(/<structure:Dataflow [^>]*version="([^"]+)"/g)].map((m) => m[1]);
  if (!versions.length) throw new Error(`no versions listed for ${id}`);
  const n = (v) => v.split(".").map(Number);
  versions.sort((a, b) => { const [x, y] = [n(a), n(b)]; for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; });
  return { latest: versions.at(-1), all: versions };
}

const files = [];
const save = (name, buf, url, extra = {}) => {
  writeFileSync(join(ARCHIVE, name), buf);
  files.push({ name, url, bytes: buf.length, sha256: sha(buf), ...extra });
};

for (const [flow, stem] of FLOWS) {
  const { latest: version, all } = await latestVersion(flow);
  const dataUrl = `${API}/data/${AGENCY},${flow},${version}/all?dimensionAtObservation=AllDimensions&format=csvfilewithlabels`;
  const data = await get(dataUrl);
  const text = data.toString("utf8");
  if (!/^(STRUCTURE|DATAFLOW),/.test(text)) throw new Error(`not SDMX-CSV: ${text.slice(0, 120)}`);
  const rows = text.trim().split("\n").length - 1;
  save(`${stem}.csv`, data, dataUrl, { dataflow: `${AGENCY}:${flow}(${version})`, versionsListed: all, rows });
  const structureUrl = `${API}/dataflow/${AGENCY}/${flow}/${version}?references=all`;
  save(`${stem}-structure.xml`, await get(structureUrl), structureUrl, { dataflow: `${AGENCY}:${flow}(${version})` });
  console.log(`${flow} v${version} (versions listed: ${all.join(", ")}): ${rows} observations`);
}

writeFileSync(
  join(ARCHIVE, "sources.json"),
  JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), userAgent: UA, files }, null, 2) + "\n",
);
