/* OCHAGWU Habits core tests — run: node tests/test_habits.js */
'use strict';
const assert = require('assert');
const C = require('../habits-core.js');
let n = 0;
function eq(a, b, msg) { assert.deepStrictEqual(a, b, msg); n++; }
function ok(v, msg) { assert.ok(v, msg); n++; }
function habit(over) {
  return Object.assign({ id: 'h1', name: 'Read', category: 'Learning', icon: '📚',
    color: '#22c55e', days: [], reminder: '', note: '', archived: false,
    createdKey: '2026-12-01', checks: {} }, over || {});
}

/* dates */
eq(C.dateKey(new Date(2026, 11, 23, 23, 59)), '2026-12-23');
eq(C.addDays('2026-12-31', 1), '2027-01-01', 'year rollover');
eq(C.addDays('2026-03-01', -1), '2026-02-28', 'non-leap Feb');
eq(C.addDays('2028-03-01', -1), '2028-02-29', 'leap Feb');
eq(C.addDays('2026-01-01', -1), '2025-12-31');
eq(C.diffDays('2026-12-23', '2026-12-23'), 0);
eq(C.diffDays('2026-12-23', '2027-01-23'), 31);
eq(C.diffDays('2026-12-23', '2026-12-22'), -1);
ok(!C.isValidKey('2026-02-31'), 'rollover date rejected');
ok(!C.isValidKey('23-12-2026')); ok(!C.isValidKey('')); ok(!C.isValidKey(null));
eq(C.weekday('2026-12-23'), 3, '23 Dec 2026 is Wednesday');

/* toggle + fix yesterday + future guard */
let h = habit();
eq(C.toggleCheck(h, '2026-12-23', '2026-12-23'), { ok: true, done: true });
eq(C.toggleCheck(h, '2026-12-24', '2026-12-23'), { ok: false, reason: 'future' });
ok(!C.isDone(h, '2026-12-24'), 'future never stored');
eq(C.toggleCheck(h, '2026-12-22', '2026-12-23'), { ok: true, done: true }, 'fix yesterday');
eq(C.toggleCheck(h, '2026-12-22', '2026-12-23'), { ok: true, done: false }, 'untick past day');
eq(C.toggleCheck(h, 'garbage', '2026-12-23').ok, false);
/* an invalid todayKey must not bypass the future-day guard (NaN diff) */
h = habit();
eq(C.toggleCheck(h, '2026-12-24', 'garbage'), { ok: false, reason: 'invalid-date' });
eq(C.toggleCheck(h, '2026-12-24', ''), { ok: false, reason: 'invalid-date' });
eq(C.toggleCheck(h, '2026-12-24', null), { ok: false, reason: 'invalid-date' });
ok(!C.isDone(h, '2026-12-24'), 'nothing stored when todayKey invalid');

/* streaks: basic, grace for today-not-done, broken, fixed-yesterday revival */
h = habit({ checks: { '2026-12-21': 1, '2026-12-22': 1, '2026-12-23': 1 } });
eq(C.currentStreak(h, '2026-12-23'), 3);
h = habit({ checks: { '2026-12-21': 1, '2026-12-22': 1 } });
eq(C.currentStreak(h, '2026-12-23'), 2, 'today pending does not break streak');
h = habit({ checks: { '2026-12-20': 1, '2026-12-21': 1, '2026-12-23': 1 } });
eq(C.currentStreak(h, '2026-12-23'), 1, 'missed yesterday breaks streak');
C.toggleCheck(h, '2026-12-22', '2026-12-23'); // fix yesterday
eq(C.currentStreak(h, '2026-12-23'), 4, 'fixing yesterday revives full streak');
eq(C.currentStreak(habit(), '2026-12-23'), 0);
h = habit({ checks: { '2026-12-23': 1 } });
eq(C.currentStreak(h, '2026-12-23'), 1, 'first day streak');

/* streak across month/year boundary */
h = habit({ checks: { '2026-12-30': 1, '2026-12-31': 1, '2027-01-01': 1 } });
eq(C.currentStreak(h, '2027-01-01'), 3, 'streak across New Year');

/* scheduled weekdays only (Mon/Wed/Fri = 1,3,5); 23 Dec 2026 = Wed */
h = habit({ days: [1, 3, 5], checks: { '2026-12-18': 1, '2026-12-21': 1, '2026-12-23': 1 } });
ok(C.isScheduled(h, '2026-12-23') && !C.isScheduled(h, '2026-12-22'));
eq(C.currentStreak(h, '2026-12-23'), 3, 'unscheduled days skipped, not breaking');
eq(C.currentStreak(h, '2026-12-24'), 3, 'unscheduled today keeps streak');
h = habit({ days: [1, 3, 5], checks: { '2026-12-18': 1, '2026-12-23': 1 } });
eq(C.currentStreak(h, '2026-12-23'), 1, 'missed scheduled Monday breaks it');

/* longest streak */
h = habit({ checks: { '2026-12-01': 1, '2026-12-02': 1, '2026-12-03': 1,
                      '2026-12-05': 1, '2026-12-06': 1 } });
eq(C.longestStreak(h, '2026-12-23'), 3);
eq(C.longestStreak(habit(), '2026-12-23'), 0);
eq(C.totalDone(h), 5);

/* completion rate respects creation date */
h = habit({ createdKey: '2026-12-21', checks: { '2026-12-21': 1, '2026-12-23': 1 } });
eq(C.completionRate(h, '2026-12-23', 30), { scheduled: 3, done: 2, rate: 67 });
h = habit({ days: [3], createdKey: '2026-12-01', checks: { '2026-12-23': 1 } });
eq(C.completionRate(h, '2026-12-23', 7), { scheduled: 1, done: 1, rate: 100 });

/* aggregate stats, archive excluded */
const state = { habits: [
  habit({ id: 'a', category: 'Health', checks: { '2026-12-22': 1, '2026-12-23': 1 } }),
  habit({ id: 'b', category: 'Health', checks: { '2026-12-22': 1 } }),
  habit({ id: 'c', category: 'Work', archived: true, checks: { '2026-12-23': 1 } })
]};
const s = C.overallStats(state, '2026-12-23');
eq([s.active, s.archived, s.todayDue, s.todayDone, s.todayPct, s.bestCurrentStreak, s.totalChecks],
   [2, 1, 2, 1, 50, 2, 3]);
eq(C.daySummary(state, '2026-12-22'), { due: 2, done: 2, pct: 100 });
eq(C.lastNDays(state, '2026-12-23', 14).length, 14);
eq(C.lastNDays(state, '2026-12-23', 14)[13].key, '2026-12-23');
const cats = C.categoryStats(state, '2026-12-23');
eq(cats.length, 1); eq(cats[0].category, 'Health'); eq(cats[0].habits, 2);

/* unlimited habits: 300 habits, stats still correct + fast */
const many = { habits: Array.from({ length: 300 }, (_, i) =>
  habit({ id: 'm' + i, checks: { '2026-12-23': 1 } })) };
eq(C.overallStats(many, '2026-12-23').todayDone, 300);

/* reminders */
const rState = { habits: [
  habit({ id: 'r1', reminder: '07:00' }),
  habit({ id: 'r2', reminder: '23:59' }),
  habit({ id: 'r3', reminder: '07:00', checks: { '2026-12-23': 1 } }),
  habit({ id: 'r4', reminder: '07:00', archived: true }),
  habit({ id: 'r5', reminder: '07:00', days: [0] }) // Sundays only; 23 Dec = Wed
]};
eq(C.dueReminders(rState, new Date(2026, 11, 23, 8, 0)).map(x => x.id), ['r1']);
eq(C.dueReminders(rState, new Date(2026, 11, 23, 6, 59)).length, 0, 'not yet due');

/* export/import round-trip = persistence shape */
const exported = JSON.stringify(C.exportData(state, new Date(2026, 11, 23)));
const back = C.parseImport(exported);
ok(back.ok); eq(back.state.habits.length, 3);
eq(back.state.habits[0].checks, { '2026-12-22': true, '2026-12-23': true });
eq(C.currentStreak(back.state.habits[0], '2026-12-23'), 2, 'streak survives round-trip');

/* import validation: junk in, safe state or clean refusal out */
eq(C.parseImport('not json').ok, false);
eq(C.parseImport('{"habits":"nope"}').ok, false);
eq(C.parseImport('42').ok, false);
const dirty = C.parseImport(JSON.stringify({ habits: [
  { name: '  Gym  ', category: 'Bogus', color: 'red', days: [1, 1, 9, -1, 'x'],
    reminder: '25:99', checks: { '2026-12-23': 1, 'bad': 1, '2026-02-31': 1 } },
  { name: '' }, null, { name: 'Gym', id: 'dup' }, { name: 'Run', id: 'dup' }
]}));
ok(dirty.ok);
eq(dirty.state.habits.length, 3, 'nameless/null dropped');
eq(dirty.state.habits[0].name, 'Gym');
eq(dirty.state.habits[0].category, 'Other');
eq(dirty.state.habits[0].color, '#22c55e');
eq(dirty.state.habits[0].days, [1]);
eq(dirty.state.habits[0].reminder, '');
eq(Object.keys(dirty.state.habits[0].checks), ['2026-12-23'], 'invalid check dates dropped');
ok(dirty.state.habits[1].id !== dirty.state.habits[2].id, 'duplicate ids de-duplicated');
const xss = C.parseImport(JSON.stringify({ habits: [{ name: '<script>alert(1)</script>' }] }));
ok(xss.ok && xss.state.habits[0].name.includes('<script>'),
   'name stored raw; UI escapes on render (esc() in app.js)');

/* falsy stored checks never count as done */
h = habit({ checks: { '2026-12-21': false, '2026-12-22': 0, '2026-12-23': 1 } });
eq(C.totalDone(h), 1, 'false/0 checks do not inflate totalDone');
eq(C.longestStreak(h, '2026-12-23'), 1, 'false checks do not extend longest streak');
eq(C.totalDone(habit({ checks: { '2026-12-23': false } })), 0);
/* duplicate/invalid weekdays: [1x7] is Mondays-only, not every day
   (26 Dec 2026; 21 Dec 2026 = Mon, 22 Dec = Tue, 23 Dec = Wed) */
h = habit({ days: [1, 1, 1, 1, 1, 1, 1] });
ok(C.isScheduled(h, '2026-12-21'), 'duplicate Mondays still scheduled Monday');
ok(!C.isScheduled(h, '2026-12-22'), 'duplicate Mondays not scheduled Tuesday');
ok(C.isScheduled(habit({ days: [0, 1, 2, 3, 4, 5, 6, 6] }), '2026-12-23'),
   'all seven distinct days scheduled');
ok(C.isScheduled(habit({ days: [9, 'x'] }), '2026-12-23'),
   'no valid days = every day, matching sanitizeHabit');
console.log('test_habits.js: all ' + n + ' assertions passed');
