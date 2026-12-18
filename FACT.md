# Fact sheet (for the fact check; excluded from DataHub sync)

Every number in README.md "What stands out", the description and the view title, with the command that reproduces it from `data/minimum-wages.csv`.

```sh
python3 - <<'PY'
import csv
r=list(csv.DictReader(open('data/minimum-wages.csv')))
y=sorted((float(x['pct_of_median_wage']),x['country']) for x in r if x['year']=='2025' and x['pct_of_median_wage'])
print(len(y), y[:3], [t for t in y if t[1] in ('France','United Kingdom','Colombia')], sum(45<=v<=65 for v,_ in y))
us=[(x['year'],float(x['hourly_usd_exchange']),x['pct_of_median_wage']) for x in r if x['country_code']=='USA' and x['hourly_usd_exchange']]
print(max(us,key=lambda t:t[1]), [u for u in us if u[0] in ('2010','2025')])
p=sorted((float(x['hourly_usd_ppp']),x['country']) for x in r if x['year']=='2025' and x['hourly_usd_ppp'])
print(len(p), sum(v>7.25 for v,_ in p), p[-3:], [t for t in p if t[1] in ('Poland','Lithuania')])
PY
```

Expected: 32 countries with a 2025 median ratio; US 24.1, Estonia 42.7, Latvia 44.8; France 62.5, UK 61.9, Colombia 90.5; 26 of 32 between 45 and 65. US peak 1968 at $14.63 (2025 dollars), 55.0% of median; 2010 value $10.71 in 2025 dollars, 2025 value $7.25 (OECD constant 2025 prices, so the 2025 value equals the nominal); 7.25/10.71 = 0.68, a fall of a third. 'Not raised since 2009' is the nominal federal rate (US DOL; July 2009 rise to $7.25), not in this file. PPP 2025: 36 countries, 29 above $7.25; Germany 17.83, Luxembourg 17.75, UK 17.13; Poland 13.01, Lithuania 11.55.
