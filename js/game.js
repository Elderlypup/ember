// Pure game math and date helpers. No DOM, so node --test can import it.

export const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now());

// ---- dates: always the local calendar day, never UTC ----
export const dkey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
export const weekday = (k) => parseKey(k).getDay(); // 0 = Sunday
export const weekStart = (k) => addDays(k, -((weekday(k) + 6) % 7)); // Monday

// ---- levels and tiers ----
export const MIN_LEVEL = 50, MAX_LEVEL = 99;
export const TIERS = ['Rookie', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Sapphire', 'Ruby', 'Diamond', 'Legend'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
export const costFor = (level) => 40 + 4 * (level - MIN_LEVEL); // XP from level to level + 1

export function levelInfo(total) {
  let level = MIN_LEVEL, left = Math.max(0, total);
  while (level < MAX_LEVEL && left >= costFor(level)) { left -= costFor(level); level++; }
  const need = level < MAX_LEVEL ? costFor(level) : 0;
  return { level, into: need ? left : 0, need, pct: need ? left / need : 1 };
}

export function tierOf(level) {
  const index = Math.min(TIERS.length - 1, Math.floor((level - MIN_LEVEL) / 5));
  return { index, name: TIERS[index], div: ROMAN[(level - MIN_LEVEL) % 5], start: MIN_LEVEL + index * 5 };
}
export const tierLabel = (level) => { const t = tierOf(level); return `${t.name} ${t.div}`; };

// ---- XP event log ----
export const XP = { task: 5, goal: 50, journal: 15, session: 5, workout: 20 };
export const totalXp = (s) => s.xp.reduce((a, e) => a + e.amount, 0);

export function award(s, source, refId, amount, date = dkey(), tagId = null) {
  if (!amount || s.xp.some((e) => e.source === source && e.refId === refId && e.date === date)) return 0;
  s.xp.push({ id: uid(), at: new Date().toISOString(), date, amount, source, refId, tagId });
  return amount;
}
export function revoke(s, source, refId, date) {
  const i = s.xp.findIndex((e) => e.source === source && e.refId === refId && (date == null || e.date === date));
  if (i < 0) return 0;
  return s.xp.splice(i, 1)[0].amount;
}

// ---- habits ----
export const isScheduled = (h, k) =>
  h.schedule.type === 'days' ? h.schedule.days.includes(weekday(k)) : true;
export const countOn = (s, h, k) => s.logs[h.id]?.[k] || 0;
export const doneOn = (s, h, k) => countOn(s, h, k) >= (h.target || 1);
export const createdKey = (h) => dkey(new Date(h.createdAt));

export function weekCount(s, h, k) {
  const start = weekStart(k);
  let n = 0;
  for (let i = 0; i < 7; i++) if (doneOn(s, h, addDays(start, i))) n++;
  return n;
}

// Tap the check: +1 toward target; tapping a finished habit undoes it. Returns XP change.
export function tapHabit(s, h, k) {
  const target = h.target || 1;
  const logs = (s.logs[h.id] ||= {});
  const c = logs[k] || 0;
  if (c >= target) { delete logs[k]; return -revoke(s, 'habit', h.id, k); }
  logs[k] = c + 1;
  if (logs[k] < target) return 0;
  // filling in a past day takes back its penalty (settleMisses re-adds it if undone)
  revoke(s, 'miss', h.id, k); revoke(s, 'miss', h.id, addDays(weekStart(k), 6));
  return award(s, 'habit', h.id, h.xp || 10, k, h.tagId);
}

export function habitStreak(s, h, today = dkey()) {
  const born = createdKey(h);
  let n = 0;
  if (h.schedule.type === 'weekly') {
    const per = h.schedule.perWeek || 1;
    for (let w = weekStart(today), first = true; w >= weekStart(born); w = addDays(w, -7), first = false) {
      if (weekCount(s, h, w) >= per) n++;
      else if (!first) break;
    }
    return n;
  }
  for (let k = today, i = 0; k >= born && i < 3660; k = addDays(k, -1), i++) {
    if (!isScheduled(h, k)) continue;
    if (doneOn(s, h, k)) n++;
    else if (k !== today) break;
  }
  return n;
}

// ---- missed work costs XP ----
// A scheduled habit not done by the end of its day loses its XP value; a weekly habit loses it for
// each session short at the end of the week; a to-do loses XP.task for each day it sits overdue.
// Only days from profile.penaltyFrom on count, so old history is never charged.
// shortcut: re-checks only the last MISS_WINDOW days, so a schedule edit can't rewrite older misses.
export const MISS_WINDOW = 28;
export function settleMisses(s, today = dkey()) {
  if (!s.profile.penaltyFrom) return 0;
  const floor = [s.profile.penaltyFrom, addDays(today, -MISS_WINDOW)].sort()[1];
  const have = new Set(s.xp.filter((e) => e.source === 'miss').map((e) => `${e.refId}|${e.date}`));
  let lost = 0;
  const hit = (refId, date, amount, tagId = null) => {
    if (amount <= 0 || have.has(`${refId}|${date}`)) return;
    s.xp.push({ id: uid(), at: new Date().toISOString(), date, amount: -amount, source: 'miss', refId, tagId });
    lost += amount;
  };
  for (const h of s.habits) {
    if (h.archived) continue;
    const from = [floor, createdKey(h)].sort()[1], xp = h.xp || 10;
    if (h.schedule.type === 'weekly') {
      let w = weekStart(from); if (w < from) w = addDays(w, 7); // only whole weeks
      for (; addDays(w, 6) < today; w = addDays(w, 7)) hit(h.id, addDays(w, 6), Math.max(0, (h.schedule.perWeek || 1) - weekCount(s, h, w)) * xp, h.tagId);
    } else {
      for (let k = from; k < today; k = addDays(k, 1)) if (isScheduled(h, k) && !doneOn(s, h, k)) hit(h.id, k, xp, h.tagId);
    }
  }
  for (const t of s.tasks) {
    const end = t.doneAt ? [t.doneDate, today].sort()[0] : today;
    for (let k = [floor, t.date].sort()[1]; k < end; k = addDays(k, 1)) hit(t.id, k, XP.task);
  }
  return lost;
}

// Days with any XP earned, counted back from today (an empty today doesn't break it).
export function overallStreak(s, today = dkey()) {
  const days = new Set(s.xp.filter((e) => e.amount > 0).map((e) => e.date));
  let k = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(k)) { n++; k = addDays(k, -1); }
  return n;
}

// Completion over the scheduled days since the habit was created, within the last `days` days.
export function completion(s, h, days, today = dkey()) {
  const born = createdKey(h);
  let done = 0, due = 0, span = 0;
  for (let i = 0; i < days; i++) {
    const k = addDays(today, -i);
    if (k < born) break;
    span++;
    if (doneOn(s, h, k)) done++;
    if (isScheduled(h, k)) due++;
  }
  if (h.schedule.type === 'weekly') due = Math.max(1, Math.round((span / 7) * (h.schedule.perWeek || 1)));
  return { done, due, pct: due ? Math.min(1, done / due) : 0 };
}

export function attributes(s, today = dkey()) {
  const from = addDays(today, -29);
  return s.tags.map((t) => {
    const xp30 = Math.max(0, s.xp.filter((e) => e.tagId === t.id && e.date >= from).reduce((a, e) => a + e.amount, 0));
    return { tag: t, xp30, score: Math.min(MAX_LEVEL, MIN_LEVEL + Math.floor(Math.sqrt(xp30))) };
  });
}

// Level at the end of each of the last `days` days.
export function levelHistory(s, days = 30, today = dkey()) {
  const byDay = {};
  for (const e of s.xp) byDay[e.date] = (byDay[e.date] || 0) + e.amount;
  const from = addDays(today, -(days - 1));
  let run = Object.entries(byDay).filter(([k]) => k < from).reduce((a, [, v]) => a + v, 0);
  const out = [];
  for (let i = 0; i < days; i++) {
    const k = addDays(from, i);
    run += byDay[k] || 0;
    out.push({ date: k, level: levelInfo(run).level, xp: run });
  }
  return out;
}

// ---- training ----
export const MUSCLE_LEVELS = [[0, '—'], [1, 'Starter'], [12, 'Building'], [36, 'Solid'], [72, 'Strong'], [120, 'Elite'], [180, 'Peak']];
export function muscleLevels(s, groups, today = dkey()) {
  const from = addDays(today, -29);
  const sets = Object.fromEntries(groups.map((g) => [g, 0]));
  for (const w of s.workouts) {
    if (!w.endedAt || dkey(new Date(w.startedAt)) < from) continue;
    for (const it of w.items) if (it.muscle in sets) sets[it.muscle] += it.sets.filter((x) => x.r > 0).length;
  }
  return groups.map((g) => {
    let idx = 0;
    MUSCLE_LEVELS.forEach(([min], i) => { if (sets[g] >= min) idx = i; });
    return { group: g, sets: sets[g], idx, label: MUSCLE_LEVELS[idx][1] };
  });
}

// ---- quit timers ----
export const lastSlip = (q) => q.relapses.length ? q.relapses[q.relapses.length - 1] : q.startAt;
export function bestRun(q, now = Date.now()) {
  const marks = [q.startAt, ...q.relapses].map((x) => new Date(x).getTime());
  let best = 0;
  for (let i = 1; i < marks.length; i++) best = Math.max(best, marks[i] - marks[i - 1]);
  return Math.max(best, now - marks[marks.length - 1]);
}
export function duration(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
}

// ---- reminders as a calendar file: iOS Calendar fires the alerts, no server needed ----
const icsText = (t) => String(t).replace(/[\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export function remindersIcs(habits, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const day = dkey(now).replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ember//Habit reminders//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ember'];
  for (const h of habits) {
    if (h.archived || !/^\d\d:\d\d$/.test(h.remindAt || '')) continue;
    const rule = h.schedule.type === 'days' && h.schedule.days.length ? `FREQ=WEEKLY;BYDAY=${h.schedule.days.map((d) => BYDAY[d]).join(',')}` : 'FREQ=DAILY';
    lines.push('BEGIN:VEVENT', `UID:ember-${h.id}@ember.local`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${h.remindAt.replace(':', '')}00`, 'DURATION:PT5M',
      `RRULE:${rule}`, `SUMMARY:${icsText(`${h.emoji || ''} ${h.name}`.trim())}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(h.name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
