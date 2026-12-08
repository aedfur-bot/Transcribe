# Pre-Trip Inspector (stage 1)

An offline Progressive Web App that walks one inspector through a commercial motor vehicle
pre-trip inspection. It follows the inspection method in the Florida CDL manual, with sections
in the order of the examiner's memory aid (Section 11). It is built first to help you pass the
Florida CDL vehicle inspection test, and later for real pre-trip inspections.

Stage 1 covers **inspection mode only**. Study and quiz mode, illustrations, PDF export, and
signature capture come in later stages.

- No accounts, no analytics, no external APIs, and no network calls at runtime.
- Works fully offline after the first load. All data, photos included, stays on the device in IndexedDB.
- English only. You type the location yourself; the app does not use GPS.

## Features

- **Home:** inspections listed newest first, showing date, location, unit number, and status
  (in progress or complete). You can delete an inspection; its photos are deleted with it.
- **New inspection:** date and time (defaults to now), location and inspector name (both
  required), and optional carrier, VIN, unit or trailer number, and odometer. Pick vehicle type
  (combination is the default, or straight truck or bus) and brake type (hydraulic, air, or
  both). The app remembers the inspector name for the next inspection. Use the ✎ button on the
  checklist to edit these details later.
- **Checklist:** items grouped by section, each with a progress count. Each item shows its title,
  manual reference, and a "What to check" panel you tap to open. Mark each item OK, Defect, or
  N/A:
  - N/A needs a short reason.
  - Defect needs notes. Notes are optional for OK.
  - You can attach up to 3 photos per item. Photos are downscaled to a 1280 px long edge
    (JPEG) before saving.
  - Every change saves on its own (text saves after a short pause, or when you leave the field).
  - A Defect on a **safety-critical** item shows an *Out of service* warning. You can keep
    inspecting, and the summary lists the item.
  - Items marked `verify` show "Verify against official test standard."
- **Summary:** shows "Vehicle safe to operate" **only** when every item is finished and there
  are no defects. Otherwise it shows Out of service, Defects found, or Not finished. It lists
  each defect with its notes and photo count, and the unfinished items grouped by section. The
  signature field is a typed-name placeholder for now. "Export PDF (coming in stage 3)" is
  disabled.

## Setup

Requires Node 20 or later.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

```bash
npm run preview
```

`npm run dev` starts a dev server. The service worker only runs in the production build, so to
test offline behaviour, build first and then run `npm run preview`.

`npm run icons` regenerates the PNG icons from `public/favicon.svg`. It needs Playwright with
Chromium installed globally. The generated icons are committed, so you only need this if you
change the artwork.

## Install on an Android phone

A PWA can only be installed from **HTTPS** (or `localhost`). Choose one of these:

1. **Host the `dist/` folder on any static HTTPS host**, such as GitHub Pages, Netlify, or
   Cloudflare Pages. The build uses relative paths and hash routing, so it works from a
   sub-path such as `https://you.github.io/repo/`.
2. **Test from your computer over USB:** run `npm run build && npm run preview`, connect the
   phone with USB debugging on, open `chrome://inspect/#devices` on the computer, and add a port
   forward from `4173` to `localhost:4173`. Then open `http://localhost:4173` in Chrome on the
   phone.

Then, in **Chrome on Android**:

1. Open the app URL and wait for it to load fully. This caches the whole app for offline use.
2. Tap the **⋮** menu, then **Install app** (or **Add to Home screen**), then **Install**.
3. Open *Pre-Trip* from the home screen. It runs full-screen and works in airplane mode.

When you open the app online, it updates itself the next time it loads.

**Back up note:** your data lives only in this browser on this phone. If you uninstall the app or
clear Chrome's site data, your inspections and photos are deleted. The app asks Chrome for
persistent storage so the data is not cleared automatically when the phone runs low on space.

## Project layout

```
src/
  data/checklist.json      Checklist data: sections and items (the source of truth)
  logic/checklist.ts       Filtering by vehicle and brake type; checklist validation
  logic/summary.ts         Completion, out-of-service rule, summary and verdict
  logic/image.ts           Photo downscaling
  logic/validation.ts      New-inspection form validation
  db.ts                    Dexie (IndexedDB) schema and data operations
  screens/                 Home, form, checklist, summary
  components/              Item card, photos, form, header
```

### Checklist data

There are 17 sections (`"0"` to `"16"`) and 143 items. Each item has `id`, `section_id`,
`order`, `title`, `what_to_check`, `manual_ref`, `safety_critical`, and `tags`. Items that need
checking against the official standard also have `verify: true` and a `verify_note`.

The checklist text is written in our own words. No text or images are copied from the manual.
`manual_ref` points to the matching section and page.

> **Page numbers have not been checked against a printed manual.** The section numbers follow
> the manual's structure, but page numbers can change between editions. Spot-check them
> against your copy.

Filtering rules (`itemApplies` in `src/logic/checklist.ts`):

| Tag | Shown when |
|---|---|
| `all`, `cargo` | Always |
| `combination`, `trailer` | Vehicle type is combination |
| `straight_truck` | Vehicle type is straight truck or bus |
| `air_brakes` | Brake type is air or both |
| `hydraulic_brakes` | Brake type is hydraulic or both |

An item must match both its vehicle tags and its brake tags. Sections with no matching items
are hidden. If you change the vehicle or brake type after starting, answers to items that are
now hidden are kept but not counted.

### Tests

`npm test` runs Vitest. The tests cover:

- **Checklist integrity:** unique IDs, valid section references, every item has a
  `manual_ref`, section order, verify notes, and the required figures.
- **Filtering:** by vehicle type and brake type.
- **Rules:** the out-of-service rule, and the summary and verdict logic.
- **Photos:** downscale sizing.
- **Form validation:** both the logic and a component test that location and inspector are
  required.
- **Database:** create, auto-save, and complete or reopen, using `fake-indexeddb`.

## Items marked `"verify": true`

Each of these items shows "Verify against official test standard" in the app. Check its
figure against the current Florida CDL manual or your examiner before relying on it.

| Item id | Title | Manual ref | Why |
|---|---|---|---|
| `cab-clutch-01` | Clutch and gearshift | Sec 11.1.2, p. 11-3 | The manual gives a specific clutch free-play distance (commonly stated as about 1 to 2 inches). Confirm the figure in your edition before quoting it to the examiner. |
| `sa-slack-01` | Slack adjusters and pushrods | Sec 11.1.3, p. 11-5; Sec 5.3, p. 5-10 | The 1-inch hand-pull limit is a general rule of thumb; the allowed travel depends on the brake chamber type and size. Confirm the figure your examiner expects. |
| `dx-slack-01` | Slack adjusters and pushrods | Sec 11.1.3, p. 11-5; Sec 5.3, p. 5-10 | The 1-inch hand-pull limit is a general rule of thumb; the allowed travel depends on the brake chamber type and size. Confirm the figure your examiner expects. |
| `tx-slack-01` | Slack adjusters and pushrods | Sec 11.1.3, p. 11-5; Sec 5.3, p. 5-10 | The 1-inch hand-pull limit is a general rule of thumb; the allowed travel depends on the brake chamber type and size. Confirm the figure your examiner expects. |
| `bk-air-buildup-01` | Air pressure build-up rate | Sec 5.3, p. 5-10 | Build-up rate depends on the vehicle; the manual also says some vehicles have different specifications. Not one of the figures you supplied, so confirm it in your edition. |
| `bk-air-leak-static-01` | Air leakage, parking brakes released | Sec 5.3, p. 5-10; Sec 11.1.2, p. 11-4 | Leakage limits are central to the pass or fail decision and are easy to misremember. Verify against the official test standard. |
| `bk-air-leak-applied-01` | Air leakage, foot brake held | Sec 5.3, p. 5-10; Sec 11.1.2, p. 11-4 | Leakage limits are central to the pass or fail decision and are easy to misremember. Verify against the official test standard. |
| `bk-air-lowwarn-01` | Low air pressure warning | Sec 11.1.2, p. 11-4; Sec 5.3, p. 5-10 | The pre-trip test section uses 55 psi, but the air brakes section of the same manual has used 60 psi for this check. Confirm which figure your examiner expects. |

The two leakage items are flagged because you asked for it in the spec: they are the main
pass or fail figures in the air brake check. The low-air warning is flagged because the manual
gives different figures in different sections. The slack adjuster, clutch, and build-up items
are flagged because the figure is a rule of thumb, or depends on the vehicle or edition.

## Out of scope for stage 1

PDF generation and signature capture (stage 3), anatomy illustrations (stage 2), study and quiz
mode (later stage), repair certification, and the backing, parking, and on-road tests.
