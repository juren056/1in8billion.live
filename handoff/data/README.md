# data/ — real-data starters for M4 (AGENTS.md §5.1, §11)

| file | what | how Codex uses it |
|---|---|---|
| `featured-countries-default.csv` | **Default list of the 30 featured countries** (decided default, the owner may swap countries later). Rule from AGENTS.md §5.1: the 7 legacy `?country=` countries (Japan, India, United States, South Korea, China, Nigeria, Taiwan) + Bangladesh (prototype sample) + the countries with the most births in 2023 until there are 30. Columns: ISO codes, the frozen slug from `seo/country-slugs.csv`, UN WPP location name and LocID, world rank by births, births 2023 (thousands), share of world births, and the sampling weight renormalised within the 30. | Copy into `content/data/featured-countries.json` (keep `source: "un-wpp-2024"` and `year: 2023` on every figure). Use `weight_within_30_pct` for birth sampling; X on `/about/` = **73.2 %** (these 30 countries had 96.66 million of the 132.11 million births in 2023). |
| `sources-starter.json` | the allowed sources (UN DESA WPP 2024, UN IGME, WHO GHO, World Bank WDI, IHME GBD) with dataset, indicator codes, URL/API, licence, citation text | Start `content/data/sources.json` from it; `/about/` shows the sources table (source, indicator, year, URL). |

Source of the numbers in the CSV: UN DESA, *World Population Prospects 2024*, Demographic Indicators, Medium variant, year 2023 (column `Births`, world total 132,110,264), file `WPP2024_Demographic_Indicators_Medium.csv.gz` from https://population.un.org/wpp/ (downloaded 2026-11-04). If you have network access, you may re-derive the table from that file (same year, same rule); if not, use the CSV as is — it is already cited.

Notes:
- Taiwan is in UN WPP ("China, Taiwan Province of China") but not in World Bank or WHO data. For Taiwan, show only WPP figures; leave other indicators out (§11: no figure without an allowed source).
- Several featured countries (Afghanistan, Yemen, Sudan, DR Congo …) have conflict or high child mortality. Story events must be plausible and respectful, never sensational; the about page says the story is fiction.
- The 30-country sample is for the MVP only; v2 regional packs (≈ 172 countries) use the same slugs.
