# Pulse Rest

Keep a steady sleep schedule and see how your mood changes through the day. Pulse Rest is the second app in the Pulse family, after [Pulse Fitness](https://nchain85-boop.github.io/pulse-fitness/) for workouts and meals. Family home: https://nchain85-boop.github.io/pulse/

**Private by design. Your logs are stored only on this phone.** There's no account, no tracking and no ads. Everything is stored in your browser (`localStorage` key `pulse-rest.v1`). Nothing you log is sent to a server; the only things that leave the phone are links you choose to open (such as a Google Calendar reminder). See the [Pulse privacy notice](https://nchain85-boop.github.io/pulse/privacy.html). Back up from the You tab, optionally locked with a passphrase.

## What it does

- **Morning check-in**: last night's sleep is prefilled with your target times, so a normal night takes one tap. Then you rate your mood (five faces) and add tags if you like.
- **Mood any time**: "How are you now?" adds a mood with tags and an optional note. Everything shows on Today's timeline.
- **Wind-down card**: from an hour before your target bedtime, Today offers a calm last check-in.
- **Nights on schedule**: your streak counts nights where both bed and wake times fall within your window (±30 minutes by default). One missed night a week is covered by a streak freeze.
- **Trends**: mood, sleep schedule, and the two together by week or month. Patterns show up in plain words after two weeks, and a weekly recap comes with a share image (it leaves your mood out unless you tick "Include mood").
- **Support**: if you log very low days several times in a short while, Today gently points to support for your country (Samaritans and NHS 111 in the UK; findahelpline.com where the country isn't known).
- **Sanity checks**: a night with the same bed and up time is refused, and a night over 14 hours asks you to confirm.

It's a phone web app: open it in your phone's browser and add it to your home screen. After the first visit it works offline.

## How it's built

Plain HTML, CSS and JavaScript with no build step, in the same style as Pulse:

- `js/kit/` and `css/kit.css`: pieces copied from Pulse (helpers, sheets and focus handling, effects, base styles), kept together so they can become a shared Pulse kit later.
- `js/rest.js`: the pure logic (sleep length, schedule window, streak, daily mood, support rule, wind-down timing, patterns, badges). No DOM; unit-tested in Node.
- `js/store.js` (saved data and sample data), `js/onboarding.js`, `js/today.js`, `js/trends.js`, `js/you.js`, `js/app.js` (tabs and render loop). Scripts share one global scope, so the order in `index.html` matters.
- `sw.js`: offline cache. Pulse and Pulse Rest share the `nchain85-boop.github.io` site, so this worker only ever deletes caches named `pulse-rest-N`. When CSS or JS change, bump `?v=` in `index.html` and `sw.js` and the `CACHE` number together.
- Link previews: Open Graph tags in `index.html` use absolute github.io URLs and `icons/og-image.jpg` (1200×630, keep it under 300 KB for WhatsApp).
- Fonts (Outfit, Inter) are stored in `fonts/` under the SIL Open Font License, so nothing is loaded from other sites.

Design: [`docs/superpowers/specs/2026-12-19-pulse-rest-design.md`](docs/superpowers/specs/2026-12-19-pulse-rest-design.md). Build plan: [`docs/superpowers/plans/2026-12-19-pulse-rest.md`](docs/superpowers/plans/2026-12-19-pulse-rest.md).

## Tests

```
npm install
npm test          # unit tests for js/rest.js
npm run test:e2e  # browser journeys and accessibility checks (Playwright + axe-core)
npm run test:all
```

CI: `.github/workflows/test.yml` runs a syntax check, the unit tests and the browser tests on every pull request and push to `main`, and checks that the shared `family.js` is identical to the master copy in [nchain85-boop/pulse](https://github.com/nchain85-boop/pulse/blob/main/js/family.js). To stop a red build from deploying, make the **Tests** check required for `main` (Settings, Branches).

## Deploying

GitHub Pages serves the `main` branch from the root. In the repository, go to Settings, then Pages, choose "Deploy from a branch", pick `main` and `/ (root)`. The app is then at https://nchain85-boop.github.io/pulse-rest/.
