import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/game.js';
import { fresh, load, save, parseBackup } from '../js/store.js';

const habit = (over = {}) => ({ id: 'h1', name: 'Run', tagId: 't1', schedule: { type: 'daily', days: [], perWeek: 3 }, target: 1, xp: 10, createdAt: new Date(2026, 0, 1).toISOString(), ...over });

test('dates stay on the local calendar across month ends and DST', () => {
  assert.equal(g.addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(g.addDays('2026-03-08', 1), '2026-03-09'); // US DST change
  assert.equal(g.addDays('2026-11-01', -1), '2026-10-31');
  assert.equal(g.weekStart('2026-12-03'), '2026-11-30'); // Thursday -> Monday
});

test('level curve: starts at 50, each level costs more, caps at 99', () => {
  assert.deepEqual(g.levelInfo(0), { level: 50, into: 0, need: 40, pct: 0 });
  assert.equal(g.levelInfo(40).level, 51);
  assert.equal(g.levelInfo(39).level, 50);
  assert.equal(g.levelInfo(40 + 44).level, 52);
  assert.equal(g.levelInfo(1e9).level, 99);
  assert.equal(g.levelInfo(1e9).pct, 1);
  assert.equal(g.tierLabel(50), 'Rookie I');
  assert.equal(g.tierLabel(67), 'Gold III');
  assert.equal(g.tierLabel(99), 'Legend V');
});

test('tapping a habit awards once at target and undo removes the XP', () => {
  const s = fresh(); const h = habit({ target: 2 });
  assert.equal(g.tapHabit(s, h, '2026-12-03'), 0);
  assert.equal(g.tapHabit(s, h, '2026-12-03'), 10);
  assert.equal(g.totalXp(s), 10);
  assert.ok(g.doneOn(s, h, '2026-12-03'));
  assert.equal(g.tapHabit(s, h, '2026-12-03'), -10);
  assert.equal(g.totalXp(s), 0);
  assert.equal(g.countOn(s, h, '2026-12-03'), 0);
});

test('award is idempotent per source, ref and day', () => {
  const s = fresh();
  assert.equal(g.award(s, 'journal', 'journal', 15, '2026-12-03'), 15);
  assert.equal(g.award(s, 'journal', 'journal', 15, '2026-12-03'), 0);
  assert.equal(g.award(s, 'journal', 'journal', 15, '2026-12-04'), 15);
});

test('habit streak skips unscheduled days and an unfinished today', () => {
  const s = fresh(); const h = habit({ schedule: { type: 'days', days: [1, 3, 5] } }); // Mon Wed Fri
  for (const k of ['2026-11-23', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-02']) g.tapHabit(s, h, k);
  assert.equal(g.habitStreak(s, h, '2026-12-03'), 5); // Thu not scheduled
  assert.equal(g.habitStreak(s, h, '2026-12-04'), 5); // Fri not done yet, still 5
  assert.equal(g.habitStreak(s, h, '2026-12-05'), 0); // Fri missed
});

test('weekly habit streak counts weeks meeting the target', () => {
  const s = fresh(); const h = habit({ schedule: { type: 'weekly', days: [], perWeek: 2 } });
  for (const k of ['2026-11-17', '2026-11-19', '2026-11-24', '2026-11-26', '2026-12-01']) g.tapHabit(s, h, k);
  assert.equal(g.habitStreak(s, h, '2026-12-03'), 2); // this week 1/2 does not break it
});

test('overall streak and completion', () => {
  const s = fresh(); const h = habit();
  for (const k of ['2026-11-30', '2026-12-01', '2026-12-02']) g.tapHabit(s, h, k);
  assert.equal(g.overallStreak(s, '2026-12-03'), 3);
  assert.equal(g.overallStreak(s, '2026-12-04'), 0);
  const c = g.completion(s, { ...h, createdAt: new Date(2026, 10, 30).toISOString() }, 30, '2026-12-03');
  assert.deepEqual([c.done, c.due], [3, 4]);
});

test('level history ends at the current level', () => {
  const s = fresh(); g.award(s, 'x', 'a', 100, '2026-12-01');
  const hist = g.levelHistory(s, 5, '2026-12-03');
  assert.equal(hist.length, 5);
  assert.equal(hist[0].level, 50);
  assert.equal(hist.at(-1).level, g.levelInfo(100).level);
});

test('quit timer best run and durations', () => {
  const q = { startAt: '2026-11-01T00:00:00Z', relapses: ['2026-11-11T00:00:00Z'] };
  assert.equal(g.bestRun(q, Date.parse('2026-11-12T00:00:00Z')), 10 * 864e5);
  assert.equal(g.duration(90 * 60000), '1h 30m');
  assert.equal(g.duration(26 * 3600000), '1d 2h');
});

test('store round-trips and rejects bad backups', () => {
  const mem = new Map(); const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const s = fresh(); s.profile.name = 'Z'; save(s, storage);
  assert.equal(load(storage).profile.name, 'Z');
  mem.set('ember.v1', '{broken'); assert.equal(load(storage).profile.name, '');
  assert.throws(() => parseBackup('nope'));
  assert.throws(() => parseBackup('{"v":2}'));
  assert.equal(parseBackup(JSON.stringify(s)).profile.name, 'Z');
});

test('reminder calendar: one event per habit with a time, escaped, right repeat rule', () => {
  const ics = g.remindersIcs([
    habit({ id: 'a', name: 'Read; then sleep, ok', remindAt: '21:30' }),
    habit({ id: 'b', name: 'Gym', remindAt: '07:05', schedule: { type: 'days', days: [1, 3, 5] } }),
    habit({ id: 'c', name: 'No time' }),
    habit({ id: 'd', name: 'Gone', remindAt: '08:00', archived: true }),
  ], new Date(2026, 11, 3, 12));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.ok(ics.includes('DTSTART:20261203T213000\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY\r\nSUMMARY:Read\\; then sleep\\, ok\r\n'));
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});

test('missed habits cost their XP, only from penaltyFrom, and filling the day in takes it back', () => {
  const s = fresh(); s.profile.penaltyFrom = '2026-11-30';
  const h = habit({ xp: 20 }); s.habits = [h];
  assert.equal(g.settleMisses(s, '2026-12-03'), 60); // Nov 30, Dec 1, Dec 2; today not yet; earlier days never
  assert.equal(g.settleMisses(s, '2026-12-03'), 0); // idempotent
  assert.equal(g.totalXp(s), -60);
  assert.equal(g.levelInfo(g.totalXp(s)).level, 50);
  assert.equal(g.overallStreak(s, '2026-12-03'), 0); // losses don't count as streak days
  g.tapHabit(s, h, '2026-12-01');
  assert.equal(g.totalXp(s), -40 + 20);
  g.tapHabit(s, h, '2026-12-01'); // undo: the miss comes back on the next settle
  assert.equal(g.settleMisses(s, '2026-12-03'), 20);
  assert.equal(g.totalXp(s), -60);
});

test('some-days habits only miss scheduled days; weekly habits miss per short session at week end', () => {
  const s = fresh(); s.profile.penaltyFrom = '2026-11-23';
  const mwf = habit({ id: 'a', xp: 10, schedule: { type: 'days', days: [1, 3, 5] } });
  const wk = habit({ id: 'b', xp: 5, schedule: { type: 'weekly', days: [], perWeek: 3 } });
  s.habits = [mwf, wk];
  g.tapHabit(s, wk, '2026-11-24');
  // Week of Nov 23: M W F missed (30) + weekly 2 short (10). Dec 3 is Thu: Nov 30 + Dec 2 missed (20). Current week not judged yet.
  assert.equal(g.settleMisses(s, '2026-12-03'), 30 + 10 + 20);
  g.tapHabit(s, wk, '2026-11-25'); // filling the past week in shrinks its penalty
  assert.equal(g.settleMisses(s, '2026-12-03'), 5);
  assert.equal(g.totalXp(s), -30 - 5 - 20 + 10);
});

test('overdue to-dos lose XP each day until done', () => {
  const s = fresh(); s.profile.penaltyFrom = '2026-11-01';
  s.tasks = [{ id: 't', title: 'Call mum', date: '2026-12-01', doneAt: null, doneDate: null },
    { id: 'u', title: 'Done late', date: '2026-11-28', doneAt: 'x', doneDate: '2026-11-30' }];
  assert.equal(g.settleMisses(s, '2026-12-03'), 2 * g.XP.task + 2 * g.XP.task);
});

test('tree grows with level, wilts with misses, keeps its shape', async () => {
  const { treeSvg, stageOf } = await import('../js/tree.js');
  const count = (svg, g_) => (svg.match(new RegExp(`<g class="${g_}"[^>]*>(.*?)</g>`))[1].match(/<(line|circle)/g) || []).length;
  const small = treeSvg({ growth: 0 }), big = treeSvg({ growth: 1 });
  assert.ok(count(small, 'wood') <= 4);
  assert.ok(count(big, 'wood') > 100);
  assert.equal(treeSvg({ growth: 0.5 }), treeSvg({ growth: 0.5 }));
  const dry = treeSvg({ growth: 1, wilt: 1 });
  assert.ok(count(dry, 'fallen') > 0 && count(dry, 'leaves') < count(big, 'leaves'));
  assert.deepEqual([stageOf(50), stageOf(64), stageOf(65), stageOf(99)], [0, 2, 3, 7]);
});
