/* OCHAGWU Habits — pure logic core, shared by Android + Windows and Node tests.
   No DOM, no storage here: dates, streaks, stats, import/export validation.
   Built by Isaac Ochagwu Ijachi. */
(function (global) {
  'use strict';

  var CATEGORIES = ['Health', 'Fitness', 'Mind', 'Learning', 'Work', 'Home', 'Social', 'Other'];
  var KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
  function validTime(t) {
    if (!/^\d{2}:\d{2}$/.test(t || '')) return false;
    var p = t.split(':').map(Number);
    return p[0] <= 23 && p[1] <= 59;
  }

  /* ---------- dates (all LOCAL calendar days, never UTC-shifted) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseKey(key) {
    if (!KEY_RE.test(key || '')) return null;
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    // Reject rollovers like 2026-02-31.
    if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return null;
    return d;
  }
  function isValidKey(key) { return parseKey(key) !== null; }
  function addDays(key, n) {
    var d = parseKey(key); if (!d) return null;
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }
  function diffDays(a, b) { // b - a, in whole calendar days
    var da = parseKey(a), db = parseKey(b);
    if (!da || !db) return NaN;
    // Noon anchors keep DST transitions from skewing the difference.
    da.setHours(12, 0, 0, 0); db.setHours(12, 0, 0, 0);
    return Math.round((db - da) / 86400000);
  }
  function weekday(key) { var d = parseKey(key); return d ? d.getDay() : -1; } // 0=Sun

  /* ---------- habits ---------- */
  function isScheduled(habit, key) {
    if (!habit || !isValidKey(key)) return false;
    var days = habit.days;
    if (!Array.isArray(days)) return true;
    // Count distinct valid weekdays only: [1,1,1,1,1,1,1] is Mondays-only,
    // but the old length>=7 shortcut scheduled it every day. No valid days
    // means every day, matching sanitizeHabit (invalid days -> []).
    var valid = days.filter(function (d, i) {
      return Number.isInteger(d) && d >= 0 && d <= 6 && days.indexOf(d) === i;
    });
    if (valid.length === 0 || valid.length >= 7) return true;
    return valid.indexOf(weekday(key)) !== -1;
  }
  function isDone(habit, key) { return !!(habit && habit.checks && habit.checks[key]); }

  /* Toggle a check for `key`. Future days can never be checked.
     Returns {ok, done} or {ok:false, reason}. Mutates habit.checks. */
  function toggleCheck(habit, key, todayKey) {
    if (!habit || !isValidKey(key) || !isValidKey(todayKey)) {
      return { ok: false, reason: 'invalid-date' };
    }
    if (diffDays(todayKey, key) > 0) return { ok: false, reason: 'future' };
    if (!habit.checks) habit.checks = {};
    if (habit.checks[key]) { delete habit.checks[key]; return { ok: true, done: false }; }
    habit.checks[key] = true;
    return { ok: true, done: true };
  }

  /* Current streak: consecutive scheduled days done, ending today — or
     yesterday if today is scheduled but not done yet (the day isn't over,
     so the streak is alive but not yet extended). Unscheduled days are
     skipped, they neither extend nor break a streak. Fixing yesterday
     (checking a missed past day) therefore revives the streak. */
  function currentStreak(habit, todayKey) {
    var key = todayKey;
    if (isScheduled(habit, key) && !isDone(habit, key)) key = addDays(key, -1);
    var streak = 0, guard = 0;
    while (guard++ < 36600) {
      if (isScheduled(habit, key)) {
        if (!isDone(habit, key)) break;
        streak++;
      }
      key = addDays(key, -1);
    }
    return streak;
  }

  function longestStreak(habit, todayKey) {
    var keys = Object.keys(habit.checks || {})
      .filter(function (k) { return isValidKey(k) && habit.checks[k]; }).sort();
    if (!keys.length) return 0;
    var run = 0, best = 0, key = keys[0];
    var end = diffDays(keys[0], todayKey) >= 0 ? todayKey : keys[keys.length - 1];
    var guard = 0;
    while (diffDays(key, end) >= 0 && guard++ < 36600) {
      if (isScheduled(habit, key)) {
        if (isDone(habit, key)) { run++; if (run > best) best = run; }
        else run = 0;
      }
      key = addDays(key, 1);
    }
    return best;
  }

  function totalDone(habit) {
    // Only truthy checks count: an unticked day stored as false (or any
    // falsy value) must not inflate totals, matching isDone().
    return Object.keys(habit.checks || {})
      .filter(function (k) { return isValidKey(k) && habit.checks[k]; }).length;
  }

  /* Completion over the last `windowDays` calendar days ending todayKey.
     Only scheduled days count, and days before the habit was created
     (createdKey) are excluded so a new habit isn't punished for the past. */
  function completionRate(habit, todayKey, windowDays) {
    var start = addDays(todayKey, -(windowDays - 1));
    if (habit.createdKey && diffDays(start, habit.createdKey) > 0) start = habit.createdKey;
    var scheduled = 0, done = 0, key = start, guard = 0;
    while (diffDays(key, todayKey) >= 0 && guard++ < 36600) {
      if (isScheduled(habit, key)) { scheduled++; if (isDone(habit, key)) done++; }
      key = addDays(key, 1);
    }
    return { scheduled: scheduled, done: done,
             rate: scheduled ? Math.round(100 * done / scheduled) : 0 };
  }

  /* ---------- aggregate stats ---------- */
  function activeHabits(state) {
    return (state.habits || []).filter(function (h) { return !h.archived; });
  }
  function daySummary(state, key) {
    var due = activeHabits(state).filter(function (h) { return isScheduled(h, key); });
    var done = due.filter(function (h) { return isDone(h, key); }).length;
    return { due: due.length, done: done,
             pct: due.length ? Math.round(100 * done / due.length) : 0 };
  }
  function lastNDays(state, todayKey, n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var key = addDays(todayKey, -i);
      var s = daySummary(state, key);
      out.push({ key: key, due: s.due, done: s.done, pct: s.pct });
    }
    return out;
  }
  function categoryStats(state, todayKey) {
    var byCat = {};
    activeHabits(state).forEach(function (h) {
      var c = h.category || 'Other';
      if (!byCat[c]) byCat[c] = { category: c, habits: 0, checks: 0, rate30Sum: 0 };
      byCat[c].habits++;
      byCat[c].checks += totalDone(h);
      byCat[c].rate30Sum += completionRate(h, todayKey, 30).rate;
    });
    return Object.keys(byCat).sort().map(function (c) {
      var r = byCat[c];
      return { category: c, habits: r.habits, checks: r.checks,
               avgRate30: r.habits ? Math.round(r.rate30Sum / r.habits) : 0 };
    });
  }
  function overallStats(state, todayKey) {
    var act = activeHabits(state);
    var best = 0, checks = 0;
    act.forEach(function (h) {
      checks += totalDone(h);
      var s = currentStreak(h, todayKey);
      if (s > best) best = s;
    });
    var today = daySummary(state, todayKey);
    var last7 = lastNDays(state, todayKey, 7);
    var due7 = last7.reduce(function (a, d) { return a + d.due; }, 0);
    var done7 = last7.reduce(function (a, d) { return a + d.done; }, 0);
    return { active: act.length,
             archived: (state.habits || []).length - act.length,
             totalChecks: checks, bestCurrentStreak: best,
             todayDue: today.due, todayDone: today.done, todayPct: today.pct,
             weekPct: due7 ? Math.round(100 * done7 / due7) : 0 };
  }

  /* ---------- reminders (honest, in-app) ----------
     A habit is "due" when it is scheduled today, not done yet, has a
     reminder time, and that time has passed. The UI surfaces these in-app
     and via the Notification API where the platform allows it; nothing
     fires while the app is fully closed (no background service). */
  function dueReminders(state, now) {
    var key = dateKey(now);
    var mins = now.getHours() * 60 + now.getMinutes();
    return activeHabits(state).filter(function (h) {
      if (!validTime(h.reminder)) return false;
      if (!isScheduled(h, key) || isDone(h, key)) return false;
      var p = h.reminder.split(':').map(Number);
      return mins >= p[0] * 60 + p[1];
    });
  }

  /* ---------- export / import ---------- */
  function exportData(state, now) {
    return { app: 'ochagwu-habits', version: 1,
             exportedAt: (now || new Date()).toISOString(),
             habits: (state.habits || []).map(sanitizeHabit).filter(Boolean) };
  }
  function sanitizeHabit(h) {
    if (!h || typeof h !== 'object') return null;
    var name = String(h.name || '').trim().slice(0, 80);
    if (!name) return null;
    var checks = {};
    if (h.checks && typeof h.checks === 'object') {
      Object.keys(h.checks).forEach(function (k) {
        if (isValidKey(k) && h.checks[k]) checks[k] = true;
      });
    }
    var days = Array.isArray(h.days)
      ? h.days.filter(function (d) { return Number.isInteger(d) && d >= 0 && d <= 6; })
      : [];
    days = days.filter(function (d, i) { return days.indexOf(d) === i; }).sort();
    return {
      id: String(h.id || ('h' + Math.random().toString(36).slice(2, 10))).slice(0, 40),
      name: name,
      category: CATEGORIES.indexOf(h.category) !== -1 ? h.category : 'Other',
      icon: String(h.icon || '✅').slice(0, 4),
      color: /^#[0-9a-fA-F]{6}$/.test(h.color || '') ? h.color : '#22c55e',
      days: days,
      reminder: validTime(h.reminder) ? h.reminder : '',
      note: String(h.note || '').slice(0, 200),
      archived: !!h.archived,
      createdKey: isValidKey(h.createdKey) ? h.createdKey : dateKey(),
      checks: checks
    };
  }
  /* Parse + validate imported JSON text. Returns {ok, state} or
     {ok:false, reason}. Never throws. */
  function parseImport(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not-json' }; }
    if (!obj || typeof obj !== 'object') return { ok: false, reason: 'not-object' };
    var list = Array.isArray(obj) ? obj : obj.habits;
    if (!Array.isArray(list)) return { ok: false, reason: 'no-habits' };
    if (list.length > 5000) return { ok: false, reason: 'too-many' };
    var habits = list.map(sanitizeHabit).filter(Boolean);
    if (!habits.length && list.length) return { ok: false, reason: 'no-valid-habits' };
    // De-duplicate ids so toggling one habit can never hit another.
    var seen = {};
    habits.forEach(function (h) {
      while (seen[h.id]) h.id = h.id + 'x';
      seen[h.id] = true;
    });
    return { ok: true, state: { habits: habits } };
  }

  var api = { CATEGORIES: CATEGORIES, dateKey: dateKey, parseKey: parseKey,
    isValidKey: isValidKey, addDays: addDays, diffDays: diffDays, weekday: weekday,
    isScheduled: isScheduled, isDone: isDone, toggleCheck: toggleCheck,
    currentStreak: currentStreak, longestStreak: longestStreak, totalDone: totalDone,
    completionRate: completionRate, activeHabits: activeHabits, daySummary: daySummary,
    lastNDays: lastNDays, categoryStats: categoryStats, overallStats: overallStats,
    dueReminders: dueReminders, exportData: exportData, sanitizeHabit: sanitizeHabit,
    parseImport: parseImport };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.HabitsCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
