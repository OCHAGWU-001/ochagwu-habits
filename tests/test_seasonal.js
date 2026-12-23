'use strict';
const assert = require('node:assert');
const S = require('../seasonal.js');
let n = 0; const t = fn => { fn(); n++; };
// Season window: 1-27 Dec on, auto-off 28 Dec (local dates, any year).
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 10, 30)), false)); // 30 Nov
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 11, 1)), true));   // 1 Dec
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 11, 24)), true));
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 11, 25)), true));  // Christmas
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 11, 27)), true));  // last day
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2026, 11, 28)), false)); // auto-off
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2027, 0, 1)), false));
t(() => assert.strictEqual(S.isChristmasSeason(new Date(2027, 11, 10)), true));  // yearly
t(() => assert.strictEqual(S.daysToChristmas(new Date(2026, 11, 1)), 24));
t(() => assert.strictEqual(S.daysToChristmas(new Date(2026, 11, 24)), 1));
t(() => assert.strictEqual(S.daysToChristmas(new Date(2026, 11, 25)), 0));
t(() => assert.strictEqual(S.daysToChristmas(new Date(2026, 11, 28)), 0));
t(() => assert.ok(S.bannerText(new Date(2026, 11, 22)).includes('3 days to Christmas')));
t(() => assert.ok(S.bannerText(new Date(2026, 11, 24)).includes('1 day to Christmas')));
t(() => assert.ok(S.bannerText(new Date(2026, 11, 25)).includes('Merry Christmas!')));
t(() => assert.ok(S.bannerText(new Date(2026, 11, 26)).includes('Boxing Day')));
t(() => assert.strictEqual(S.bannerText(new Date(2026, 11, 28)), null));
t(() => assert.strictEqual(S.bannerText(new Date(2026, 5, 15)), null));
console.log(`All ${n} seasonal tests passed.`);
