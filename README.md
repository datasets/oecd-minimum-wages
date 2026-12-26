The US federal minimum wage of $7.25 an hour is 24% of the median full-time wage, the lowest share of the 32 countries with a 2025 figure. In France and the UK the minimum is 62% of the median, and in Colombia 91%. Statutory minimum wages for 36 countries up to 2025, hourly and annual, adjusted for inflation and converted to US dollars, plus the minimum as a share of median and mean full-time wages, from the OECD. Seven countries, among them the US and France, go back to 1960; the rest start later.

This is a snapshot of OECD's figures as retrieved on 18 December 2026; updated quarterly when OECD publishes new figures (see Upkeep).

## What stands out

- **The US is the outlier.** In 2025 the US federal minimum was 24% of the median full-time wage. The next lowest were Estonia (43%) and Latvia (45%); most countries sit between 45% and 65%.
- **The US federal minimum is worth half what it was in 1968.** In 2025 dollars it peaked at $14.60 an hour in 1968, when it was 55% of the median wage. It has not been raised since 2009, so inflation has cut its value by a third since 2010, from $10.70 to $7.25.
- **Most other countries now pay more.** Adjusted for living costs (PPP), 29 of the other 35 countries pay a higher hourly minimum than the US federal rate, including Poland ($13) and Lithuania ($12). Germany ($17.80), Luxembourg and the UK pay the most.

## Data

### data/minimum-wages.csv

One row per country and year (36 countries, 1,557 rows, 1960–2025; start years vary). A cell is empty where OECD has no figure.

- `country_code`, `country`: ISO 3166-1 alpha-3 code and OECD's name.
- `year`: calendar year.
- `hourly_usd_ppp`, `annual_usd_ppp`: the statutory minimum wage per hour and per year, in 2025 prices (deflated with each country's consumer price index), converted at 2025 US dollar purchasing power parities. Use these to compare countries.
- `hourly_usd_exchange`, `annual_usd_exchange`: the same, converted at 2025 market exchange rates.

Annual figures follow each country's pay conventions: Portugal's, for example, include its 14 monthly payments a year.
- `pct_of_median_wage`: the minimum wage as a percentage of the median earnings of full-time employees. OECD's preferred measure for comparing countries, because it is not pulled up by high earners.
- `pct_of_mean_wage`: the minimum wage as a percentage of mean full-time earnings.

Values are copied unchanged from OECD's two tables, joined on country and year. Brazil, Malta and Peru have real minimum wages but no ratio to the median or mean.

## Caveats

- **One figure per country.** The data do not show minimums that differ within a country. The US figures are the federal minimum. Many states and cities set higher minimums.
- **Countries without a national statutory minimum are not here**, among them Italy, Austria, Switzerland and the Nordic countries.
- **Israel 2000.** OECD gives 0 for both ratios in 2000; the build treats this as missing and leaves the cells empty.

## Source and licence

Source: OECD, "Real minimum wages at constant prices" (dataflow `OECD.ELS.SAE:DSD_EARNINGS@RMW`) and "Minimum relative to average wages of full-time workers" (dataflow `OECD.ELS.SAE:DSD_EARNINGS@MIN2AVE`), version 1.0, retrieved from the OECD Data Explorer API. The same tables can be browsed at https://data-explorer.oecd.org/. `archive/PROVENANCE.md` lists the requests and checksums.

Licence: Creative Commons Attribution 4.0 International (CC BY 4.0) is our licensing choice for this package, not a quotation of an explicit licence designation for these tables. Our assessment is that OECD's data terms permit redistribution and adaptation with attribution: https://www.oecd.org/en/about/terms-conditions.html. Please cite: OECD (2026), Real minimum wages; Minimum relative to average wages of full-time workers, https://data-explorer.oecd.org/ (accessed 2026-12-18). This dataset is a reformatting of OECD's tables and is not an official OECD product.

## Upkeep

Living: a GitHub Actions workflow (`.github/workflows/update.yml`) re-fetches both tables every quarter (14th of January, April, July and October) and rebuilds `data/`. OECD updates these tables periodically. The fetch uses curl, waits 15 seconds between requests and retries when OECD answers 429 or 500. When the data changed and passes the data gate it is committed to main, and an issue asks an agent to update the figures quoted here. The build stops if the structure or the numbers stop making sense, including when OECD moves the price base past 2025. To refresh by hand, run `node scripts/fetch.mjs` and `node scripts/build.mjs`.
