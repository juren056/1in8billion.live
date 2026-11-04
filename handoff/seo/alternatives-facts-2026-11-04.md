# Comparison-page fact sheet (checked 2026-11-04, Asia/Shanghai)

Use this for the 8 comparison pages (AGENTS.md §10.2a, `docs/SEO-LAYOUT-FINAL.md` §3). The rules:

- Only facts that the compared site states on its own public page, with a link to that page. Say "the site says …", never claim you tested what you did not test.
- No ratings, no "best", no disparagement. The names of other games appear only on these 8 pages.
- The visible review date `<time datetime="YYYY-MM-DD">` is the date the facts were checked. If you can browse at build time, re-check each row and use that date. If you cannot, use the facts below with `datetime="2026-11-04"` and list "re-check comparison facts before launch" under Open questions (the owner re-checks before launch).

| | 1in8b.life (the original "1 in 8 Billion", released 2026-10-05) | 1in8b.app | 1in8billion.live — This One Life / 此生 (this MVP) |
|---|---|---|---|
| Page checked | https://1in8b.life/ | https://1in8b.app/en/ (`/` redirects there) | — |
| What it is | Life simulation: you are born as one of the babies born now and live one life to its end | "Free life simulator": born at random, live one whole life year by year | Novel-like life game: random birth by real birth shares, a wish, 7 chapters, an ending; codex and passport for replay |
| Length / pacing | About 30 min, 1 h or 1.5 h to reach local life expectancy; pause, speed up, Auto mode | About 1 h by default, 30- and 90-minute options; pause or up to 16× | Quick ≈ 3 min or Full ≈ 30 min |
| Birth draw | By number of births per year (or by population, user's choice) | By share of world births in 2023, UN WPP 2024, "across 194 places" | By real birth shares (UN WPP 2024, 2023) among 30 featured countries ≈ 73 % of world births (`data/featured-countries-default.csv`) |
| Data the site names | "172 countries and territories"; UN WPP 2024, UN IGME, World Bank WDI, WHO, UNESCO UIS, UNDP, ILO, UNAIDS, UNODC, UNICEF, FAO, World Happiness Report (mostly via Our World in Data) | UN WPP 2024 (births, life tables, fertility); World Bank and ILO (income, schooling, work, marriage, health) | UN DESA WPP 2024, UN IGME, WHO GHO, World Bank WDI (IHME GBD optional) — every figure cited on `/about/` |
| Price / account | No sign-in wall seen on the home page; mentions shared lives and memorials | Says every life is free, no sign-up or download; the page also offers a paid "keepsake" pack: **US$3.99** (shown as 50 % off US$7.99) | Free, no account, no payment UI; progress stays in the browser, export/import code |
| Languages (hreflang on the home page) | 19: ar, de, en, es, fa, fr, id, it, ja, ko, pl, pt, ru, th, tr, uk, vi, zh-Hans, zh-Hant (+ x-default) | 15: de, en, es, fr, hi, id, ja, ko, ms, pt-BR, ru, th, vi, zh-Hans, zh-Hant (+ x-default) | 11 UI languages; story in zh-CN and en, other languages show the English story with a notice |
| Age note | "made for ages 15 and up"; death, violence, suicide at real rates, never shown in detail, with help links | "Made for ages 15 and up" | Fiction disclaimer on `/about/`; help lines per region (§10.2) |
| Relationship | Its about page lists 1in8billion.live as an unrelated site | Says it is independent, not affiliated with 1in8b.life | Independent; not affiliated with either |

Our own row must describe the shipped build exactly; update it if the build differs (for example if the featured-country list changes).
