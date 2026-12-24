---
name: Bhavya Foundation
anchors:
  forest: "#0e382e"
  evergreen: "#071c16"
  ivory: "#f7f4ec"
  gold: "#d4af37"
  sage: "#8a9a8b"
  charcoal: "#24342c"
---

# Bhavya Foundation — DESIGN.md

Canonical design artefact for the canonical app (`apps/ai-institute`).
Format adopted from the awesome-design-md / Google Stitch DESIGN.md grammar;
no brand tokens copied. Founder references and truth override every generic
recommendation: Antigravity restraint × Shopify Renaissance chapters,
adaptive colour, honest status. ui-ux-pro-max is a research/checklist input,
never the look.

## Overview

Calm first screen: one headline, two distinct paths, particle-dash field,
official logo undistorted. Then themed chapters (Roman numerals, honest
status at the claim). Premium = restraint + scale contrast + real
licence-free photography + purposeful motion. Never invent impact,
students, partners, registration, or labs that do not exist. The Foundation
is not yet registered; the first community lab is planned.

## Adaptive Colour — fruit/nature-object method

Colour derives from the information. Each mission/lesson/chapter picks one
Himalayan/natural object; its parts map to fixed semantic tokens
(`--scene-surface`, `--scene-ink`, `--scene-accent`, `--scene-support`).
Components name jobs, never colours. Body pairs ≥ 4.5:1, large/graphics
≥ 3:1 (WCAG 2.2 AA). A failing colour keeps its hue and moves lightness.
Record object + tokens + ratios here — audit trail, not hardcoded palette.

| Object | Use | Surface | Ink (ratio) | Accent (ratio) | Support (ratio) |
| --- | --- | --- | --- | --- | --- |
| Deodar | Forest / OS / lab | #F4F1E6 | #1E2B22 (13.04) | #8A5A12 (5.23) | #5F7355 (4.56) |
| Peach/apricot orchard | Knowledge warmth | #FFF3E8 | #3B2318 (13.36) | #B5341F (5.53) | #4C6B3C (5.53) |
| Buransh + slate | AI Institute / ethics | #F6EFE3 | #2E1B33 (13.91) | #9E2A4E (6.35) | #5C3D2E (8.50) |

Ratios are ink/accent/support on surface, verified 2026-12-22. Highlight
colours (resin-gold, peach flesh, buransh gold) are decoration/fills only,
never text. Green and ivory are anchors, not the only colours.

## Typography

Georgia/system serif display (no external font fetch), system sans body,
Devanagari fallback for Hindi/Hinglish. Base 16px, line-height ≥ 1.5 body,
violent scale contrast in display, tight tracking on headlines.

## Layout

Mobile-first 375 → 768 → 1024 → 1440, no horizontal scroll, broken
editorial grids with disciplined alignment, chapter rail on desktop,
progress on mobile, hero = product/index itself, max two primary CTAs.

## Elevation

Liquid glass only where it clarifies hierarchy (nav, preview, dialog).
Hairlines over card grids. Soft diffuse shadows, restrained.

## Shapes & Imagery

Licence-free brand-fit photography only, credited. Official B logo
supplied original, proportions preserved, never redesigned; prefer the
8 KB SVG over the 816 KB PNG. SVG icons, no emoji as icons. Robot guide
"Bhavya" is an original mascot, clearly a robot.

## Components

Touch targets ≥ 44×44px, visible focus rings, status chips beside the
claim they qualify, source-cited metrics, attribute filters over
12 items, dialog/toast/accordion/tab patterns from free/MIT libraries
(beUI, EvilCharts, UIArc, Transitions.dev core, Bencho free, BoardUI
free). Paid libraries are inspiration only; no paid code copied.

## Motion

Purposeful only: state, depth, feedback. Transitions 150–300ms,
transform/opacity, `prefers-reduced-motion` honoured everywhere,
no preloaders, no scroll-jacking, no cursor rings on touch.

## Do / Don't — anti-slop

Do: composition first, photography, poster type, accent rationing,
honest empty states. Don't: purple gradients, emoji icons, generic
centred cards, stock-photo filler, fake statistics, eyebrow over every
heading, hover-only meaning, colour as the only signal.

## Agent Prompt Guide + QA

Before coding: state mood, type, tokens, wireframe. After: screenshot
375px + desktop, drive every control, check contrast/focus/reduced
motion/CLS, verify counts against registries, founder eye is final QA.

## Logo system — distilled, not everywhere (founder directive 2026-12-23)

The official B lockup (tree / mountains / sun / open book + BHAVYA
FOUNDATION + Nature. Knowledge. Heritage.) is never redrawn, recoloured
beyond the ivory-on-dark derivation, cropped, or distorted. The repo
`logo.svg` is a broken redraw — do not use it. Assets:
`public/brand/logo-official.svg` (light surfaces, 35 KB, replaces the
815 KB PNG in header/footer/auth), `public/brand/logo-ivory.svg`
(dark surfaces / hero), `public/brand/icon.svg` (favicon/manifest).

Placement rules:
- **3D hero logo** — homepage hero only: three depth layers of the
  official ivory lockup over the generated sunrise ridges, pointer tilt,
  scroll parallax, slow float; static under reduced-motion.
- **Flat official logo** — site header, footer, login/register/forbidden/
  not-found (via `BhavyaLogo`), favicon/app icon. One per surface.
- **Statement medallion** — chapter openers and closing statements only,
  small, where the institution signs the page.
- **Robot chest** — Bhavya robot presenter already carries it.
- **Never** on every card, button, lesson row, or as a repeating
  background watermark. Course/lesson cards carry it only where brand
  attribution is needed (shared/printed artefacts), not in-app lists.

## Imagery placement — founder images where they belong (2026-12-23)

Extracted founder imagery (`public/brand/imagery/*.svg`, WebP-in-SVG,
images only — no slide text/claims) is placed semantically, never as
repeating decoration:

| Image | Surface | Why |
| --- | --- | --- |
| Sunrise ridges + 3D logo | Homepage hero | Identity statement |
| Himachal deodar stream / student / Himachal stone temple / rural Himachal learning circle | FourPillars mission cards | Each mission shows itself, in Himachal (founder 2026-12-24; AI-generated illustrative scenes, never claimed as real Bhavya events) |
| Seedling | Homepage FinalCta background | Growth closing statement, text on scrim |
| Mission figure | /about hero | Mission statement (fixes broken about-hero path) |
| Banyan | /about mission panel | Roots / founder / heritage |
| Forest / heritage / community scenes (generated same-language from founder panels) | /forest /heritage /community heroes | Page identity, hero resolution |
| Robot Bhavya portrait | Meet Bhavya dialog | Presenter introduction |
| Logo lockups | Per logo system above | Distilled, not everywhere |

Story chapters keep rights-cleared photography with credits; founder
imagery does not duplicate them. Alt text describes the image.

## Icon system (founder sheet 2026-12-23 17:07)

Thin forest/gold line icons, round caps, one style everywhere
(`src/components/reference/BhavyaIcons.tsx`, `ICON_MAP`). Icons and
functions only — no statistics from the design sheet are used anywhere.

| Icon | Function | Surface |
|---|---|---|
| Forest tree | Forest mission | Homepage pillar bar, /forest, OS workspace |
| Knowledge brain | Knowledge mission | Homepage pillar bar, /knowledge |
| Heritage temple | Heritage mission | Homepage pillar bar, /heritage |
| Community people | Community mission | Pillar bar, /community, app nav |
| Microscope | Research | Knowledge strip |
| Graduation cap | Education / Academy | Knowledge strip, courses |
| Bulb | Innovation | Values, AI Institute |
| Leaf | Stewardship | Values, forest focus |
| Shield | Integrity | Governance, transparency |
| Handshake | Service / partnerships | Community strip |
| Book | Library | Knowledge strip, /knowledge/library |
| Chip | AI Lab (planned) | Knowledge strip, planned tense |
| Heart-hands | Volunteers | Community strip, /volunteer |
| Drop | Water security | Forest focus |
| Sun | Energy / sunrise | Dividers, loading |
| Sprout | Agriculture / reforestation | Forest focus |
| Mountains | Himalaya / place | Dividers, heritage |
| Temple | Monuments | Heritage strip |
| Person | Youth programs | Community strip |
| Medal | Excellence / completion | Lesson Ho gaya, Demo Day |
| Home / Book / Compass / Profile / Search / Bell / Menu | App navigation | App nav, header, OS |

Audit 2026-12-24: icons render through `BhavyaIcon` on the pillar bar,
FourPillars cards (Knowledge = brain), mission focus strips, header
(search/profile/menu), app nav (home/learn/missions/community/profile/
forest/research/excellence/service), lesson Ho gaya completed state
(excellence medal) and the governance values row (integrity/
stewardship/innovation/service). Notifications icon is defined only —
no notification system exists, so no fake bell is shown.

Decorative system (`BhavyaDecor.tsx`): dividers ridge/sunrise/tree
(sunrise under every mission focus strip, tree on /governance),
patterns leaf/contour/trees/mountains (contour band on /governance),
spot medallions books/globe/temple/family (/governance), sunrise
loading mark (/courses and /app loading). Reduced-motion static.
