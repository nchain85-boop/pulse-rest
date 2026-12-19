# Pulse Rest Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Pulse Rest, an offline, no-account phone web app for keeping a steady sleep schedule and tracking mood through the day, as the second app in the Pulse family, plus a one-line fix to Pulse so the two apps can share the github.io site.

**Architecture:** Plain HTML/CSS/JS with no build step, copied in structure from Pulse (`nchain85-boop/pulse-fitness`): classic scripts sharing one global scope, a pure logic module (`js/rest.js`, global `RL`) that is unit-tested in Node, a service worker for offline, and a web manifest for install. Shared UI pieces copied from Pulse live in `js/kit/` and `css/kit.css` so they can be lifted into a shared kit later.

**Tech Stack:** Vanilla JS (ES2020), CSS custom properties, Node `node:test` for unit tests, Playwright (pre-installed; `require('playwright')`) + axe-core for browser journeys, GitHub Pages hosting.

**Spec:** `docs/superpowers/specs/2026-12-19-pulse-rest-design.md`

## Global Constraints

- No backend, accounts, analytics, trackers or third-party requests at runtime. Fonts (Outfit 500–800, Inter 400–600) are self-hosted in `fonts/`.
- localStorage key `pulse-rest.v1`, with `v` field and a `migrate()` hook. Never read or write `pulse.v1`.
- Service worker caches are named `pulse-rest-<n>`; Rest's worker deletes only caches whose names start with `pulse-rest-`.
- One target bedtime and one target wake time for every day; target window default ±30 minutes.
- A sleep log belongs to the wake date. One main sleep per wake date (no naps).
- Mood entries between 00:00 and 03:59 belong to the previous day.
- Mood scale 1–5 (😞 🙁 😐 🙂 😄) with text labels: Very low, Low, Okay, Good, Great.
- Streak freeze: one per Monday–Sunday week, auto-used on a single missed or off-target night between two on-target nights. Late logs count.
- Tone is calm and kind: no red failure states, no guilt copy. Broken streak copy: "New streak starts tonight".
- Promise line, exact: "Private by design. Your data never leaves your phone."
- Settings shows "Part of the Pulse family" with a link to https://nchain85-boop.github.io/pulse-fitness/.
- UK support text, exact numbers: Samaritans 116 123 (free, 24/7), NHS 111.
- Share images show streak and consistency only, never mood, unless the person ticks "Include mood".
- Accessibility: axe-core reports no serious or critical violations on every tab and sheet, in light and dark.
- Bump `?v=` in `index.html` and `sw.js` and the cache number together whenever CSS/JS change.

## Review Focus

- **Sleep across midnight and after midnight.** Bed 23:30 → up 07:00 is 450 min; bed 00:30 → up 08:00 is 450 min and is on target for a 23:00/07:00 target with a 90-min window but not with 30. Pinned in Task 2.
- **Opening the app late at night.** At 01:15 the wind-down card still shows (past-bedtime wording), a mood logged then counts for the previous day, and the morning check-in for "today" does not appear until 04:00. Pinned in Tasks 2 and 5.
- **First days with little data.** Trends with 0, 1 and 13 days shows friendly empty states and no patterns; patterns appear at 14 days. Pinned in Tasks 2 and 6.
- **Restoring the wrong file.** Restoring a Pulse fitness backup (or junk text) into Rest is refused with a clear message and leaves data untouched. Pinned in Task 7.
- **Pulse updating on the same site.** Installing a new Pulse worker must not delete `pulse-rest-*` caches, and vice versa. Pinned in Tasks 0 and 1.

---

### Task 0: Pulse only clears its own caches (repo `pulse-fitness`)

**Files:**
- Modify: `sw.js` (in `nchain85-boop/pulse-fitness`)
- Test: `tests/e2e/sw.test.js` (new, in pulse-fitness)

**Interfaces:**
- Produces: Pulse's activate handler deletes only keys matching `/^pulse-v\d+$/` that are not the current `CACHE`.

- [ ] **Step 1: Write the failing test** `sw keeps other apps' caches`: using `serve/open` from `tests/e2e/helpers.js`, load the app and wait for `navigator.serviceWorker.ready`. In the page, create caches `pulse-rest-1` and `pulse-v0`, unregister the worker, register `sw.js` again and wait until it is `activated`. Assert `caches.keys()` includes `pulse-rest-1` and does not include `pulse-v0`.
- [ ] **Step 2:** Run `node --test tests/e2e/sw.test.js`. Expected: FAIL (`pulse-rest-1` deleted).
- [ ] **Step 3:** In `sw.js` activate, change the filter to `k => k !== CACHE && /^pulse-v\d+$/.test(k)`. Bump `CACHE` to `pulse-v6` (and `?v=13` in `index.html` and `sw.js`).
- [ ] **Step 4:** Run `node --test tests/e2e/sw.test.js` then `npm run test:all`. Expected: all PASS.
- [ ] **Step 5:** Commit on a branch, open a PR to pulse-fitness titled "Only clear Pulse's own offline caches", merge before Rest goes live.

### Task 1: App shell, kit, offline and install

**Files:**
- Create: `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, `package.json`, `README.md`, `fonts/*.woff2`, `css/kit.css`, `css/app.css`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png`
- Create (copied from Pulse, fitness code removed): `js/kit/core.js` (helpers `$ $$ esc pad dkey parseKey addDays uid vib`, `icon` set trimmed + `moon`, `sun`, `chart`, `user`), `js/kit/ux.js` (unchanged), `js/kit/fx.js` (keep `burst confetti pop streakFlare badgeFlip ask`), `js/app.js` (boot + tab router)
- Test: `tests/e2e/helpers.js` (copied; storage key `pulse-rest.v1`; no font/OFF routes), `tests/e2e/shell.test.js`

**Interfaces:**
- Produces: globals `$ $$ esc dkey parseKey addDays uid vib icon openSheet closeSheet toast go(tab) render()`; tabs `today | trends | you` rendered into `#v-today #v-trends #v-you`; theme tokens in `css/kit.css` (`--hot --hot2 --card --well --ink --mute --danger`), Rest accent chosen by builder in the indigo/violet family meeting WCAG AA on `--card` in light and dark.

- [ ] **Step 1: Write failing tests** in `shell.test.js`:
  - `loads with no errors and no outside requests`: load `/index.html`; assert `errors` empty and every request URL starts with the local base.
  - `three tabs switch views`: click each tab; assert the matching section has class `on` and `#title` reads `Today` / `Trends` / `You`.
  - `works offline after first visit`: load, wait for `navigator.serviceWorker.ready`, `ctx.setOffline(true)`, reload; assert `#v-today` visible.
  - `only clears its own caches`: create cache `pulse-v5` in page, activate worker; assert `pulse-v5` still exists.
- [ ] **Step 2:** Run `node --test tests/e2e/shell.test.js`. Expected: FAIL (no index.html).
- [ ] **Step 3:** Build the shell. Fonts from `@fontsource/outfit` and `@fontsource/inter` latin woff2 files copied into `fonts/` with `@font-face` in `css/kit.css`. Manifest: name "Pulse Rest", short_name "Rest", `start_url` and `scope` `./`, theme colour = Rest accent. `sw.js` based on Pulse's, `CACHE='pulse-rest-1'`, activate filter `k=>k!==CACHE&&k.startsWith('pulse-rest-')`, no font special-case. `package.json` scripts: `test` → `node --test tests/rest.test.js`, `test:e2e` → `node --test --test-concurrency=1 tests/e2e/*.test.js`, `test:all`; devDependency `axe-core`.
- [ ] **Step 4:** Run `node --test tests/e2e/shell.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit `app shell, kit, offline`.

### Task 2: Rest engine (pure logic)

**Files:**
- Create: `js/rest.js` (UMD like Pulse's `js/plan.js`: `var RL=(function(){...})(); if(typeof module!=='undefined')module.exports=RL;`)
- Test: `tests/rest.test.js`

**Interfaces (all times are `'HH:MM'` strings, dates are `'YYYY-MM-DD'` keys):**
- `toMin(hhmm) -> number` minutes since 00:00
- `sleepMinutes(bed, up) -> number` (crosses midnight when `up <= bed`)
- `circDiff(a, b) -> number` smallest minutes between two clock times (0–720)
- `onTarget(log, target) -> boolean`; `log={bed,up}`, `target={bed,wake,window}`; true when `circDiff(log.bed,target.bed)<=window && circDiff(log.up,target.wake)<=window`
- `dayKeyFor(date: Date) -> string` day key with 04:00 cut-off
- `streak({sleep, target, today: Date}) -> {cur, todayDone, frozen: Set, freezeUsed}`: Pulse's `PL.streak` algorithm with `active = k => !!sleep[k] && onTarget(sleep[k], target)`, no rest days
- `dailyMood(entries, dayKey) -> number|null` mean score of entries whose `dayKeyFor(new Date(e.t))===dayKey`
- `supportNeeded({entries, today: Date, lastShown: string|null}) -> boolean`
- `suggestTarget(usualBed, usualWake) -> {bed, wake, window:30, short: boolean}` (round each to nearest 15 min; `short` when sleep < 420 min)
- `windDown(now: Date, target, entries) -> null | {mode:'soon'|'late', minsToBed}`
- `patterns({sleep, entries, today: Date}) -> string[]`
- `badges(state) -> string[]` ids earned: `week1`, `nights30`, `checkin7`, `winddown`

- [ ] **Step 1: Write failing tests** (`tests/rest.test.js`, exact values):
  - `sleepMinutes`: `('23:30','07:00')===450`, `('00:30','08:00')===450`, `('22:00','22:00')===1440`.
  - `onTarget`: target `{bed:'23:00',wake:'07:00',window:30}`: `{bed:'23:25',up:'06:40'}` true; `{bed:'00:30',up:'08:00'}` false; same with `window:90` true; `{bed:'22:45',up:'07:30'}` true (exactly 30 counts).
  - `dayKeyFor`: `new Date('2026-12-20T01:15')` → `'2026-12-19'`; `'2026-12-20T04:00'` → `'2026-12-20'`.
  - `streak` (today Fri 2026-12-18, all on target unless stated): 5 on-target nights 14–18 → `cur 5, todayDone true`; 18 not logged → counts from 17, `todayDone false`; 16 off-target between on-target 15 and 17 → bridged, `frozen` has `'2026-12-16'`, `freezeUsed true`; 15 and 16 both missing → `cur` counts only 17–18; a second gap in the same Mon–Sun week breaks the streak.
  - `dailyMood`: entries at 08:00 score 4 and 15:00 score 2 on 19th plus 01:00 on 20th score 1 → `dailyMood(e,'2026-12-19')===7/3`; no entries → `null`.
  - `supportNeeded`: daily means `<1.5` on 3 of last 5 days → true; on 2 of 5 → false; a single entry score 1 with tag `hopeless` today → true; any trigger but `lastShown` within the last 3 days → false.
  - `suggestTarget('23:07','06:52')` → `{bed:'23:00',wake:'06:45',window:30,short:false}`; `('01:00','06:30')` → `short:true`.
  - `windDown` (target 23:00): at 21:45 → `null` (window opens 60 min before bed); 22:05 → `{mode:'soon',minsToBed:55}`; 01:15 → `{mode:'late'}`; 02:01 → `null` (ends 3 h after bedtime); 22:30 with an entry at 22:10 → `null`.
  - `patterns`: 13 days of data → `[]`; 14 days where nights ≥7h average mood 4.2 and <7h average 3.0 → includes `"You're in a better mood after 7+ hours of sleep"`; afternoon (12:00–17:59) entries average ≥0.4 below morning and evening with ≥5 entries in each bucket → includes `"Afternoons are usually your low point"`; days after <6h average ≥0.5 below others → includes `"Low days often follow less than 6 hours of sleep"`.
  - `badges`: 7-night streak → has `week1`; morning check-in on 7 consecutive days → `checkin7`; any entry with `src:'winddown'` → `winddown`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (`RL` missing).
- [ ] **Step 3:** Implement the interfaces in `js/rest.js`. Copy Pulse's `streak` loop from `pulse-fitness/js/plan.js` (lines 126–140), dropping the `rest` branch. Wind-down window: from 60 min before target bed to 180 min after; `late` once past target bed.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `rest engine with tests`.

### Task 3: Saved data, migration and sample data

**Files:**
- Create: `js/store.js`
- Test: `tests/e2e/store.test.js`

**Interfaces:**
- Produces global `S` and `save()`, `migrate(raw) -> S`, `seedDemo() -> S`, `startFresh()`. Shape:
  `{v:1, demo:boolean, onboarded:boolean, settings:{bed:'23:00', wake:'07:00', window:30, tags:string[], theme:'system'|'light'|'dark'}, sleep:{[wakeKey]:{bed,up}}, entries:[{id, t: ISO string, score:1-5, tags:string[], note:string, src:'morning'|'now'|'winddown'}], badges:string[], lastBackup:string|null, supportShown:string|null}`
- Starter tags (preselected): `rested, calm, happy, energised, tired, stressed, anxious, low`. Extra tags offered in You: `hopeless, lonely, grateful, focused`.

- [ ] **Step 1: Write failing tests:** `fresh start saves pulse-rest.v1 only` (after load and `startFresh()`, `localStorage` has `pulse-rest.v1` and no `pulse.v1`); `migrate fills missing fields` (stored `{v:1,sleep:{}}` loads with default settings and empty entries); `demo banner offers Start fresh` (first run shows banner with "Start fresh"; clicking it clears `sleep` and `entries`, sets `demo:false`).
- [ ] **Step 2:** Run `node --test tests/e2e/store.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Sample data: 21 days of plausible logs and 1–3 entries a day, generated relative to today, so Trends and patterns are visible.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit `saved data and sample data`.

### Task 4: Onboarding

**Files:**
- Create: `js/onboarding.js`; Modify: `index.html` (add `#ob` dialog), `css/app.css`
- Test: `tests/e2e/onboarding.test.js`

**Interfaces:**
- Consumes `RL.suggestTarget`, `S`, `save()`. Produces `openOb()`; sets `S.onboarded=true` and `S.settings.{bed,wake,window,tags}`.

- [ ] **Step 1: Write failing tests:** `setup saves one target for every day` (welcome shows the exact promise line; enter usual 23:07/06:52; suggestion shows 23:00 and 06:45; accept; `S.settings` has `bed:'23:00', wake:'06:45', window:30`; lands on Today); `short sleep is flagged kindly` (usual 01:00/06:30 shows text containing "under 7 hours"); `targets can be changed before accepting`.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement four steps per spec §6: welcome + promise line, usual times (two `<input type="time">`), suggested target (editable, window chips 15/30/45/60), tag picker (starter set preselected). Runs on first visit after "Start fresh" or when `!S.onboarded`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit `onboarding`.

### Task 5: Today: morning check-in, mood any time, timeline, wind-down, support

**Files:**
- Create: `js/today.js`; Modify: `css/app.css`
- Test: `tests/e2e/today.test.js`

**Interfaces:**
- Consumes `RL.onTarget RL.sleepMinutes RL.dayKeyFor RL.streak RL.windDown RL.supportNeeded`, `S`, `save()`, `openSheet`, kit `fx`.
- Produces `rToday()`, `moodSheet(src)`, `entrySheet(id)`; header streak count `#streakN` from `RL.streak`.

- [ ] **Step 1: Write failing tests** (clock fixed via `open({now})`):
  - `morning check-in is one tap on a normal night` (08:00, target 23:00/07:00): card prefilled `23:00` and `07:00`, shows "8h 0m · within your window"; pick 🙂 and Save; `S.sleep['<today>']` is `{bed:'23:00',up:'07:00'}` and one entry `score:4, src:'morning'`; card is replaced by the timeline; streak shows 1.
  - `steppers move by 5 minutes`: bed `+` twice → `23:10`.
  - `mood any time`: tap "How are you now?", choose 😐, tag `stressed`, note "long meeting", save; timeline shows `stressed` and `long meeting`; tapping it opens edit with Delete.
  - `late-night entry counts for yesterday`: at `2026-12-20T01:15` log a mood; it appears in the 19 December timeline; no morning check-in card is shown until 04:00.
  - `wind-down card`: at 22:05 shows "Bed in 55 min"; its check-in saves `src:'winddown'` and the card hides; at 01:15 shows past-bedtime wording without the word "late" in red or any `--danger` colour.
  - `support card`: state with very low days on 3 of last 5 → card shows "Samaritans" and "116 123"; Dismiss sets `S.supportShown` to today and hides it; reload same day → not shown.
  - `missed yesterday can be logged late`: no log for today and yesterday → offers "Log last night" and "Add a night you missed".
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement to spec §6 sketch. Faces are buttons with `aria-label` from the scale labels and `aria-pressed`. Saving a check-in plays a small `burst`; a streak milestone (7, 30) plays `streakFlare`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit `today timeline`.

### Task 6: Trends and weekly recap

**Files:**
- Create: `js/trends.js` (charts adapted from Pulse `views.js` `line()` and `drawCharts()`; recap and share card adapted from Pulse `progress.js` `recapSheet()`/`shareBlob()`); Modify: `css/app.css`
- Test: `tests/e2e/trends.test.js`

**Interfaces:**
- Consumes `RL.dailyMood RL.sleepMinutes RL.onTarget RL.patterns RL.streak`. Produces `rTrends()`, `recapSheet(weekStartKey)`.

- [ ] **Step 1: Write failing tests:** `empty state` (no data → "Your trends appear after a few check-ins", no chart SVG); `13 days shows charts but no patterns` (no element `.pattern`); `14 days shows patterns` (sample state from Task 2's pattern fixture → text "Afternoons are usually your low point"); `week/month toggle` changes the number of x labels (7 vs ≥28); `sleep chart shows target band` (an element `.band` exists and on-target bars have class `ok`); `share card hides mood by default` (recap share text/alt contains streak and "nights on schedule" and not the word "mood"; ticking "Include mood" adds it).
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement: mood line (daily mean, light range band min–max), sleep bars (bed→up drawn against the target band, hours below), combined view on a shared date axis, patterns list, recap card each Monday for the previous week once the person has ≥3 logged nights in it.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit `trends and recap`.

### Task 7: You: targets, tags, theme, badges, backup, family

**Files:**
- Create: `js/you.js` (backup/restore adapted from Pulse `tools.js` `saveBackupFile`, `restoreText`, `backupDue`; theme from `applyTheme` without accent choice); Modify: `css/app.css`
- Test: `tests/e2e/you.test.js`

**Interfaces:**
- Consumes `RL.badges`, `S`, `save()`, `migrate()`. Produces `rYou()`, `restoreText(txt) -> {ok:boolean, msg:string}`.

- [ ] **Step 1: Write failing tests:** `change targets` (set bed 22:30, window 45 → saved; Today prefill uses 22:30); `add and remove a tag` (add `grateful`, it appears in the mood sheet); `theme dark` sets `data-theme="dark"` and persists; `backup round trip` (download backup file named `pulse-rest-backup-YYYY-MM-DD.json`, restore its text after Start fresh → data back); `refuses a Pulse fitness backup` (restore a JSON with `sessions` and no `entries` → message containing "This backup is from a different app", data unchanged); `refuses junk` (`"hello"` → "That doesn't look like a Pulse Rest backup"); `family and promise` (You shows the exact promise line and "Part of the Pulse family" linking to the Pulse URL); `badges` (state earning `week1` shows it unlocked, others locked with how to earn them).
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement. Backup files carry `{app:'pulse-rest', ...S}`; restore requires `app==='pulse-rest'` or (`v` and `entries` array). Weekly backup reminder like Pulse's once ≥10 entries.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit `you tab, backup, badges`.

### Task 8: Accessibility pass, README and go-live

**Files:**
- Create: `tests/e2e/a11y.test.js` (adapted from Pulse); Modify: `README.md`, any view needing fixes
- Test: `tests/e2e/a11y.test.js`

- [ ] **Step 1: Write failing test** `no serious axe violations`: for light and dark, on Today, Trends, You, the mood sheet, onboarding and the recap sheet, run axe-core; assert zero `serious`/`critical` violations.
- [ ] **Step 2:** Run it. Expected: FAIL or PASS; fix every violation found.
- [ ] **Step 3:** README: what Pulse Rest is, the promise, how to run tests, how to deploy (GitHub Pages from `main`, root), link to the spec.
- [ ] **Step 4:** Run `npm run test:all`. Expected: all PASS.
- [ ] **Step 5:** Commit `accessibility and readme`; open the PR to `main`. After merge, Nigel turns on GitHub Pages (Settings → Pages → Deploy from branch `main`, `/ (root)`), and the app is live at https://nchain85-boop.github.io/pulse-rest/. Confirm Task 0's PR is merged first.
