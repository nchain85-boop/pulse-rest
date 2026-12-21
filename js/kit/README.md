# Pulse kit 1.0.0

Shared building blocks for the Pulse family of apps (Pulse Fitness, Pulse Rest, Pulse Money).
**This folder in `pulse-money` is the master copy**, except `family.js`, whose master is `js/family.js` in [nchain85-boop/pulse](https://github.com/nchain85-boop/pulse) (CI in each app checks the copy matches). Each app keeps its own copy, so a kit change never breaks
a live app by surprise: copy the files across, bump the app's `?v=` and cache number, and test that app on its own.

| File | What it gives you |
|------|-------------------|
| `js/kit/core.js` | `KIT_VERSION`, `$ $$ esc pad dkey parseKey addDays uid vib`, `icon` set, `ACTIONS`, backup helpers `kitBackup(appId,state,filename)`, `kitBackupText(appId,state)`, `kitReadBackup(text,appId)` (throws `Error('bad-file'|'wrong-app')`) |
| `js/kit/ux.js` | layers and focus (`showLayer hideLayer focusLayer`), sheets (`openSheet closeSheet tryCloseSheet markDirty`), `countUp`, `fmtDayLong fmtDayShort` |
| `js/kit/fx.js` | `burst confetti overlay`, `streakFlare(n,{icon,title,line})`, `badgeFlip(badge,{icon})`, `toast(msg,undo)`, `ask(msg,yes,label,{title,no,safe})` |
| `js/kit/family.js` | `FAM` (Pulse family 1.1.1, master in nchain85-boop/pulse, copied to pulse-fitness `js/family.js`): shared daily summary in `pulse-family.v1` (`publish forget read`), `strip(appId)`, `insights() insightsCard(appId)`, family backup (`backupAllFile backupAllText isFamily restoreAll summary`), calendar reminders (`remindersHTML bindReminders googleLink icsFile`), `homeScreenBanner(name)`, local help (`country crisisItems moneyHelp`), `alsoTry(appId)`; 1.1.1 adds `openedFrom isAndroid` (Android tip when opened inside another Pulse app's window); 1.1.0 adds statistically tested insights (`welch compare MIN_DAYS ALPHA`), passphrase-locked backups (`lock unlock isLocked canLock passFields readPass askPass download BACKUP_NOTE`), `eatingHelp`, `homeLink`, `HOME`, `PRIVACY`. Each app publishes numbers only, never notes, and never sample data. |
| `css/kit.css` | fonts (self-hosted in `fonts/`), base layout, header, cards, buttons, tab bar, sheets, onboarding, overlays |

## What the host page must provide

- Elements: `#ob` (setup layer) with `#obw`, `#sheet`, `#sheetBg`, `#toast` with `#toastT` and `#toastU`, `#fx` (canvas), `.app`, `nav.tabs`.
- Script order: `kit/core.js` first, then the app's pure logic, then `kit/ux.js` and `kit/fx.js`, then the app's views.
- Buttons declare `data-act="name"`; the app wires one click listener that calls `ACTIONS[name](button, event)`.
- Optional global `S.settings.haptics === false` turns vibration off.

## Theme tokens

Set these in the app's own `css/app.css` to give it its accent:
`--bg --card --ink --mute --line --well --soft --hot --hot2 --hotd --hott --danger`.
`--hotd` must give white text at least 4.5:1 contrast (it is the button colour).

## Rules every Pulse app keeps

- Promise line: "Private by design. Your logs are stored only on this phone." (Changed Dec 2026: the old "never leaves your phone" overstated it, because reminders and food search can reach other services when you tap them.)
- No runtime requests to other sites; fonts are self-hosted.
- Each app has its own localStorage key and service worker cache prefix, and its worker deletes only its own caches.
