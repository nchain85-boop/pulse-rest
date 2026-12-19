# Pulse Rest — design

*2026-12-19 · agreed with Nigel through brainstorming · status: for Nigel's approval*

## 1. Intent and why

Nigel wants to grow Pulse from one app into a **family of apps about taking care of yourself**. Each app covers one part of life: Body is the existing Pulse fitness and nutrition app, Mind is **Pulse Rest** (this design), and Money is probably the third app. The apps are tied together by **branding and product trust**, not by shared data. Someone who trusts Pulse should feel safe trying the next Pulse app.

Pulse Rest has two jobs (Nigel's words): help someone **keep a good sleep schedule**, and let them **plot their mental wellbeing** over time. Nigel wants people to use it **throughout the day**, not only to record when they slept and woke.

Sleep and mood was chosen as app two because it connects naturally to Pulse (sleep is the other half of training), so Pulse users will try it without persuasion, which builds trust in the brand fastest. It should be about how you feel, not about your body, so it reads as its own app and not a Pulse add-on.

## 2. Goals

- A ten-second **morning check-in**: last night's sleep, prefilled with the person's target times so a normal night is one tap, plus a mood rating.
- **Mood check-ins any time of day**, shown on a timeline for the day.
- A **sleep-schedule streak** that rewards consistency (bed and wake times within a window of the target), not just hours slept.
- **Trends**: mood and sleep charts by week and month, side by side, with plain-language patterns.
- A **wind-down card** in the evening that keeps the schedule in mind and invites a last check-in.
- Feels like a Pulse app: same polish, fluid and interactive, works offline on a phone from the browser, installable to the home screen.

## 3. Non-goals (v1)

- No accounts, sync, or backend. Data lives on the phone (localStorage), like Pulse.
- No wearables, phone sensors, Health Connect or automatic sleep detection.
- No sharing data with Pulse or reading Pulse's data. (Cross-app insights are a later idea.)
- No push notifications or reminders yet. Pulse doesn't have them either; they are a later step for the whole family.
- No shared code package across apps yet (see Approaches).
- Not therapy, diagnosis, or a sleep-disorder tool.

## 4. Anti-goals (would be a failure even if it works)

- Making someone feel worse or judged: guilt-trip copy, red "failure" states, or streak loss that punishes a bad night. Tone is calm and kind.
- Encouraging phone use in bed (no "tap when you go to sleep" button, nothing that needs interaction at bedtime beyond the optional wind-down card).
- Breaking the trust promise: any data leaving the phone, trackers, analytics, or third-party scripts.
- Feeling like a clinical form. Mood logging must be quicker and lighter than writing a diary.
- Ignoring someone who is clearly struggling (see the support rule).

## 5. Brand and family rules

- **Family name is Pulse** (Nigel's decision). This app is **Pulse Rest** (working name). The fitness app keeps the name "Pulse" for now so nothing live breaks; it may become "Pulse Fit" later.
- Same look as Pulse: Outfit + Inter fonts (self-hosted inside the app, not loaded from Google, to keep the no-data-leaves-the-phone promise; *my call*), card layout, bottom tab bar, sheets, rings, the same motion and "juice". Each app gets **its own accent colour** in place of Pulse's coral (`#ff5a36`). For Rest: a calm night colour, a deep indigo/violet family. *(Exact colour is the builder's call; it must pass contrast checks in light and dark.)*
- Shared promise line on onboarding and in settings, e.g. **"Private by design. Your data never leaves your phone."**
- A small "Part of the Pulse family" line in settings, linking to the other Pulse apps (just Pulse for now).

## 6. What the person sees and does

### Onboarding (first run)
1. Welcome with the promise line.
2. "When do you usually go to bed and get up?" (two time pickers).
3. A suggested target schedule: **one bedtime and one wake time for every day of the week** (Nigel's decision; no separate weekend targets in v1). It starts from their usual times and flags if that gives under 7 hours. They can accept or change it. Target window defaults to ±30 minutes.
4. Optional: pick mood tags they care about (a starter set is preselected).

### Today (home tab)
A timeline of the day.

```
 Good morning ☾
 Last night
   Bed   23:10  [−][+]
   Up    07:05  [−][+]
   7h 55m · within your window ✓

 How are you feeling?
   😞  🙁  😐  🙂  😄
   + stressed  calm  anxious  rested …

 [ Save ]        🔥 12-night streak

 ─ Today ─────────────────────
  8:05  🙂 rested
 15:30  🙁 stressed · "long meeting"
       [ How are you now? ]
```

- **Morning check-in** shows at the top until done for the day. Bed and wake times are prefilled with the targets; steppers move them by 5 minutes; tapping the time opens a picker. If yesterday's sleep wasn't logged, the person can log it late; any sleep log covers "last night" relative to the wake date.
- **"How are you now?"** adds a mood entry at any time: five faces (1–5), optional tags, optional one-line note.
- Entries appear on the day's timeline; tapping one lets you edit or delete it.
- **Wind-down card**: about an hour before target bedtime, Today shows a calm card ("Bed in 55 min · how was today?") with a one-tap mood check-in.

### Trends
- **Mood**: daily average line over week/month, with the range of the day's entries shown lightly.
- **Sleep**: bars of bed and wake times against the target band (so consistency is visible), plus hours slept.
- **Together**: mood and sleep on the same time axis.
- **Patterns** in plain words, only when there's enough data (builder sets the threshold, roughly 14+ days): e.g. "You're calmer after 7+ hours", "Afternoons are usually your low point", "Low days often follow less than 6 hours".
- **Weekly recap** card (like Pulse's) with a share image that shows only streak and consistency, never mood details, unless the person chooses to.

### You
- Targets (bed, wake, window), tags list, theme (light/dark/system), badges, backup and restore (file + copy text, same as Pulse), about/privacy, "Part of the Pulse family".

## 7. Rules

- **Streak**: a night counts if both bed and wake are within the window of the targets. Missing a log doesn't count. A **streak freeze** works like Pulse's: one free freeze each Monday–Sunday week, auto-used on a single missed or off-target night. *(My call: matches Pulse and is the forgiving option.)* A sleep log added late still counts for the streak. Copy for a broken streak is kind ("New streak starts tonight").
- **Daily mood** = average of the day's entries (the morning check-in counts as one entry).
- **Sleep duration** handles crossing midnight; a sleep log belongs to the wake date. One main sleep per wake date in v1 (no naps or split sleep). *(My call.)*
- **Mood entries after midnight** and before 4:00 belong to the previous day, since the person hasn't slept yet. *(My call.)*
- **Support rule (trust)**: if daily mood averages 1 ("very low") on 3 or more of the last 5 days, or a single entry is very low with a tag such as "hopeless", Today shows a gentle, dismissible card pointing to support (UK: Samaritans 116 123, NHS 111; plus a link to find local help elsewhere). It never blocks the app and doesn't repeat more than once every few days. *(Exact thresholds are the builder's call within this spirit; copy should be checked for tone.)*
- **Badges**: consistency-based (first week on schedule, 30 nights, 7-day mood check-in habit, first wind-down check-in). No badges for sleeping longer or for "good" moods.
- **Demo data**: like Pulse, first run may show sample data with a clear "Start fresh" banner, so Trends isn't empty. *(Builder's call whether to keep this.)*

## 8. Constraints

- Plain HTML/CSS/JS, no build step, same structure as Pulse (classic scripts sharing global scope, service worker for offline, web manifest for install).
- Hosting: GitHub Pages from a **new public repo**, e.g. `nchain85-boop/pulse-rest` → `https://nchain85-boop.github.io/pulse-rest/`. Nigel may need to create the repo himself (sessions can only create private repos).
- Storage: localStorage key `pulse-rest.v1` with a version field and a migration hook from day one. Never share Pulse's `pulse.v1` key (both apps live on the same github.io origin).
- Service worker scope and cache names must be specific to `/pulse-rest/`, and Rest's worker only deletes caches starting with `pulse-rest-`.
- **Pulse fix (agreed by Nigel):** Pulse's `sw.js` currently deletes every cache on the origin that isn't its own (`keys.filter(k => k !== CACHE)`), which would wipe Rest's offline copy whenever Pulse updates. Change it to delete only caches starting with `pulse-v`. Ship this as its own small Pulse PR, before Rest goes live.
- Accessibility to the same bar as Pulse (axe-core checks, keyboard and screen-reader labels; mood faces need text labels).
- Tests like Pulse: unit tests for pure logic (streak, duration across midnight, daily mood, pattern detection, support rule) and Playwright journeys.

## 9. Approaches considered

1. **New app starting from a copy of Pulse's code** — *chosen.* Own repo and link; copy Pulse's look, sheets, rings, charts, streak/freeze, badges, recap/share cards, backup/restore, service worker and test setup; remove fitness and nutrition. Fastest to something usable, and the live Pulse app is untouched apart from the one-line service worker fix. Trade-off: the shared look lives in two places. Mitigation: keep copied shared pieces together in one clearly marked folder (e.g. `js/kit/`, `css/kit.css`) so they can be lifted out later.
2. **Build a shared "Pulse kit" first**, then both apps use it. Perfect consistency, but reworks the live Pulse app before Rest starts; slower and riskier. **Deferred** to when Pulse Money begins, when it's clear what all apps really share.
3. **Rest as a section inside Pulse.** Least work, but contradicts the separate-apps-under-one-brand idea. Rejected.

## 10. Left to the builder

- Exact accent colour and night-friendly palette; dark mode default behaviour.
- Mood tag starter list (keep it short, about 8, mixing positive and negative).
- Pattern thresholds and wording, and the minimum data before showing patterns.
- How the wind-down card timing behaves when the app is opened after target bedtime.
- Icons and share-card visuals, in the Pulse style.
- Which Pulse files to copy versus rewrite; removing all fitness/nutrition code and data paths.

## 11. Later (not v1)

Reminders/notifications for the family; cross-app insights with Pulse ("you sleep better on days you train") once an opt-in, on-device way to share exists; a shared Pulse kit; renaming the fitness app to Pulse Fit; Pulse Money.
