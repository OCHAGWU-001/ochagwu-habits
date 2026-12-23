# BUILD REPORT — OCHAGWU Habits v1.0

Built Wed 23 Dec 2026, approved by Isaac Ochagwu Ijachi. Not submitted to any store.

## Delivered
- `~/workspace/your_files/Habits-v10.apk` (38 KB, debug-signed, v1.0/versionCode 1,
  package `com.isaac.ochagwuhabits`, minSdk 24, targetSdk 34)
- `~/workspace/your_files/Habits-v10.exe` (2.6 MB, Neutralino portable, resources
  embedded, Windows 10+ x64) + `Habits-v10-screenshot.png`
- Repo: https://github.com/OCHAGWU-001/ochagwu-habits (public, pushed, commit be4a761+)
- MSIX: `builds/OchagwuHabits_1.0.0.0_x64.msix` (987 KB, unsigned — Store re-signs)
- Store listing + What's new: `STORE-LISTING.md`; privacy: `PRIVACY.md`

## Features shipped
Unlimited habits free; add/edit/delete/archive/restore; categories + filter;
repeat days (daily or selected weekdays, streaks count scheduled days only);
fix yesterday / edit any past day (day navigation + tap week dots; future days
blocked in core logic); current/best streaks, total check-ins, 30-day rate;
today ring, 14-day chart, 10-week consistency map, category stats;
per-habit reminders (in-app bar + Notification API where platform allows,
honest "nothing fires while fully closed" copy in-app); localStorage offline
persistence; JSON export (Android saves to Downloads via native bridge) /
import (native file picker on Android, validated + sanitised);
Christmas theme Dec 1–27 auto-off Dec 28 (shared seasonal.js);
Premium $1.99 one-off concept card only — no payment, no ads, no subscription,
nothing locked. Responsive UI, welcome banner, sample-habits starter.

## Tests (all green)
- `node tests/test_habits.js` — 62 assertions: date rollovers (month/year/leap),
  invalid-date rejection, toggle/fix-yesterday/untick, future-day guard,
  streak grace (today pending), broken streak + fix-yesterday revival (1→4),
  weekday-scheduled streaks, longest streak, completion rate vs creation date,
  archive exclusion, 300-habit unlimited stats, reminder due logic,
  export/import round-trip (streak survives), hostile import sanitisation
  (bad category/colour/days/reminder/check-dates, duplicate ids).
  One real bug caught + fixed during build: reminder `25:99` passed validation.
- `node tests/test_seasonal.js` — 18 assertions (Christmas window).
- DOM wiring check: all 44 element ids used in app.js exist in index.html;
  all referenced assets exist; JS syntax checked.
- APK: apksigner verify OK (v2+v3 schemes, 1 signer); aapt2 badging confirms
  package/version/label; APK contents listed (assets + dex + icons).
- EXE: `file` = PE32+ GUI x86-64; embedded resources contain the app
  (title/logic strings present). Not run on real Windows (no Windows here).
- MSIX: zip integrity OK, manifest/assets/blockmap present.
- Screenshot: PIL-rendered preview matching the UI (headless Chrome is
  policy-blocked in this VM, same as previous OCHAGWU apps) — real-device
  screenshot still owed from Isaac's test.

## Honest limits / next steps
- Android WebView has no Notification API: reminders are in-app on Android;
  system notifications work where the platform exposes them (desktop browser).
  True background reminders would need a native alarm service — future work.
- MSIX Identity Name is a placeholder (`OCHAGWU.OCHAGWUHabits`); swap in the
  Partner Center reserved identity before Store submission. Publisher ID is
  Isaac's existing OCHAGWU one. Not submitted — needs Isaac's go-ahead.
- Play Store would need release keystore + AAB + hosted privacy URL.
- Isaac to test APK + EXE on his devices (esp. import picker + export to
  Downloads on Android, first-run welcome, fix-yesterday flow).
