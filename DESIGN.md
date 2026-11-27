---
name: 1in8billion.live
description: Shipped v2 Stardust interactive-fiction design system
colors:
  space: "#04060D"
  ink: "#0A1020"
  surface: "#ffffff0b"
  line: "#ffffff1a"
  text: "#F2EEE6"
  mut: "#9AA3B5"
  paper: "#F4EADA"
  paper-2: "#E8D9BF"
  paper-ink: "#1B1715"
  paper-mut: "#6E604D"
  origin: "#3CC8B0"
  luck: "#9B8CFF"
  choice: "#F4B942"
  ritual: "#E2532F"
  stamp: "#C8442F"
  wax: "#9C1E24"
typography:
  display:
    fontFamily: '"Noto Serif CJK SC", "Instrument Serif", serif'
    fontSize: 'clamp(32px, 5vw, 58px)'
    lineHeight: 1.3
  body:
    fontFamily: 'Inter, "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 16px
    lineHeight: 1.7
  reading:
    fontFamily: '"Noto Serif CJK SC", "Instrument Serif", serif'
    fontSize: 16.5px
    lineHeight: 1.95
  label:
    fontFamily: 'Inter, system-ui, sans-serif'
    fontSize: 14px
    lineHeight: 1.5
rounded:
  control: 10px
  surface: 16px
  paper: 24px
  pill: 999px
spacing:
  small: 8px
  control-gap: 12px
  content-inset: 24px
  section: 48px
---

# Design System: This One Life / 此生

## Scope and source of truth
Current v2 only: 85 pages in eleven interface languages. Runtime colors and motion live in site/css/tokens.css; site.css, reference-app.css and reference-adapter.css retain the authored visual grammar. ux-repairs.css is the final targeted task-surface layer. Codex additionally loads reference-codex.css. The build does not ship old root CSS or site/css/game.css. Historical four-theme context is archived, not an active specification.

## Visual world
Space #04060D, warm text #F2EEE6, muted text #9AA3B5, gold choice #F4B942. Origin teal and chance violet are stable cause colors, not arbitrary decoration. Warm paper uses #F4EADA with #1B1715 ink. The globe and paper/poster artwork carry the identity; do not replace them with generic dashboards or stock photos.

## Typography and density
Use the installed/local-script stacks already shipped; do not add font downloads without a budget decision. Body remains at least 16px. Choices are 14px or larger, fully wrapped and never line-clamped. Task counts and location labels use 13px or larger; decorative MRZ and print artwork may use smaller type. Preserve readable measure, visible focus and native dark form controls.

## Task surfaces
- Home is an immersive invitation with one primary start action and an explicit Quick/Full choice.
- Play is an experience/read surface: all choice text is visible; an inner reading page explains its scrolling/progress. Loading, failure and retry are named states. Retry retains the original life.
- Codex is an operate surface: public tab/country state survives refresh/back, countries are searchable and selectable without a 30-item horizontal strip.
- Passport is an operate surface: backup/restore is near the heading, empty states are content-sized, personal history remains local. Import/reset keep explicit confirmation.
- Ending presents save/share, then disclosures for review and another life. Advanced actions remain available without competing with the primary save action.
- Comparison tables preserve native semantics, scrolling and a pinned feature column on narrow screens.

## States, accessibility and motion
Normal, focus, pressed, disabled, pending, error and empty states are part of each component. Named controls, skip link and keyboard tab/radio support remain. Preserve the authored birth ritual, skip control, synthesized sound and per-device preferences. Reduced-motion and soft mode keep transitions understandable and quiet. No new decorative motion is introduced by UX repairs.

## Intentional exceptions
Paper corners, constellation artwork, subdued striped locked cards, original cause borders and authored stamp/birth easing are incumbent product choices, not automatically bugs because a generic detector dislikes them. Detector scans must target the actual build dependencies; warnings are reviewed in context. Contrast and task readability still require browser evidence.

## Verification
Run npm run verify, targeted failure/retry and saved-progress regressions, responsive checks with real translated copy, keyboard and axe. Browser-viewports are not physical-device or screen-reader certification. SEO URL/indexing rules remain governed by handoff/docs/SEO-LAYOUT-FINAL.md.
