# Store listing draft — OCHAGWU Habits v1.0

Prepared 23 Dec 2026. **Not submitted anywhere** — Microsoft Store / Play
submission needs Isaac's approval. MSIX built: `builds/OchagwuHabits_1.0.0.0_x64.msix`
(unsigned; Store re-signs). Before submitting, replace the MSIX Identity Name
(`OCHAGWU.OCHAGWUHabits`) with the Partner Center reserved identity for this app.

## Microsoft Store

- **Name:** OCHAGWU Habits
- **Category:** Health + fitness (alt: Productivity)
- **Short description:** Unlimited habits free — streaks you can fix, stats,
  reminders, fully offline. No account, no ads.
- **Description:**
  Small steps daily. Unlimited habits, free forever.

  Most habit apps lock you at a few habits unless you subscribe.
  OCHAGWU Habits gives you unlimited habits free, works fully offline,
  and never shows ads.

  • Unlimited habits with icons, colours, categories and repeat days
    (every day or e.g. Mon/Wed/Fri)
  • Fix yesterday: tick or untick any past day — streaks update instantly
  • Current + best streaks, 30-day completion, today progress ring
  • Last-14-days chart, 10-week consistency map, category stats
  • Per-habit reminders (in-app, plus system notifications where supported)
  • Archive habits without losing history
  • Export/import JSON backup — your data stays on your device
  • Festive Christmas theme 1–27 December, off automatically on the 28th

  An optional Premium unlock ($1.99 one-off, planned for future extras like
  themes and widgets) is coming later. Everything above is free, with no
  subscription and no ads, ever.

  By Isaac Ochagwu Ijachi.
- **What's new (v1.0):** "New in version 1.0: OCHAGWU Habits arrives —
  unlimited habits free, fix-yesterday check-ins so a forgotten tap never
  kills your streak, streaks and statistics with charts, categories,
  reminders, archive, JSON export/import, and a festive Christmas theme
  from 1 to 27 December that switches off automatically on 28 December.
  Fully offline, no account, no ads."
- **Screenshots:** `screenshot.png` (920×1420 preview), `store/phone-1.png`
- **Icon:** `store/icon-512.png`; feature graphic `store/feature-graphic.png`
- **Age rating:** Everyone expected (no objectionable content).
- **Privacy:** no data collected; see `PRIVACY.md` (host at a public URL
  before submission).

## Google Play (draft, same copy)

- Package `com.isaac.ochagwuhabits`, versionName 1.0, versionCode 1,
  minSdk 24, targetSdk 34. APK currently **debug-signed** — rebuild with
  Isaac's release upload keystore + Play App Signing before upload; an AAB
  would also be needed.
- Short description (≤80): "Unlimited habits free. Fix yesterday, keep your streak. Offline, no ads."
- Ads: No. In-app purchases: None in v1.0 (Premium is a future concept only,
  not implemented). Data safety: no data collected/shared; no permissions.

## Release readiness checklist

- [x] APK built + signature verified (v2/v3), EXE built (PE32+ x64), MSIX built
- [x] Core tests green (62 assertions) + seasonal tests (18)
- [ ] Isaac tests APK/EXE on his devices
- [ ] Reserve name in Partner Center; swap MSIX Identity Name; submit (Isaac approval)
- [ ] Host privacy policy at public URL
- [ ] Play: release keystore, AAB, Play Console (Isaac-only steps)
