# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Product Purpose
1in8billion.live is This One Life / 此生, a free browser interactive-fiction game. A birthplace sampled among 30 featured countries leads to a wish, seven chapters, choices and an ending. Quick and Full are reading modes of the same fictional experience.

## Users
Visitors use phones and desktop browsers. There are eleven interface languages: en, zh-CN, zh-TW, ja, ko, es, pt-BR, fr, de, ru and th. Stories ship as complete English and Simplified Chinese versions; other interfaces disclose a whole-story English fallback. No measured demographic or retention claim is implied.

## Operating Context
Current v2 is vanilla static HTML/CSS and ES modules, built by scripts/build-v2.mjs via npm run build. Workers Static Assets serves 85 canonical pages and 843 explicit legacy/normalization redirects. handoff/docs/SEO-LAYOUT-FINAL.md governs public URLs and indexing. APIs, analytics identities and existing infrastructure remain unchanged by UI improvements.

## Capabilities and Constraints
- No account or cloud save. Progress uses cisheng.v1; audio preferences use cisheng:audio-v2.
- Passport exports/imports checksummed CS1 backups; reset and replacement require confirmation.
- Birth data comes from UN WPP 2024, births in 2023. Sampling normalizes within 30 featured countries, covering approximately 73.2% of world births; stories are fiction.
- Preserve seeds, randomness, existing saved lives, probability data and legacy replay recognition.
- Public codex tab/country state may use URL parameters; personal progress never goes into URLs.
- Never replace a life while recovering a failed request. New-life and retry intents remain separate.

## Brand Commitments
Current identity is Stardust: dark space, a gold primary action and warm paper narrative cards. Chinese interfaces use 此生; others use This One Life. Keep the authored globe, synthesized audio, original icons and reduced-motion support. The v1 four-theme documents are historical and archived under handoff-report/legacy-design-context-20261127/.

## Product Principles
1. Begin without registration and give immediate feedback for asynchronous work.
2. Read every choice in full before committing; present progress and recovery clearly.
3. Keep saved lives intact through refresh, failure and navigation.
4. Make passport backup and codex exploration easy to find.
5. Respect reduced motion, keyboard use, localization and the user's audio preferences.

## Evidence on Hand
Current source, 2026-11-27 SEO release evidence and full UI/UX audit under handoff-report/uiux-20261127/. Browser automation is not a substitute for physical-device or screen-reader acceptance. No conversion improvement is claimed without analytics.
