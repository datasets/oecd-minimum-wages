// Build data/minimum-wages.csv from archive/rmw.csv and archive/min2ave.csv (OECD SDMX-CSV with labels).
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// One row per country and year. Values copied unchanged from OECD:
//   hourly_usd_ppp, annual_usd_ppp            RMW, PAY_PERIOD=H/A, UNIT_MEASURE=USD_PPP (constant prices)
//   hourly_usd_exchange, annual_usd_exchange  RMW, PAY_PERIOD=H/A, UNIT_MEASURE=USD_EXC (constant prices)
//   pct_of_median_wage, pct_of_mean_wage      MIN2AVE, AGGREGATION_OPERATION=MEDIAN/MEAN
// The build stops if the structure changes, a key is duplicated, a value is out of range,
// a base period other than the expected one appears, a country has two names, or the US 2025
// federal minimum is not $7.25.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_YEAR = "2025";

function parseCSV(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// OECD gives 0 for Israel 2000 in MIN2AVE (both mean and median); Israel's ratio is about 54% in 2001,
// so this is a placeholder for a missing value. It is left out (empty cell). Any other zero stops the build.
const ZERO_AS_MISSING = new Set(["min2ave.csv|ISR|2000"]);
const dropped = [];
const fail = (msg) => { console.error(`build: ${msg}`); process.exit(1); };

function read(file, expect) {
  const [header, ...body] = parseCSV(readFileSync(join(ROOT, "archive", file), "utf8"));
  // Labelled SDMX-CSV repeats column names (code then label); take the first occurrence for codes.
  const col = (name) => { const i = header.indexOf(name); if (i < 0) fail(`${file}: missing column ${name}`); return i; };
  const names = ["STRUCTURE_ID", "REF_AREA", "MEASURE", "UNIT_MEASURE", "PAY_PERIOD", "PRICE_BASE", "AGGREGATION_OPERATION", "SEX", "TIME_PERIOD", "OBS_VALUE", "BASE_PER", "OBS_STATUS", "UNIT_MULT"];
  const C = Object.fromEntries(names.map((n) => [n, col(n)]));
  if (header[C.REF_AREA + 1] !== "Reference area") fail(`${file}: unexpected label column for REF_AREA`);
  const out = [];
  for (const r of body) {
    if (r.length < header.length) continue;
    const o = Object.fromEntries(names.map((n) => [n, r[C[n]]]));
    o.area_label = r[C.REF_AREA + 1];
    for (const [k, v] of Object.entries(expect)) {
      const ok = Array.isArray(v) ? v.includes(o[k]) : o[k] === v;
      if (!ok) fail(`${file}: ${k}=${o[k]}, expected ${v}`);
    }
    if (!/^[A-Z]{3}$/.test(o.REF_AREA)) fail(`${file}: unexpected area ${o.REF_AREA}`);
    if (!/^(19|20)\d\d$/.test(o.TIME_PERIOD)) fail(`${file}: bad year ${o.TIME_PERIOD}`);
    o.value = Number(o.OBS_VALUE);
    if (o.value === 0 && ZERO_AS_MISSING.has(`${file}|${o.REF_AREA}|${o.TIME_PERIOD}`)) { dropped.push(`${o.REF_AREA} ${o.TIME_PERIOD} ${o.AGGREGATION_OPERATION}`); continue; }
    if (!Number.isFinite(o.value) || o.value <= 0) fail(`${file}: bad value ${o.OBS_VALUE} for ${o.REF_AREA} ${o.TIME_PERIOD}`);
    out.push(o);
  }
  return out;
}

const rmw = read("rmw.csv", {
  STRUCTURE_ID: "OECD.ELS.SAE:DSD_EARNINGS@RMW(1.0)", MEASURE: "SM_WG", UNIT_MEASURE: ["USD_PPP", "USD_EXC"],
  PAY_PERIOD: ["A", "H"], PRICE_BASE: "Q", AGGREGATION_OPERATION: "_Z", SEX: "_Z", BASE_PER: BASE_YEAR, OBS_STATUS: "A", UNIT_MULT: "0",
});
// MIN2AVE leaves BASE_PER empty for some observations (Chile, Ireland); it has no price base, so either is fine.
const rel = read("min2ave.csv", {
  STRUCTURE_ID: "OECD.ELS.SAE:DSD_EARNINGS@MIN2AVE(1.0)", MEASURE: "MR_WG_FT", UNIT_MEASURE: "PT_WG_A_SAL_FT",
  PAY_PERIOD: "_Z", PRICE_BASE: "_Z", AGGREGATION_OPERATION: ["MEAN", "MEDIAN"], SEX: "_Z", BASE_PER: ["_Z", ""], OBS_STATUS: "A", UNIT_MULT: "0",
});

const COLS = {
  "RMW|H|USD_PPP": "hourly_usd_ppp", "RMW|A|USD_PPP": "annual_usd_ppp",
  "RMW|H|USD_EXC": "hourly_usd_exchange", "RMW|A|USD_EXC": "annual_usd_exchange",
  "REL|MEDIAN": "pct_of_median_wage", "REL|MEAN": "pct_of_mean_wage",
};
const names = new Map(), rows = new Map();
const put = (o, key) => {
  const col = COLS[key];
  const prev = names.get(o.REF_AREA);
  if (prev && prev !== o.area_label) fail(`two names for ${o.REF_AREA}`);
  names.set(o.REF_AREA, o.area_label);
  const k = `${o.REF_AREA}|${o.TIME_PERIOD}`;
  if (!rows.has(k)) rows.set(k, { country_code: o.REF_AREA, year: o.TIME_PERIOD });
  const row = rows.get(k);
  if (row[col] !== undefined) fail(`duplicate ${col} for ${k}`);
  row[col] = o.OBS_VALUE;
};
for (const o of rmw) put(o, `RMW|${o.PAY_PERIOD}|${o.UNIT_MEASURE}`);
for (const o of rel) {
  if (o.value > 150) fail(`implausible ratio ${o.value} for ${o.REF_AREA} ${o.TIME_PERIOD}`);
  put(o, `REL|${o.AGGREGATION_OPERATION}`);
}

// Sanity: the US federal minimum is $7.25 an hour in 2025 (OECD constant 2025 prices, so the nominal value).
const us = rows.get(`USA|${BASE_YEAR}`);
if (!us || Math.abs(Number(us.hourly_usd_exchange) - 7.25) > 0.01) fail(`US ${BASE_YEAR} hourly minimum is ${us?.hourly_usd_exchange}, expected 7.25`);

const fields = ["country_code", "country", "year", ...Object.values(COLS)];
const q = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const out = [...rows.values()]
  .map((r) => ({ ...r, country: names.get(r.country_code) }))
  .sort((a, b) => a.country.localeCompare(b.country) || a.year.localeCompare(b.year));
const lines = [fields.join(",")].concat(out.map((r) => fields.map((f) => q(r[f] ?? "")).join(",")));
writeFileSync(join(ROOT, "data", "minimum-wages.csv"), lines.join("\n") + "\n");
if (dropped.length !== 2) fail(`expected 2 placeholder zeros (Israel 2000), found ${dropped.join(", ")}`);
console.log(`data/minimum-wages.csv: ${out.length} rows, ${names.size} countries, ${out[0] && Math.min(...out.map((r) => +r.year))}-${Math.max(...out.map((r) => +r.year))}`);
