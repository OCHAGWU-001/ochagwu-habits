# ✅ OCHAGWU Habits

**Unlimited habits, free forever — with streaks you can fix.**
Built by **Isaac Ochagwu Ijachi**.

![OCHAGWU Habits](screenshot.png)

Most habit apps lock you at 3–5 habits unless you pay every month.
OCHAGWU Habits gives you **unlimited habits free**, works **fully offline**,
needs **no account**, and shows **no ads**.

## Features

- **Unlimited habits** — name, icon, colour, category (Health, Fitness, Mind,
  Learning, Work, Home, Social, Other), note, and repeat days
  (every day, or e.g. Mon/Wed/Fri — streaks only count scheduled days)
- **Fix yesterday** — forgot to tick? Browse back to any past day (or tap the
  week dots on a habit) and tick/untick it. Streaks update instantly.
  Future days can never be ticked.
- **Streaks** — current streak (today not done yet doesn't break it),
  best streak, total check-ins, 30-day completion rate per habit
- **Stats & charts** — today progress ring, last-14-days bar chart,
  10-week consistency map, per-category 30-day completion
- **Reminders** — per-habit reminder time, shown in-app and as a system
  notification where the platform allows it while the app is open.
  Honest limit: no background service, so nothing fires while the app is
  fully closed.
- **Archive** — retire a habit without losing its history; restore any time
- **Your data is yours** — stored only on your device; export/import JSON
  backup (Android export saves to Downloads)
- **Christmas theme** — festive banner, colours and gentle snow from
  1–27 December, switching itself off automatically on 28 December
- **Premium (planned)** — an optional $1.99 one-off unlock for future extras
  (themes, deeper stats, widgets). Not purchasable yet; nothing in v1.0 is
  locked. No subscription, no ads, ever.

## Downloads (v1.0)

- Android: `builds/ochagwu-habits-v1.0.apk` (debug-signed, min Android 7 / API 24)
- Windows 10+: `builds/OchagwuHabits.exe` (portable, resources embedded)
- Microsoft Store package: `builds/OchagwuHabits_1.0.0.0_x64.msix`
  (unsigned — the Store re-signs on submission; not yet submitted)

## Run / build

The app is plain HTML/CSS/JS (`index.html`, `style.css`, `app.js`,
`habits-core.js`, `seasonal.js`) — open `index.html` in any browser.

```bash
node tests/test_habits.js     # 62 assertions: streaks, fix-yesterday, dates, import
node tests/test_seasonal.js   # Christmas theme window
bash android/build-apk.sh     # Android APK
bash windows/build-windows.sh # Windows EXE (Neutralino)
python3 windows/build-msix.py # Microsoft Store MSIX
```

Pure logic lives in `habits-core.js` (shared by Android + Windows, unit-tested
in Node); the UI in `app.js` only renders and stores.

Built by **Isaac Ochagwu Ijachi** — part of the OCHAGWU daily app builds.
