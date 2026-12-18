# Provenance

Retrieved 2026-12-18 by `scripts/fetch.mjs` from the OECD Data Explorer SDMX API (https://sdmx.oecd.org/public/rest/). No key is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; no personal details.

## What was fetched

The script lists the versions of each dataflow and uses the highest (1.0, the only one listed on 2026-12-18), then downloads all of its data as SDMX-CSV with codes and labels, and the structure (`references=all`).

| File | What | Observations |
|---|---|---|
| `rmw.csv` | `OECD.ELS.SAE:DSD_EARNINGS@RMW` v1.0, "Real minimum wages at constant prices" | 5,910 |
| `rmw-structure.xml` | the same, structure | |
| `min2ave.csv` | `OECD.ELS.SAE:DSD_EARNINGS@MIN2AVE` v1.0, "Minimum relative to average wages of full-time workers" | 2,627 |
| `min2ave-structure.xml` | the same, structure | |

`sources.json` records each URL, size, sha256 and the retrieval date. Files are stored as downloaded.

OECD's dataflow descriptions (from the structure files):

- RMW: "Real minimum wages are statutory minimum wages converted into a common hourly and annual pay period for the 30 OECD countries and two other non-member countries for which they are available. Real hourly and annual minimum wages are calculated first by deflating the series using the consumer price index taking 2025 as the base year then converted into common currency units 1) US dollars (USD) and 2) USD using Purchasing Power Parities (PPPs) for private consumption expenditures in 2025." (The data hold 36 countries.)
- MIN2AVE: "[...] the ratio of minimum wages to median earnings of full-time employees. Median rather than mean earnings provide a better basis for international comparisons as it accounts for differences in earnings dispersion across countries. [...] Minimum relative to mean earnings of full-time workers are also provided."

Dimensions: RMW observations all have measure `SM_WG`, price base `Q` (constant prices), base period 2025 and status `A` (normal value); they differ by country, pay period (`A` annual, `H` hourly) and unit (`USD_PPP`, `USD_EXC`). MIN2AVE observations all have measure `MR_WG_FT`, unit `PT_WG_A_SAL_FT` and status `A`; they differ by country and aggregation (`MEDIAN`, `MEAN`). Base period is `_Z` except 90 Chile and Ireland observations where it is empty.

## What the build does

`scripts/build.mjs` reads the code columns by name and pivots the six series into columns, one row per country and year, copying values unchanged. It stops if a dimension takes an unexpected value, an observation is duplicated, a value is not positive or a ratio is above 150%, a country has two names, or the US 2025 hourly minimum is not $7.25. Israel 2000 in MIN2AVE is 0 for both mean and median (Israel's 2001 ratio is 54%); the build treats these two as missing and leaves the cells empty, and stops if any other zero appears.

## Terms of use

OECD's terms page (https://www.oecd.org/en/about/terms-conditions.html) returned HTTP 403 (a Cloudflare challenge) to a scripted request on 2026-12-18, so it is not archived. Earlier OECD datasets in this collection (oecd-average-wages, oecd-personal-income-tax) record a browser reading of it: section 3 gives data reuse terms permitting adaptation and commercial redistribution with attribution, subject to exceptions; it does not explicitly label tables CC BY 4.0, and no term forbids automated download or redistribution.

## Licence

Package licence: Creative Commons Attribution 4.0 International (CC BY 4.0), our licensing choice for this package based on OECD's data reuse terms, not a quotation of an explicit licence designation for these tables. The figures themselves are facts. Credit: OECD, Real minimum wages; Minimum relative to average wages of full-time workers.
