import { load, save, fresh, parseBackup } from './store.js';
import * as g from './game.js';
import { AREAS, TAG_COLORS, EMOJI, PROMPTS, AFFIRMATIONS, QUOTES, MUSCLES, EXERCISES, BREATHS, daily } from './content.js';
import { askCoach, CRISIS } from './coach.js';
import { treeSvg, STAGES, stageOf, BLOSSOM_AT, EMBER_AT } from './tree.js';

const { dkey, addDays, parseKey, levelInfo, tierOf, tierLabel, totalXp, award, revoke } = g;
let s = load();
const ui = { day: dkey(), healthDay: dkey(), healthMode: 'food', armed: null, picking: false, coachBusy: false, coachError: '', onboard: { step: 0, areas: [] }, run: null };
const $ = (sel, root = document) => root.querySelector(sel);
const main = $('#main'), sheet = $('#sheet'), tabbar = $('#tabbar');

// ---------- helpers ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const tag = (id) => s.tags.find((t) => t.id === id);
const fmtDay = (k, opts = { weekday: 'short', month: 'short', day: 'numeric' }) => parseKey(k).toLocaleDateString(undefined, opts);
const dayLabel = (k) => k === dkey() ? 'Today' : k === addDays(dkey(), -1) ? 'Yesterday' : k === addDays(dkey(), 1) ? 'Tomorrow' : fmtDay(k);
const fmtTime = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WDL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const P = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  flame: '<path d="M12 3c.8 3.6 5 5.4 5 10a5 5 0 0 1-10 0c0-2.4 1.3-3.6 2-5 .9 1.3 1.8 1.9 2.8 2-.9-2.4-.9-4.6.2-7z"/>',
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  progress: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  health: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  mind: '<path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z"/><path d="M5 19l8-8"/>',
  rank: '<path d="M12 3l7.5 3v6c0 4.4-3.2 7.7-7.5 9-4.3-1.3-7.5-4.6-7.5-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

function commit() {
  g.settleMisses(s); // e.g. a past day was un-ticked
  try { save(s); } catch { toast("Couldn't save: this phone's storage for Ember is full.", 'bad'); }
  render();
}

let toastTimer;
function toast(text, kind = '') {
  const t = $('#toast');
  t.textContent = text; t.className = `toast show ${kind}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = 'toast'), 2200);
}

// Run something that may change XP; show the gain and any level-up.
function gain(fn) {
  const before = levelInfo(totalXp(s)).level;
  const d = fn() || 0;
  commit();
  const after = levelInfo(totalXp(s)).level;
  if (after > before) celebrate(after);
  else if (d > 0) toast(`Nice. +${d} XP`, 'xp');
  else if (d < 0) toast(`Undone. ${d} XP`);
}
function celebrate(level) {
  const el = $('#celebrate'), t = tierOf(level);
  const newTier = t.start === level && level > g.MIN_LEVEL;
  el.innerHTML = `<div class="cele-card" role="alertdialog" aria-labelledby="cele-h">
    <div class="cele-flame">${icon('flame')}</div>
    <p class="muted">${newTier ? 'New tier' : 'Level up'}</p>
    <h2 id="cele-h" class="display">${level}</h2>
    <p class="lg">${esc(tierLabel(level))}</p>
    <button class="btn primary" data-a="cele-close">Keep going</button></div>`;
  el.hidden = false;
  $('button', el).focus();
}

// two-tap destructive buttons: first tap arms, second within 3s acts
function armed(key) {
  if (ui.armed === key) { ui.armed = null; return true; }
  ui.armed = key; render();
  setTimeout(() => { if (ui.armed === key) { ui.armed = null; render(); } }, 3000);
  return false;
}
const dangerBtn = (key, label, attrs) =>
  `<button class="btn danger ${ui.armed === key ? 'armed' : ''}" ${attrs}>${ui.armed === key ? 'Tap again to confirm' : label}</button>`;

// ---------- routing ----------
const TABS = { today: 'Today', grow: 'Grow', progress: 'Progress', health: 'Health', mind: 'Mind', rank: 'Rank' };
function route() {
  const [tab, sheetName, id] = location.hash.slice(1).split('/');
  return { tab: TABS[tab] ? tab : 'today', sheet: sheetName || null, id: id || null };
}
const go = (h) => { location.hash = h; };
const close = () => go(route().tab);

// ---------- shared pieces ----------
function header(title) {
  const streak = g.overallStreak(s);
  return `<header class="top"><h1>${esc(title)}</h1><div class="top-actions">
    <span class="streak ${streak ? 'on' : ''}" title="Day streak" aria-label="${streak} day streak">${icon('flame')}<b>${streak}</b></span>
    <button class="icon-btn" data-a="go" data-h="${route().tab}/settings" aria-label="Settings">${icon('gear')}</button></div></header>`;
}
function ring(pct, size, stroke, inner = '') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle class="ring-bg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
    <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, pct))}"/>${inner}</svg>`;
}
const bar = (pct, cls = '') => `<div class="bar ${cls}"><span style="width:${Math.max(0, Math.min(100, pct * 100)).toFixed(1)}%"></span></div>`;
const empty = (text, action = '') => `<div class="empty"><p>${text}</p>${action}</div>`;
const schedText = (h) => h.schedule.type === 'daily' ? 'Every day'
  : h.schedule.type === 'weekly' ? `${h.schedule.perWeek}× a week`
  : h.schedule.days.length === 7 ? 'Every day' : h.schedule.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WDL[d]).join(' ');

// ---------- onboarding ----------
function welcome() {
  const o = ui.onboard;
  if (o.step === 0) return `<section class="welcome">
    <div class="welcome-mark">${icon('flame')}</div>
    <h1 class="display-sm">Ember</h1>
    <p class="lead">Show up for small things every day. Earn XP, climb from Rookie to Legend, and keep the fire going.</p>
    <form data-f="ob-name" class="stack">
      <label class="field"><span>What should I call you?</span><input name="name" autocomplete="given-name" maxlength="40" placeholder="Your name" value="${esc(s.profile.name)}"></label>
      <button class="btn primary big">Next</button></form>
    <p class="fine">Everything stays on this phone. No account, no ads, no paywall.</p></section>`;
  if (o.step === 1) return `<section class="welcome">
    <h1 class="title">What are you working on?</h1><p class="lead">Pick any. You can change everything later.</p>
    <div class="chips">${AREAS.map((a) => `<button class="chip-btn ${o.areas.includes(a.id) ? 'on' : ''}" data-a="ob-area" data-id="${a.id}" aria-pressed="${o.areas.includes(a.id)}" style="--c:${a.color}">${esc(a.name)}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn ghost" data-a="ob-step" data-n="0">Back</button><button class="btn primary big" data-a="ob-step" data-n="2" ${o.areas.length ? '' : 'disabled'}>Next</button></div></section>`;
  const picks = AREAS.filter((a) => o.areas.includes(a.id));
  return `<section class="welcome"><h1 class="title">Start with these?</h1><p class="lead">Untick anything that isn't you. Small beats ambitious.</p>
    <form data-f="ob-finish" class="stack">${picks.map((a) => a.habits.map((h, i) => `
      <label class="check-row"><input type="checkbox" name="h" value="${a.id}:${i}" checked><span class="emoji">${h.emoji}</span><span><b>${esc(h.name)}</b><small>${esc(a.name)} · ${esc(schedText(h))}${h.target ? ` · ${h.target} ${esc(h.unit)}` : ''}</small></span></label>`).join('')).join('')}
      <div class="row-btns"><button type="button" class="btn ghost" data-a="ob-step" data-n="1">Back</button><button class="btn primary big">Let's go</button></div></form></section>`;
}

// ---------- Today ----------
function installBanner() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (standalone || s.profile.hideInstall) return '';
  return `<div class="banner"><p><b>Put Ember on your Home Screen.</b> In Safari tap Share, then “Add to Home Screen”. It then opens like any app, full-screen and offline.</p><button class="icon-btn" data-a="hide-install" aria-label="Dismiss">${icon('x')}</button></div>`;
}
function dayStats(k) {
  const hs = s.habits.filter((h) => !h.archived && g.isScheduled(h, k) && g.createdKey(h) <= k && h.schedule.type !== 'weekly');
  return { due: hs.length, done: hs.filter((h) => g.doneOn(s, h, k)).length };
}
function tasksFor(k) {
  const today = dkey();
  return s.tasks.filter((t) => k === today ? (!t.doneAt && t.date <= today) || t.doneDate === today : t.date === k)
    .sort((a, b) => !!a.doneAt - !!b.doneAt || a.date.localeCompare(b.date));
}
function habitRow(h, k) {
  const today = dkey(), c = g.countOn(s, h, k), target = h.target || 1, done = c >= target, t = tag(h.tagId);
  const weekly = h.schedule.type === 'weekly' ? ` · ${g.weekCount(s, h, k)}/${h.schedule.perWeek} this week` : '';
  const streak = g.habitStreak(s, h, k > today ? today : k);
  return `<li class="row ${done ? 'done' : ''}">
    <button class="row-main" data-a="go" data-h="today/habit/${h.id}">
      <span class="emoji" aria-hidden="true">${esc(h.emoji || '✅')}</span>
      <span class="row-text"><span class="row-title">${esc(h.name)}</span>
      <span class="row-sub">${t ? `<span class="tag" style="--c:${esc(t.color)}">${esc(t.name)}</span>` : ''}${target > 1 ? `${c}/${target} ${esc(h.unit || '')}` : esc(schedText(h))}${weekly}${streak > 1 ? ` · <span class="hot">${icon('flame', 'sm')}${streak}</span>` : ''}</span></span></button>
    <button class="check ${done ? 'on' : ''} ${target > 1 && !done ? 'count' : ''}" data-a="tap" data-id="${h.id}" aria-pressed="${done}" aria-label="${done ? 'Undo' : 'Mark done'}: ${esc(h.name)}" ${k > today ? 'disabled' : ''}>
      ${target > 1 && !done ? `<span>${c}</span>` : icon('check')}</button></li>`;
}
function todayView() {
  const k = ui.day, today = dkey();
  const li = levelInfo(totalXp(s)), t = tierOf(li.level);
  const todayXp = s.xp.filter((e) => e.date === today).reduce((a, e) => a + e.amount, 0);
  const hs = s.habits.filter((h) => !h.archived && g.isScheduled(h, k) && g.createdKey(h) <= k);
  const tasks = tasksFor(k);
  const strip = [-3, -2, -1, 0, 1, 2, 3].map((n) => {
    const d = addDays(today, n), st = dayStats(d);
    return `<button class="day ${d === k ? 'sel' : ''} ${d === today ? 'today' : ''}" data-a="day" data-k="${d}" aria-label="${fmtDay(d)}" aria-pressed="${d === k}">
      <span class="wd">${WD[g.weekday(d)]}</span>${ring(st.due ? st.done / st.due : 0, 38, 3, `<text x="19" y="23.5" text-anchor="middle">${parseKey(d).getDate()}</text>`)}</button>`;
  }).join('');
  return `${header(s.profile.name ? `Hey, ${s.profile.name}` : 'Today')}${installBanner()}
  <button class="hero card" data-a="go" data-h="rank" aria-label="Level ${li.level}, ${tierLabel(li.level)}. Open rank.">
    ${ring(li.pct, 132, 10, `<text x="66" y="74" text-anchor="middle" class="ring-num">${li.level}</text><text x="66" y="96" text-anchor="middle" class="ring-sub">LEVEL</text>`)}
    <span class="hero-text"><span class="tier t${t.index}">${esc(tierLabel(li.level))}</span>
      <span class="muted">${li.need ? `${li.into} / ${li.need} XP to ${li.level + 1}` : 'Max level'}</span>
      <span class="xp-today">+${todayXp} XP today</span></span></button>
  <nav class="strip" aria-label="Pick a day">${strip}</nav>
  <section class="sec"><div class="sec-h"><h2>${esc(dayLabel(k))}</h2><span class="row-btns">${k !== today ? `<button class="link" data-a="day" data-k="${today}">Back to today</button>` : ''}<button class="btn sm" data-a="go" data-h="today/habit/new">${icon('plus')} Habit</button></span></div>
    ${hs.length ? `<ul class="list">${hs.map((h) => habitRow(h, k)).join('')}</ul>`
      : empty(s.habits.some((h) => !h.archived) ? 'Nothing scheduled for this day.' : 'No habits yet. Add one small thing you can do today.', `<button class="btn primary" data-a="go" data-h="today/habit/new">Add a habit</button>`)}
  </section>
  <section class="sec"><div class="sec-h"><h2>To-dos</h2></div>
    <ul class="list">${tasks.map((x) => `<li class="row task ${x.doneAt ? 'done' : ''}">
      <button class="check sm ${x.doneAt ? 'on' : ''}" data-a="task" data-id="${x.id}" aria-pressed="${!!x.doneAt}" aria-label="${x.doneAt ? 'Undo' : 'Done'}: ${esc(x.title)}" ${k > today ? 'disabled' : ''}>${icon('check')}</button>
      <span class="row-text"><span class="row-title">${esc(x.title)}</span>${x.date < k && !x.doneAt ? `<span class="row-sub late">From ${esc(dayLabel(x.date))} · −${g.XP.task} XP a day</span>` : ''}</span>
      <button class="icon-btn quiet" data-a="task-del" data-id="${x.id}" aria-label="Delete ${esc(x.title)}">${icon('x')}</button></li>`).join('')}</ul>
    <form data-f="task-add" class="inline-add"><label class="sr" for="task-in">New to-do</label><input id="task-in" name="title" maxlength="120" placeholder="Add a to-do for ${esc(dayLabel(k).toLowerCase())}" autocomplete="off"><button class="btn" aria-label="Add to-do">${icon('plus')}</button></form>
  </section>`;
}

function habitSheet(id) {
  const h = s.habits.find((x) => x.id === id) || { name: '', emoji: '✅', tagId: s.tags[0]?.id || '', schedule: { type: 'daily', days: [1, 2, 3, 4, 5], perWeek: 3 }, target: 1, unit: '', xp: 10 };
  const isNew = !s.habits.includes(h);
  const emojis = EMOJI.includes(h.emoji) ? EMOJI : [h.emoji, ...EMOJI];
  return sheetWrap(isNew ? 'New habit' : 'Edit habit', `
  <form data-f="habit" data-id="${isNew ? '' : h.id}" class="stack">
    <label class="field"><span>Name</span><input name="name" required maxlength="60" value="${esc(h.name)}" placeholder="e.g. Read 10 pages" ${isNew ? 'autofocus' : ''}></label>
    <fieldset class="field"><legend>Icon</legend><div class="emoji-grid">${emojis.map((e) => `<label><input type="radio" name="emoji" value="${esc(e)}" ${e === h.emoji ? 'checked' : ''}><span>${esc(e)}</span></label>`).join('')}</div></fieldset>
    <div class="field tagpick"><label for="tag-sel">Area</label><select id="tag-sel" name="tagId">
      ${s.tags.map((t) => `<option value="${t.id}" ${t.id === h.tagId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      <option value="new" ${s.tags.length ? '' : 'selected'}>New area…</option></select>
      <input name="newTag" class="newtag" maxlength="24" placeholder="Area name, e.g. Gym" aria-label="New area name"></div>
    <fieldset class="field sched"><legend>How often</legend>
      <div class="seg">${[['daily', 'Every day'], ['days', 'Some days'], ['weekly', 'X a week']].map(([v, l]) => `<label><input type="radio" name="type" value="${v}" ${h.schedule.type === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="days" value="${d}" ${h.schedule.days?.includes(d) ? 'checked' : ''}><span>${WDL[d]}</span></label>`).join('')}</div>
      <label class="perweek"><span>Times per week</span><input type="number" name="perWeek" min="1" max="7" inputmode="numeric" value="${h.schedule.perWeek || 3}"></label></fieldset>
    <div class="two"><label class="field"><span>Times per day</span><input type="number" name="target" min="1" max="100" inputmode="numeric" value="${h.target || 1}"></label>
      <label class="field"><span>Unit (optional)</span><input name="unit" maxlength="16" value="${esc(h.unit || '')}" placeholder="glasses"></label></div>
    <label class="field"><span>Reminder time (optional)</span><input type="time" name="remindAt" value="${esc(h.remindAt || '')}"></label>
    <fieldset class="field"><legend>XP when done</legend><div class="seg">${[5, 10, 20, 30, 50].map((v) => `<label><input type="radio" name="xp" value="${v}" ${(h.xp || 10) === v ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
      <small class="muted">Harder habits deserve more. Miss a scheduled day and you lose the same amount.</small></fieldset>
    <button class="btn primary big">${isNew ? 'Add habit' : 'Save'}</button>
    ${isNew ? '' : dangerBtn('del-habit', 'Delete habit', `type="button" data-a="habit-del" data-id="${h.id}"`)}
    ${isNew ? '' : '<p class="fine">Deleting keeps its history and the XP you earned.</p>'}
  </form>`);
}

// ---------- Progress ----------
function heatmap(h) {
  const today = dkey(), weeks = 17, start = addDays(g.weekStart(today), -7 * (weeks - 1)), born = g.createdKey(h);
  let cells = '';
  for (let d = 0; d < 7; d++) for (let w = 0; w < weeks; w++) {
    const k = addDays(start, w * 7 + d);
    const cls = k > today ? 'fut' : g.doneOn(s, h, k) ? 'on' : k < born || (h.schedule.type === 'days' && !g.isScheduled(h, k)) ? 'off' : '';
    cells += `<i class="${cls}" style="grid-area:${d + 1}/${w + 1}"></i>`;
  }
  return `<div class="heat" style="--c:${esc(tag(h.tagId)?.color || 'var(--accent)')}" role="img" aria-label="Last ${weeks} weeks of ${esc(h.name)}">${cells}</div>`;
}
function progressView() {
  const today = dkey();
  const goals = s.goals.slice().sort((a, b) => !!a.doneAt - !!b.doneAt || (a.targetDate || '9').localeCompare(b.targetDate || '9'));
  const hs = s.habits.filter((h) => !h.archived);
  return `${header('Progress')}
  <section class="sec"><div class="sec-h"><h2>Goals</h2><button class="btn sm" data-a="go" data-h="progress/goal/new">${icon('plus')} Goal</button></div>
    ${goals.length ? `<ul class="cards">${goals.map((x) => {
      const late = !x.doneAt && x.targetDate && x.targetDate < today;
      return `<li><button class="card goal" data-a="go" data-h="progress/goal/${x.id}">
        <span class="goal-top"><span><span class="row-title">${esc(x.title)}</span><span class="row-sub ${late ? 'late' : ''}">${x.doneAt ? `Done ${esc(fmtDay(dkey(new Date(x.doneAt))))}` : x.targetDate ? `${late ? 'Was due' : 'By'} ${esc(fmtDay(x.targetDate, { month: 'short', day: 'numeric', year: 'numeric' }))}` : 'No deadline'}</span></span>
        <span class="pill ${x.doneAt ? 'ok' : ''}">${x.doneAt ? 'Done' : `${x.progress}%`}</span></span>${bar(x.doneAt ? 1 : x.progress / 100, x.doneAt ? 'ok' : '')}</button></li>`;
    }).join('')}</ul>` : empty('No goals yet. What would you like to be true in three months?', `<button class="btn primary" data-a="go" data-h="progress/goal/new">Set a goal</button>`)}
  </section>
  <section class="sec"><div class="sec-h"><h2>Habit history</h2></div>
    ${hs.length ? `<ul class="cards">${hs.map((h) => { const c = g.completion(s, h, 119), st = g.habitStreak(s, h);
      return `<li class="card"><div class="goal-top"><span class="row-title">${esc(h.emoji || '')} ${esc(h.name)}</span><span class="hot">${icon('flame', 'sm')}${st}</span></div>
        ${heatmap(h)}<p class="row-sub">${Math.round(c.pct * 100)}% (${c.done}/${c.due}) · last 17 weeks</p></li>`; }).join('')}</ul>`
      : empty('Your habit history shows up here once you start.')}
  </section>`;
}
function goalSheet(id) {
  const x = s.goals.find((q) => q.id === id) || { title: '', targetDate: '', progress: 0 };
  const isNew = !s.goals.includes(x);
  return sheetWrap(isNew ? 'New goal' : 'Goal', `<form data-f="goal" data-id="${isNew ? '' : x.id}" class="stack">
    <label class="field"><span>Goal</span><input name="title" required maxlength="80" value="${esc(x.title)}" placeholder="e.g. Run a 10k" ${isNew ? 'autofocus' : ''}></label>
    <label class="field"><span>By when (optional)</span><input type="date" name="targetDate" value="${esc(x.targetDate)}"></label>
    <label class="field"><span>Progress <output id="gp-out">${x.progress}%</output></span><input type="range" name="progress" min="0" max="100" step="5" value="${x.progress}" data-out="gp-out"></label>
    <button class="btn primary big">${isNew ? 'Add goal' : 'Save'}</button>
    ${isNew ? '' : x.doneAt ? `<button type="button" class="btn" data-a="goal-done" data-id="${x.id}">Mark not done</button>` : `<button type="button" class="btn ok" data-a="goal-done" data-id="${x.id}">Mark achieved (+${g.XP.goal} XP)</button>`}
    ${isNew ? '' : dangerBtn('del-goal', 'Delete goal', `type="button" data-a="goal-del" data-id="${x.id}"`)}</form>`);
}

// ---------- Rank ----------
function historyChart() {
  const pts = g.levelHistory(s, 30), lo = Math.min(...pts.map((p) => p.level)), hi = Math.max(lo + 1, ...pts.map((p) => p.level));
  const xy = pts.map((p, i) => `${(i / (pts.length - 1)) * 100},${(1 - (p.level - lo) / (hi - lo)) * 100}`).join(' ');
  return `<figure class="chart"><div class="chart-y"><span>${hi}</span><span>${lo}</span></div>
    <svg viewBox="-2 -6 104 112" preserveAspectRatio="none" role="img" aria-label="Level over the last 30 days, from ${pts[0].level} to ${pts.at(-1).level}">
    <polyline points="0,100 ${xy} 100,100" class="area"/><polyline points="${xy}" class="line"/></svg>
    <figcaption><span>${esc(fmtDay(pts[0].date, { month: 'short', day: 'numeric' }))}</span><span>Today</span></figcaption></figure>`;
}
function rankView() {
  const total = totalXp(s), li = levelInfo(total), t = tierOf(li.level), attrs = g.attributes(s);
  const recent = s.xp.slice(-8).reverse();
  const label = (e) => ({ habit: s.habits.find((h) => h.id === e.refId)?.name, task: s.tasks.find((x) => x.id === e.refId)?.title, goal: s.goals.find((x) => x.id === e.refId)?.title, journal: 'Reflection', focus: 'Focus session', breathe: 'Breathing', affirm: 'Affirmations', workout: 'Workout',
    miss: `Missed: ${s.habits.find((h) => h.id === e.refId)?.name || s.tasks.find((x) => x.id === e.refId)?.title || 'deleted item'}` })[e.source] || e.source;
  return `${header('Rank')}
  <section class="card rank-hero"><p class="muted">Level</p><p class="display">${li.level}</p><p class="tier t${t.index} lg">${esc(tierLabel(li.level))}</p>
    ${bar(li.pct, 'xpbar')}<p class="muted">${li.need ? `${li.into} / ${li.need} XP to level ${li.level + 1}` : 'Max level reached'} · ${total.toLocaleString()} XP total</p></section>
  <section class="sec"><h2>Last 30 days</h2>${historyChart()}</section>
  <section class="sec"><h2>Attributes</h2>${attrs.length ? `<ul class="attrs">${attrs.map((a) => `<li><span>${esc(a.tag.name)}</span>${bar((a.score - 50) / 49)}<b>${a.score}</b></li>`).join('')}</ul><p class="fine">Each area's score comes from the XP it earned in the last 30 days.</p>` : empty('Add areas to your habits to see attributes.')}</section>
  <section class="sec"><h2>Ladder</h2><ol class="ladder">${g.TIERS.map((name, i) => { const start = 50 + i * 5;
    return `<li class="${i === t.index ? 'cur' : i < t.index ? 'past' : ''}"><span class="gem t${i}" aria-hidden="true"></span><span><b>${name}</b><small>Levels ${start}–${start + 4}</small></span>${i === t.index ? '<span class="pill">You</span>' : i < t.index ? icon('check') : ''}</li>`; }).reverse().join('')}</ol></section>
  <section class="sec"><h2>Recent XP</h2>${recent.length ? `<ul class="plain">${recent.map((e) => `<li><span>${esc(label(e))}</span><span class="muted">${esc(dayLabel(e.date))}</span><b class="${e.amount < 0 ? 'bad' : 'xp'}">${e.amount < 0 ? '−' : '+'}${Math.abs(e.amount)}</b></li>`).join('')}</ul>` : empty('Tick off a habit to earn your first XP.')}</section>`;
}

// ---------- Grow ----------
function growView() {
  const today = dkey(), li = levelInfo(totalXp(s)), stage = stageOf(li.level), week = addDays(today, -6);
  const recent = s.xp.filter((e) => e.date >= week);
  const earned = recent.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0);
  const lost = -recent.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0);
  const wilt = lost ? lost / (lost + earned) : 0;
  const mood = !lost ? 'Healthy. Nothing missed this week.' : wilt < 0.5 ? 'A little dry. Missed things this week cost it some leaves.' : 'Wilting. Missed things are costing more than you earn. Finish today to bring it back.';
  const next = STAGES[stage + 1];
  return `${header('Grow')}
  <section class="card grow-card">
    ${treeSvg({ growth: (li.level - g.MIN_LEVEL + li.pct) / (g.MAX_LEVEL - g.MIN_LEVEL), wilt, blossoms: li.level >= BLOSSOM_AT, embers: li.level >= EMBER_AT, label: `Your tree: ${STAGES[stage][1]}, level ${li.level}. ${mood}` })}
    <p class="tier lg">${esc(STAGES[stage][1])}</p>
    ${bar(li.pct, 'xpbar')}
    <p class="muted">${li.need ? `${li.into} / ${li.need} XP to level ${li.level + 1}` : 'Fully grown'}${next ? ` · next stage at level ${next[0]}: ${esc(next[1])}` : ''}</p>
  </section>
  <section class="sec"><h2>This week</h2>
    <ul class="plain"><li><span>Earned</span><b class="xp">+${earned}</b></li><li><span>Lost to misses</span><b class="${lost ? 'bad' : 'muted'}">−${lost}</b></li></ul>
    <p class="${wilt >= 0.5 ? 'bad' : 'muted'}">${mood}</p></section>
  <section class="sec"><h2>Stages</h2><ol class="ladder stages">${STAGES.map(([min, name], i) => `<li class="${i === stage ? 'cur' : i < stage ? 'past' : ''}"><span><b>${name}</b><small>Level ${min}${min === BLOSSOM_AT ? ' · blossoms' : min === EMBER_AT ? ' · glowing embers' : ''}</small></span>${i === stage ? '<span class="pill">Now</span>' : i < stage ? icon('check') : ''}</li>`).reverse().join('')}</ol>
    <p class="fine">Every XP grows it. Missed habits and overdue to-dos take XP away and wilt the leaves.</p></section>`;
}

// ---------- Health ----------
function healthView() {
  const seg = `<div class="seg wide" role="tablist">${[['food', 'Food'], ['training', 'Training']].map(([v, l]) => `<button role="tab" aria-selected="${ui.healthMode === v}" class="${ui.healthMode === v ? 'on' : ''}" data-a="hmode" data-m="${v}">${l}</button>`).join('')}</div>`;
  return `${header('Health')}${seg}${ui.healthMode === 'food' ? foodView() : trainingView()}`;
}
function foodView() {
  const k = ui.healthDay, today = dkey(), foods = s.foods.filter((f) => f.date === k);
  const sum = foods.reduce((a, f) => ({ kcal: a.kcal + f.kcal, c: a.c + f.c, f: a.f + f.f, p: a.p + f.p }), { kcal: 0, c: 0, f: 0, p: 0 });
  const tgt = s.profile.kcalTarget, left = tgt - sum.kcal, m = s.profile.macros;
  const macro = (key, name) => `<div class="macro"><span>${name}</span>${bar(sum[key] / (m[key] || 1), sum[key] > m[key] ? 'over' : '')}<small>${Math.round(sum[key])} / ${m[key]} g</small></div>`;
  return `<div class="daynav"><button class="icon-btn" data-a="hday" data-n="-1" aria-label="Previous day">${icon('back')}</button><b>${esc(dayLabel(k))}</b><button class="icon-btn" data-a="hday" data-n="1" aria-label="Next day" ${k >= today ? 'disabled' : ''}>${icon('next')}</button></div>
  <section class="card kcal"><p class="muted">${left >= 0 ? 'Calories left' : 'Over by'}</p><p class="display ${left < 0 ? 'bad' : ''}">${Math.abs(Math.round(left)).toLocaleString()}</p>
    ${bar(sum.kcal / tgt, left < 0 ? 'over' : '')}<p class="muted">${Math.round(sum.kcal).toLocaleString()} eaten of ${tgt.toLocaleString()}</p>
    <div class="macros">${macro('c', 'Carbs')}${macro('f', 'Fat')}${macro('p', 'Protein')}</div></section>
  <section class="sec"><div class="sec-h"><h2>Eaten</h2><button class="btn sm" data-a="go" data-h="health/food">${icon('plus')} Food</button></div>
    ${foods.length ? `<ul class="list">${foods.map((f) => `<li class="row"><span class="row-text"><span class="row-title">${esc(f.name)}</span><span class="row-sub">${Math.round(f.kcal)} kcal · C ${f.c} · F ${f.f} · P ${f.p} g · ${esc(fmtTime(f.at))}</span></span>
      <button class="icon-btn quiet" data-a="food-del" data-id="${f.id}" aria-label="Delete ${esc(f.name)}">${icon('trash')}</button></li>`).join('')}</ul>` : empty('Nothing logged for this day.')}</section>`;
}
function recentFoods() {
  const seen = new Map();
  for (const f of s.foods.slice().reverse()) if (!seen.has(f.name.toLowerCase())) seen.set(f.name.toLowerCase(), f);
  return [...seen.values()].slice(0, 12);
}
function foodSheet() {
  const recent = recentFoods();
  return sheetWrap('Log food', `${recent.length ? `<p class="muted">Tap to log again</p><div class="chips">${recent.map((f) => `<button class="chip-btn" data-a="food-again" data-id="${f.id}">${esc(f.name)} <small>${Math.round(f.kcal)}</small></button>`).join('')}</div>` : ''}
  <form data-f="food" class="stack"><label class="field"><span>What</span><input name="name" required maxlength="60" placeholder="e.g. Chicken rice bowl" autocomplete="off"></label>
    <label class="field"><span>Calories</span><input name="kcal" type="number" inputmode="decimal" min="0" max="10000" required></label>
    <div class="three"><label class="field"><span>Carbs g</span><input name="c" type="number" inputmode="decimal" min="0" value="0"></label><label class="field"><span>Fat g</span><input name="f" type="number" inputmode="decimal" min="0" value="0"></label><label class="field"><span>Protein g</span><input name="p" type="number" inputmode="decimal" min="0" value="0"></label></div>
    <button class="btn primary big">Log it</button></form>`);
}
function trainingView() {
  const lv = g.muscleLevels(s, MUSCLES), w = s.active.workout;
  const done = s.workouts.filter((x) => x.endedAt).slice(-5).reverse();
  return `${w ? `<button class="banner live" data-a="go" data-h="health/workout"><span><b>Workout in progress</b><br><span class="muted" data-since="${esc(w.startedAt)}"></span></span>${icon('next')}</button>`
    : `<button class="btn primary big full" data-a="wk-start">Start a workout</button>`}
  <section class="sec"><h2>Routines</h2>${s.routines.length ? `<ul class="list">${s.routines.map((r) => `<li class="row"><span class="row-text"><span class="row-title">${esc(r.name)}</span><span class="row-sub">${esc(r.exercises.join(' · '))}</span></span>
    <button class="btn sm" data-a="wk-start" data-id="${r.id}" ${w ? 'disabled' : ''}>Start</button><button class="icon-btn quiet" data-a="routine-del" data-id="${r.id}" aria-label="Delete routine ${esc(r.name)}">${icon('trash')}</button></li>`).join('')}</ul>` : empty('Finish a workout and save it as a routine to reuse it.')}</section>
  <section class="sec"><h2>Muscle levels</h2><p class="fine">Working sets per muscle in the last 30 days.</p>
    <ul class="attrs">${lv.map((m) => `<li><span>${m.group}</span>${bar(m.idx / 6)}<b class="small">${m.label}</b></li>`).join('')}</ul></section>
  <section class="sec"><h2>Recent workouts</h2>${done.length ? `<ul class="plain">${done.map((x) => `<li><span>${esc(x.name || 'Workout')}</span><span class="muted">${esc(dayLabel(dkey(new Date(x.startedAt))))}</span><b>${x.items.reduce((a, i) => a + i.sets.filter((z) => z.r > 0).length, 0)} sets</b></li>`).join('')}</ul>` : empty('No workouts yet.')}</section>`;
}
function workoutSheet() {
  const w = s.active.workout;
  if (!w) return sheetWrap('Workout', empty('No workout running.', `<button class="btn primary" data-a="wk-start">Start one</button>`));
  if (ui.picking) return sheetWrap('Add exercise', `<input class="search" type="search" placeholder="Search exercises" data-filter="#ex-list" aria-label="Search exercises">
    <ul class="list" id="ex-list">${EXERCISES.map((e) => `<li class="row" data-name="${esc(e.name.toLowerCase())} ${e.muscle.toLowerCase()}"><button class="row-main" data-a="wk-add" data-name="${esc(e.name)}" data-m="${e.muscle}"><span class="row-text"><span class="row-title">${esc(e.name)}</span><span class="row-sub">${e.muscle}</span></span></button></li>`).join('')}</ul>
    <form data-f="wk-custom" class="stack"><p class="muted">Not listed?</p><div class="two"><input name="name" required maxlength="40" placeholder="Exercise name" aria-label="Exercise name"><select name="muscle" aria-label="Muscle">${MUSCLES.map((m) => `<option>${m}</option>`).join('')}</select></div><button class="btn">Add custom</button></form>`, 'wk-unpick');
  return sheetWrap(esc(w.name || 'Workout'), `<p class="muted" data-since="${esc(w.startedAt)}"></p>
    ${w.items.map((it, i) => `<section class="card ex"><div class="sec-h"><h3>${esc(it.name)} <small class="muted">${it.muscle}</small></h3><button class="icon-btn quiet" data-a="wk-rm" data-i="${i}" aria-label="Remove ${esc(it.name)}">${icon('x')}</button></div>
      <div class="sets"><span class="muted">Set</span><span class="muted">kg / lb</span><span class="muted">Reps</span><span></span>
      ${it.sets.map((z, j) => `<span class="setno">${j + 1}</span><input type="number" inputmode="decimal" min="0" value="${z.w ?? ''}" data-set="${i}.${j}.w" aria-label="Set ${j + 1} weight"><input type="number" inputmode="numeric" min="0" value="${z.r ?? ''}" data-set="${i}.${j}.r" aria-label="Set ${j + 1} reps"><button class="icon-btn quiet" data-a="set-rm" data-i="${i}" data-j="${j}" aria-label="Remove set ${j + 1}">${icon('x')}</button>`).join('')}</div>
      <button class="btn sm" data-a="set-add" data-i="${i}">${icon('plus')} Set</button></section>`).join('')}
    <button class="btn full" data-a="wk-pick">${icon('plus')} Add exercise</button>
    <form data-f="wk-finish" class="stack"><label class="check-row plain"><input type="checkbox" name="routine"><span>Save as a routine</span></label>
      <input name="name" maxlength="40" placeholder="Name (e.g. Push day)" value="${esc(w.name || '')}" aria-label="Workout name">
      <button class="btn primary big" ${w.items.length ? '' : 'disabled'}>Finish (+${g.XP.workout} XP)</button></form>
    ${dangerBtn('wk-discard', 'Discard workout', 'data-a="wk-discard"')}`);
}

// ---------- Mind ----------
function mindView() {
  const today = dkey(), [q, who] = daily(QUOTES, today);
  const wrote = s.journal.some((j) => j.date === today && j.text.trim());
  const tool = (h, title, sub, done) => `<button class="card tool" data-a="go" data-h="mind/${h}"><span class="row-title">${title}</span><span class="row-sub">${sub}</span>${done ? `<span class="pill ok">${icon('check', 'sm')}</span>` : ''}</button>`;
  const did = (src) => s.xp.some((e) => e.source === src && e.date === today);
  return `${header('Mind')}
  <figure class="card quote"><blockquote>${esc(q)}</blockquote><figcaption>${esc(who)}</figcaption></figure>
  <div class="tools">${tool('journal', 'Reflect', 'Daily journal', wrote)}${tool('focus', 'Focus', s.active.focus ? 'Session running' : 'Timed deep work', false)}
    ${tool('breathe', 'Breathe', 'A calm minute', did('breathe'))}${tool('affirm', 'Affirm', 'Say it like you mean it', did('affirm'))}
    ${tool('coach', 'Coach', s.profile.apiKey ? 'Talk it through' : 'Needs a key', false)}</div>
  <section class="sec"><div class="sec-h"><h2>Quitting</h2><button class="btn sm" data-a="go" data-h="mind/quit">${icon('plus')} Add</button></div>
    ${s.quits.length ? `<ul class="cards">${s.quits.map((x) => `<li class="card quit"><div class="goal-top"><span class="row-title">${esc(x.name)}</span><span class="muted small">Best: ${esc(g.duration(g.bestRun(x)))}</span></div>
      <p class="display-sm" data-since="${esc(g.lastSlip(x))}"></p><p class="row-sub">clean since ${esc(fmtDay(dkey(new Date(g.lastSlip(x)))))}${x.relapses.length ? ` · ${x.relapses.length} slip${x.relapses.length > 1 ? 's' : ''} total` : ''}</p>
      <div class="row-btns">${dangerBtn(`slip-${x.id}`, 'I slipped', `data-a="slip" data-id="${x.id}"`)}${dangerBtn(`qdel-${x.id}`, 'Remove', `data-a="quit-del" data-id="${x.id}"`)}</div></li>`).join('')}</ul>`
      : empty('Breaking a habit? Start a timer. Slips reset it, and your best run is kept.')}</section>`;
}
function quitSheet() {
  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return sheetWrap('Quit something', `<form data-f="quit" class="stack"><label class="field"><span>What are you quitting?</span><input name="name" required maxlength="40" placeholder="e.g. Vaping" autofocus></label>
    <label class="field"><span>Clean since</span><input type="datetime-local" name="start" value="${now}" max="${now}"></label><button class="btn primary big">Start the timer</button></form>`);
}
function journalSheet() {
  const today = dkey(), entry = s.journal.find((j) => j.date === today), past = s.journal.filter((j) => j.date !== today && j.text.trim()).sort((a, b) => b.date.localeCompare(a.date));
  return sheetWrap('Reflect', `<p class="prompt">${esc(daily(PROMPTS, today))}</p>
    <label class="sr" for="jr">Today's reflection</label><textarea id="jr" data-journal rows="8" placeholder="Write as much or as little as you like.">${esc(entry?.text || '')}</textarea>
    <p class="fine" id="jr-note">${s.xp.some((e) => e.source === 'journal' && e.date === today) ? 'Saved. XP earned for today.' : `Saves as you type. +${g.XP.journal} XP once you write a few lines.`}</p>
    ${past.length ? `<h3>Past entries</h3><div class="entries">${past.map((j) => `<details><summary>${esc(fmtDay(j.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }))}<span class="muted"> · ${esc(j.text.trim().slice(0, 50))}${j.text.length > 50 ? '…' : ''}</span></summary><p class="entry">${esc(j.text)}</p></details>`).join('')}</div>` : ''}`);
}
function focusSheet() {
  const f = s.active.focus;
  if (f) return sheetWrap('Focus', `<div class="timer">${ring(0, 220, 8, '')}<p class="display" id="focus-left">--:--</p></div>
    <p class="center muted">Phone face down. Silence it with an iOS Focus for the full effect.</p>
    <button class="btn danger full" data-a="focus-end">End early</button>`);
  return sheetWrap('Focus', `<form data-f="focus" class="stack"><fieldset class="field"><legend>How long</legend><div class="seg">${[10, 25, 45, 60, 90].map((m) => `<label><input type="radio" name="min" value="${m}" ${m === 25 ? 'checked' : ''}><span>${m}m</span></label>`).join('')}</div></fieldset>
    <p class="muted">1 XP per minute you finish. Leave the app freely; the timer keeps time.</p><button class="btn primary big">Start</button></form>
    ${s.focus.length ? `<p class="fine">${s.focus.filter((x) => x.completed).length} sessions finished · ${s.focus.reduce((a, x) => a + (x.completed ? x.minutes : 0), 0)} minutes total</p>` : ''}`);
}
function breatheSheet() {
  if (ui.run?.kind === 'breathe') return sheetWrap('Breathe', `<div class="breath"><div class="orb" id="orb"></div><p class="lg center" id="phase">Get comfortable</p><p class="muted center" id="rounds"></p></div><button class="btn full" data-a="run-stop">Stop</button>`, 'run-stop');
  return sheetWrap('Breathe', `<div class="stack">${BREATHS.map((b) => `<button class="card tool" data-a="breathe" data-id="${b.id}"><span class="row-title">${b.name}</span><span class="row-sub">${b.note} · ${b.phases.map((p) => p[1]).join('-')}</span></button>`).join('')}
    <p class="fine">About a minute. +${g.XP.session} XP once a day.</p></div>`);
}
function affirmSheet() {
  if (ui.run?.kind === 'affirm') return sheetWrap('Affirm', `<div class="affirm"><p class="display-sm" id="aff-left">1:00</p><p class="aff-card" id="aff-text" aria-live="polite"></p><p class="muted center">Read it slowly. Say it out loud if you can.</p></div><button class="btn full" data-a="run-stop">Stop</button>`, 'run-stop');
  return sheetWrap('Affirm', `<p class="lead">One minute, six lines. Read each one slowly and mean it.</p><button class="btn primary big full" data-a="affirm">Start</button><p class="fine">+${g.XP.session} XP once a day.</p>`);
}
function coachSheet() {
  if (!s.profile.apiKey) return sheetWrap('Coach', `<p class="lead">The coach is an AI you can talk to about your habits, slips and plans.</p>
    <p>It uses your own Anthropic API key, kept only on this phone. Get one at <b>console.anthropic.com</b>, then paste it in Settings.</p>
    <button class="btn primary big full" data-a="go" data-h="mind/settings">Open Settings</button>`);
  const msgs = s.coach.slice(-60);
  return sheetWrap('Coach', `<div class="chat" id="chat">${msgs.length ? '' : `<p class="bubble ai">I'm here. What's on your mind today: a habit that's slipping, an urge, or a plan you want to sharpen?</p>`}
    ${msgs.map((m) => m.crisis ? crisisCard() : `<p class="bubble ${m.role === 'user' ? 'me' : 'ai'}">${esc(m.text)}</p>`).join('')}
    ${ui.coachBusy ? '<p class="bubble ai typing" aria-label="Coach is typing"><i></i><i></i><i></i></p>' : ''}
    ${ui.coachError ? `<p class="err" role="alert">${esc(ui.coachError)}</p>` : ''}</div>
    <form data-f="coach" class="inline-add chat-in"><label class="sr" for="coach-in">Message</label><textarea id="coach-in" name="text" rows="1" maxlength="2000" placeholder="Message" required></textarea><button class="btn primary" aria-label="Send" ${ui.coachBusy ? 'disabled' : ''}>${icon('send')}</button></form>
    ${s.coach.length ? `<button class="link center" data-a="coach-clear">${ui.armed === 'coach-clear' ? 'Tap again to clear the chat' : 'Clear chat'}</button>` : ''}`);
}
const crisisCard = () => `<div class="crisis" role="alert"><b>You don't have to handle this alone.</b><p>If you're thinking about hurting yourself, call or text <a href="tel:988">988</a> (Suicide & Crisis Lifeline, US) now, or your local emergency number. It's free and open 24/7.</p></div>`;

// ---------- Settings ----------
function settingsSheet() {
  const p = s.profile, since = p.lastBackup ? Math.floor((Date.now() - new Date(p.lastBackup)) / 864e5) : null;
  return sheetWrap('Settings', `<form data-f="settings" class="stack">
    <label class="field"><span>Your name</span><input name="name" maxlength="40" value="${esc(p.name)}"></label>
    <h3>Daily food targets</h3><div class="two"><label class="field"><span>Calories</span><input name="kcal" type="number" inputmode="numeric" min="500" max="10000" value="${p.kcalTarget}"></label>
      <label class="field"><span>Protein g</span><input name="p" type="number" inputmode="numeric" min="0" value="${p.macros.p}"></label></div>
    <div class="two"><label class="field"><span>Carbs g</span><input name="c" type="number" inputmode="numeric" min="0" value="${p.macros.c}"></label><label class="field"><span>Fat g</span><input name="f" type="number" inputmode="numeric" min="0" value="${p.macros.f}"></label></div>
    <h3>Coach</h3><label class="field"><span>Anthropic API key (optional)</span><input name="apiKey" type="password" autocomplete="off" spellcheck="false" value="${esc(p.apiKey)}" placeholder="sk-ant-…"></label>
    <p class="fine">Stored only on this phone and sent only to Anthropic when you message the coach. Usage is billed to your Anthropic account.</p>
    <button class="btn primary big">Save settings</button></form>
  <section class="sec"><h3>Reminders</h3>
    <p class="fine">${s.habits.filter((h) => !h.archived && h.remindAt).length} habits have a reminder time. iPhone web apps can't send their own alerts, so Ember puts them in your Calendar instead: tap below, open the file, then “Add All”. Do it again after changing times. Remove old ones by deleting the “Ember” events in Calendar.</p>
    <button class="btn" data-a="reminders" ${s.habits.some((h) => !h.archived && h.remindAt) ? '' : 'disabled'}>Add reminders to Calendar</button></section>
  <section class="sec"><h3>Your data</h3>
    <p class="fine">Everything lives on this phone, inside the Home Screen app. Removing the app from your Home Screen deletes it, so export a backup now and then.${since == null ? ' <b>No backup yet.</b>' : ` Last backup ${since === 0 ? 'today' : `${since} day${since > 1 ? 's' : ''} ago`}.`}</p>
    <div class="row-btns"><button class="btn" data-a="export">Export backup</button><label class="btn file">Import backup<input type="file" accept="application/json,.json" data-import hidden></label></div>
    ${dangerBtn('reset', 'Erase everything', 'data-a="reset"')}</section>
  <p class="fine center">Ember 1.0 · ${s.habits.length} habits · ${totalXp(s).toLocaleString()} XP</p>`);
}

function sheetWrap(title, body, closeAction = 'close') {
  return `<div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="sheet-h"><header class="sheet-top">
    <button class="icon-btn" data-a="${closeAction}" aria-label="${closeAction === 'close' ? 'Close' : 'Back'}">${icon(closeAction === 'close' ? 'x' : 'back')}</button>
    <h2 id="sheet-h">${title}</h2><span class="icon-btn" aria-hidden="true"></span></header><div class="sheet-body">${body}</div></div>`;
}
const SHEETS = { habit: habitSheet, goal: goalSheet, food: foodSheet, workout: workoutSheet, journal: journalSheet, focus: focusSheet, breathe: breatheSheet, affirm: affirmSheet, coach: coachSheet, quit: quitSheet, settings: settingsSheet };
const VIEWS = { today: todayView, grow: growView, progress: progressView, health: healthView, mind: mindView, rank: rankView };

// ---------- render ----------
function render() {
  const r = route();
  if (!s.profile.onboarded) {
    main.innerHTML = welcome(); tabbar.hidden = true; sheet.hidden = true; sheet.innerHTML = ''; ui.lastTab = null; scrollTo(0, 0);
    return;
  }
  tabbar.hidden = false;
  if (r.tab !== ui.lastTab || !ui.lastTab) { scrollTo(0, 0); ui.lastTab = r.tab; }
  const body = $('.sheet-body', sheet), keep = body && sheet.dataset.key === `${r.sheet}/${r.id}/${ui.picking}` ? body.scrollTop : 0;
  main.innerHTML = VIEWS[r.tab]();
  const make = SHEETS[r.sheet];
  sheet.classList.toggle('anim', !!make && (sheet.hidden || sheet.dataset.key?.split('/')[0] !== r.sheet)); // animate on open only
  sheet.hidden = !make;
  sheet.innerHTML = make ? make(r.id) : '';
  sheet.dataset.key = `${r.sheet}/${r.id}/${ui.picking}`;
  document.body.classList.toggle('locked', !!make);
  const nb = $('.sheet-body', sheet); if (nb) nb.scrollTop = keep;
  for (const a of tabbar.querySelectorAll('a')) a.setAttribute('aria-current', a.dataset.tab === r.tab ? 'page' : 'false');
  tick();
  if (r.sheet === 'coach') { const c = $('#chat'); if (c) c.scrollIntoView({ block: 'end' }); }
}

// live text: durations, focus countdown
function tick() {
  for (const el of document.querySelectorAll('[data-since]')) el.textContent = g.duration(Date.now() - new Date(el.dataset.since).getTime());
  const f = s.active.focus;
  if (!f) return;
  const left = new Date(f.endAt).getTime() - Date.now();
  if (left <= 0) return finishFocus(true);
  const el = $('#focus-left');
  if (el) {
    el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
    const c = $('.timer .ring-fg'); if (c) { const len = c.getAttribute('stroke-dasharray'); c.setAttribute('stroke-dashoffset', len * (left / (f.minutes * 60000))); }
  }
}
function finishFocus(completed) {
  const f = s.active.focus; s.active.focus = null;
  const mins = completed ? f.minutes : Math.floor((Date.now() - new Date(f.startedAt).getTime()) / 60000);
  s.focus.push({ id: f.id, startedAt: f.startedAt, minutes: mins, completed });
  gain(() => award(s, 'focus', f.id, mins, dkey(new Date(f.startedAt))));
  if (completed) toast(`Session done. +${mins} XP`, 'xp');
}

// guided sessions (breathing, affirmations) drive their own DOM
function startRun(kind, steps, onDone) {
  stopRun();
  ui.run = { kind, timer: null };
  render();
  let i = 0;
  const step = () => {
    if (!ui.run || ui.run.kind !== kind) return;
    if (i >= steps.length) { stopRun(); onDone(); return; }
    const [fn, secs] = steps[i++]; fn();
    ui.run.timer = setTimeout(step, secs * 1000);
  };
  step();
}
function stopRun() { if (ui.run) clearTimeout(ui.run.timer); ui.run = null; }

// Hand a file to the iOS share sheet, or download it where sharing files isn't supported.
async function sendFile(text, name, type, title) {
  const blob = new Blob([text], { type }), file = new File([blob], name, { type });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    return true;
  } catch (e) { if (e?.name !== 'AbortError') toast(`Couldn't export ${title.toLowerCase()}.`, 'bad'); return false; }
}

// ---------- actions ----------
const A = {
  go: (d) => go(d.h),
  close: () => { ui.picking = false; close(); },
  'cele-close': () => { $('#celebrate').hidden = true; },
  day: (d) => { ui.day = d.k; render(); },
  'hide-install': () => { s.profile.hideInstall = true; commit(); },
  'ob-step': (d) => { ui.onboard.step = +d.n; render(); },
  'ob-area': (d) => { const a = ui.onboard.areas; a.includes(d.id) ? a.splice(a.indexOf(d.id), 1) : a.push(d.id); render(); },
  tap: (d) => { const h = s.habits.find((x) => x.id === d.id); if (h) gain(() => g.tapHabit(s, h, ui.day)); },
  task: (d) => {
    const t = s.tasks.find((x) => x.id === d.id); if (!t) return;
    if (t.doneAt) { t.doneAt = null; const day = t.doneDate; t.doneDate = null; gain(() => -revoke(s, 'task', t.id, day)); }
    else {
      t.doneDate = ui.day; t.doneAt = new Date().toISOString();
      s.xp = s.xp.filter((e) => !(e.source === 'miss' && e.refId === t.id && e.date >= t.doneDate)); // done on a past day: those days weren't missed
      gain(() => award(s, 'task', t.id, g.XP.task, ui.day));
    }
  },
  'task-del': (d) => { const t = s.tasks.find((x) => x.id === d.id); s.tasks = s.tasks.filter((x) => x !== t); gain(() => (t?.doneAt ? -revoke(s, 'task', t.id) : 0)); },
  'habit-del': (d) => { if (!armed('del-habit')) return; const h = s.habits.find((x) => x.id === d.id); if (h) h.archived = true; close(); commit(); toast('Habit deleted. Its XP stays.'); },
  'goal-done': (d) => {
    const x = s.goals.find((q) => q.id === d.id); if (!x) return;
    if (x.doneAt) { x.doneAt = null; gain(() => -revoke(s, 'goal', x.id)); }
    else { x.doneAt = new Date().toISOString(); x.progress = 100; close(); gain(() => award(s, 'goal', x.id, g.XP.goal)); }
  },
  'goal-del': (d) => { if (!armed('del-goal')) return; s.goals = s.goals.filter((x) => x.id !== d.id); revoke(s, 'goal', d.id); close(); commit(); },
  hmode: (d) => { ui.healthMode = d.m; render(); },
  hday: (d) => { const k = addDays(ui.healthDay, +d.n); if (k <= dkey()) { ui.healthDay = k; render(); } },
  'food-del': (d) => { s.foods = s.foods.filter((f) => f.id !== d.id); commit(); },
  'food-again': (d) => { const f = s.foods.find((x) => x.id === d.id); if (f) { s.foods.push({ ...f, id: g.uid(), date: ui.healthDay, at: new Date().toISOString() }); close(); commit(); toast(`Logged ${f.name}`); } },
  'wk-start': (d) => {
    const r = s.routines.find((x) => x.id === d.id);
    const mk = (name) => ({ name, muscle: EXERCISES.find((e) => e.name === name)?.muscle || r?.muscles?.[name] || 'Core', sets: [{ w: null, r: null }] });
    s.active.workout = { id: g.uid(), startedAt: new Date().toISOString(), name: r?.name || '', items: r ? r.exercises.map(mk) : [] };
    ui.picking = !r; commit(); go('health/workout');
  },
  'wk-pick': () => { ui.picking = true; render(); },
  'wk-unpick': () => { ui.picking = false; render(); },
  'wk-add': (d) => { s.active.workout.items.push({ name: d.name, muscle: d.m, sets: [{ w: null, r: null }] }); ui.picking = false; commit(); },
  'wk-rm': (d) => { s.active.workout.items.splice(+d.i, 1); commit(); },
  'set-add': (d) => { const it = s.active.workout.items[+d.i], last = it.sets.at(-1); it.sets.push({ w: last?.w ?? null, r: last?.r ?? null }); commit(); },
  'set-rm': (d) => { s.active.workout.items[+d.i].sets.splice(+d.j, 1); commit(); },
  'wk-discard': () => { if (!armed('wk-discard')) return; s.active.workout = null; ui.picking = false; close(); commit(); },
  'routine-del': (d) => { s.routines = s.routines.filter((r) => r.id !== d.id); commit(); },
  slip: (d) => { if (!armed(`slip-${d.id}`)) return; s.quits.find((q) => q.id === d.id)?.relapses.push(new Date().toISOString()); commit(); toast('Logged. The timer starts again now. You can do this.'); },
  'quit-del': (d) => { if (!armed(`qdel-${d.id}`)) return; s.quits = s.quits.filter((q) => q.id !== d.id); commit(); },
  'focus-end': () => finishFocus(false),
  breathe: (d) => {
    const b = BREATHS.find((x) => x.id === d.id), rounds = Math.max(3, Math.round(60 / b.phases.reduce((a, p) => a + p[1], 0)));
    const steps = [];
    for (let r = 1; r <= rounds; r++) for (const [label, secs] of b.phases) steps.push([() => {
      const orb = $('#orb'), ph = $('#phase'), rd = $('#rounds');
      if (ph) ph.textContent = label; if (rd) rd.textContent = `Round ${r} of ${rounds}`;
      if (orb) { orb.style.transitionDuration = `${secs}s`; orb.dataset.phase = label.includes('in') ? 'in' : label.includes('out') ? 'out' : orb.dataset.phase || 'out'; }
    }, secs]);
    startRun('breathe', steps, () => { close(); gain(() => award(s, 'breathe', 'breathe', g.XP.session)); });
  },
  affirm: () => {
    const start = Math.floor(Math.random() * AFFIRMATIONS.length), steps = [];
    for (let i = 0; i < 6; i++) steps.push([() => { const t = $('#aff-text'); if (t) t.textContent = AFFIRMATIONS[(start + i) % AFFIRMATIONS.length]; const l = $('#aff-left'); if (l) l.textContent = `0:${String(60 - i * 10).padStart(2, '0')}`.replace('0:60', '1:00'); }, 10]);
    startRun('affirm', steps, () => { close(); gain(() => award(s, 'affirm', 'affirm', g.XP.session)); });
  },
  'run-stop': () => { stopRun(); render(); },
  'coach-clear': () => { if (!armed('coach-clear')) return; s.coach = []; ui.coachError = ''; commit(); },
  export: async () => {
    if (await sendFile(JSON.stringify(s, null, 1), `ember-backup-${dkey()}.json`, 'application/json', 'Ember backup')) {
      s.profile.lastBackup = new Date().toISOString(); commit(); toast('Backup ready. Save it to Files or iCloud.');
    }
  },
  reminders: () => sendFile(g.remindersIcs(s.habits), 'ember-reminders.ics', 'text/calendar', 'Ember reminders'),
  reset: () => { if (!armed('reset')) return; s = fresh(); ui.onboard = { step: 0, areas: [] }; save(s); go('today'); render(); },
};

const F = {
  'ob-name': (fd) => { s.profile.name = fd.get('name').trim(); ui.onboard.step = 1; render(); },
  'ob-finish': (fd) => {
    for (const v of fd.getAll('h')) {
      const [areaId, i] = v.split(':'), a = AREAS.find((x) => x.id === areaId), h = a.habits[+i];
      let t = s.tags.find((x) => x.name === a.name);
      if (!t) s.tags.push((t = { id: g.uid(), name: a.name, color: a.color }));
      s.habits.push({ id: g.uid(), name: h.name, emoji: h.emoji, tagId: t.id, schedule: { days: [], perWeek: 3, ...h.schedule }, target: h.target || 1, unit: h.unit || '', xp: h.xp, archived: false, createdAt: new Date().toISOString() });
    }
    for (const id of ui.onboard.areas) { const a = AREAS.find((x) => x.id === id); if (!s.tags.some((t) => t.name === a.name)) s.tags.push({ id: g.uid(), name: a.name, color: a.color }); }
    s.profile.onboarded = true; navigator.storage?.persist?.(); go('today'); commit();
  },
  'task-add': (fd, form) => { const title = fd.get('title').trim(); if (!title) return; s.tasks.push({ id: g.uid(), title, date: ui.day, doneAt: null, doneDate: null }); commit(); $('#task-in')?.focus(); },
  habit: (fd, form) => {
    const name = fd.get('name').trim(); if (!name) return;
    let tagId = fd.get('tagId');
    if (tagId === 'new') {
      const tn = fd.get('newTag').trim() || 'General';
      const t = s.tags.find((x) => x.name.toLowerCase() === tn.toLowerCase()) || { id: g.uid(), name: tn, color: TAG_COLORS[s.tags.length % TAG_COLORS.length] };
      if (!s.tags.includes(t)) s.tags.push(t);
      tagId = t.id;
    }
    const type = fd.get('type'), days = fd.getAll('days').map(Number);
    const data = { name, emoji: fd.get('emoji') || '✅', tagId, schedule: { type: type === 'days' && !days.length ? 'daily' : type, days, perWeek: Math.min(7, Math.max(1, num(fd.get('perWeek'), 3))) }, target: Math.min(100, Math.max(1, Math.round(num(fd.get('target'), 1)))), unit: fd.get('unit').trim(), xp: num(fd.get('xp'), 10), remindAt: fd.get('remindAt') || '' };
    const h = s.habits.find((x) => x.id === form.dataset.id);
    if (h) Object.assign(h, data); else s.habits.push({ id: g.uid(), ...data, archived: false, createdAt: new Date().toISOString() });
    close(); commit(); toast(h ? 'Saved' : 'Habit added');
  },
  goal: (fd, form) => {
    const data = { title: fd.get('title').trim(), targetDate: fd.get('targetDate'), progress: num(fd.get('progress')) };
    if (!data.title) return;
    const x = s.goals.find((q) => q.id === form.dataset.id);
    if (x) Object.assign(x, data); else s.goals.push({ id: g.uid(), ...data, doneAt: null, createdAt: new Date().toISOString() });
    close(); commit();
  },
  food: (fd) => {
    const name = fd.get('name').trim(); if (!name) return;
    s.foods.push({ id: g.uid(), date: ui.healthDay, at: new Date().toISOString(), name, kcal: num(fd.get('kcal')), c: num(fd.get('c')), f: num(fd.get('f')), p: num(fd.get('p')) });
    close(); commit(); toast(`Logged ${name}`);
  },
  'wk-custom': (fd) => A['wk-add']({ name: fd.get('name').trim() || 'Exercise', m: fd.get('muscle') }),
  'wk-finish': (fd) => {
    const w = s.active.workout; w.name = fd.get('name').trim();
    const items = w.items.map((it) => ({ ...it, sets: it.sets.filter((z) => z.r > 0) })).filter((it) => it.sets.length);
    if (!items.length) { toast('Log at least one set with reps first.', 'bad'); return; }
    w.items = items; w.endedAt = new Date().toISOString();
    if (fd.get('routine')) s.routines.push({ id: g.uid(), name: w.name || 'My routine', exercises: w.items.map((i) => i.name), muscles: Object.fromEntries(w.items.map((i) => [i.name, i.muscle])) });
    s.workouts.push(w); s.active.workout = null; ui.picking = false; ui.healthMode = 'training';
    close(); gain(() => award(s, 'workout', w.id, g.XP.workout, dkey(new Date(w.startedAt))));
  },
  quit: (fd) => { const name = fd.get('name').trim(); if (!name) return; const st = fd.get('start'); s.quits.push({ id: g.uid(), name, startAt: (st ? new Date(st) : new Date()).toISOString(), relapses: [] }); close(); commit(); },
  focus: (fd) => { const m = num(fd.get('min'), 25), now = Date.now(); s.active.focus = { id: g.uid(), minutes: m, startedAt: new Date(now).toISOString(), endAt: new Date(now + m * 60000).toISOString() }; commit(); },
  coach: async (fd, form) => {
    const text = fd.get('text').trim(); if (!text || ui.coachBusy) return;
    s.coach.push({ role: 'user', text, at: new Date().toISOString() });
    ui.coachError = '';
    if (CRISIS.test(text)) s.coach.push({ role: 'assistant', crisis: true, text: '', at: new Date().toISOString() });
    ui.coachBusy = true; commit();
    const li = levelInfo(totalXp(s)), today = dkey(), st = dayStats(today);
    const context = [`Name: ${s.profile.name || 'unknown'}`, `Level ${li.level} (${tierLabel(li.level)}), overall streak ${g.overallStreak(s)} days`,
      `Today: ${st.done}/${st.due} habits done`, `Habits: ${s.habits.filter((h) => !h.archived).map((h) => `${h.name} (streak ${g.habitStreak(s, h)})`).join('; ') || 'none'}`,
      `Goals: ${s.goals.filter((x) => !x.doneAt).map((x) => `${x.title} ${x.progress}%`).join('; ') || 'none'}`,
      `Quitting: ${s.quits.map((q) => `${q.name}, clean ${g.duration(Date.now() - new Date(g.lastSlip(q)))}`).join('; ') || 'nothing'}`].join('\n');
    try {
      const reply = await askCoach({ apiKey: s.profile.apiKey, history: s.coach.filter((m) => !m.crisis), context });
      s.coach.push({ role: 'assistant', text: reply, at: new Date().toISOString() });
    } catch (e) {
      ui.coachError = e.message;
      s.coach.pop(); // keep the history alternating; their text goes back in the box
      if (s.coach.at(-1)?.crisis) s.coach.pop();
      setTimeout(() => { const i = $('#coach-in'); if (i) i.value = text; });
    }
    ui.coachBusy = false; commit();
  },
  settings: (fd) => {
    const p = s.profile;
    p.name = fd.get('name').trim(); p.kcalTarget = Math.max(500, num(fd.get('kcal'), 2200)); p.apiKey = fd.get('apiKey').trim();
    p.macros = { c: num(fd.get('c'), 250), f: num(fd.get('f'), 70), p: num(fd.get('p'), 150) };
    commit(); toast('Settings saved');
  },
};

// ---------- events ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  e.preventDefault();
  A[el.dataset.a]?.(el.dataset, el);
});
document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-f]'); if (!form) return;
  e.preventDefault();
  F[form.dataset.f]?.(new FormData(form), form);
});
let jTimer;
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.out) $(`#${t.dataset.out}`).textContent = `${t.value}%`;
  if (t.dataset.filter) for (const li of $(t.dataset.filter).children) li.hidden = !li.dataset.name.includes(t.value.trim().toLowerCase());
  if (t.matches('#coach-in')) { t.style.height = 'auto'; t.style.height = `${Math.min(140, t.scrollHeight)}px`; }
  if (t.dataset.set != null) {
    const [i, j, k] = t.dataset.set.split('.');
    s.active.workout.items[+i].sets[+j][k] = t.value === '' ? null : num(t.value);
    try { save(s); } catch { /* shown on next commit */ }
  }
  if ('journal' in t.dataset) {
    const today = dkey();
    let j = s.journal.find((x) => x.date === today);
    if (!j) s.journal.push((j = { id: g.uid(), date: today, text: '', createdAt: new Date().toISOString() }));
    j.text = t.value; j.updatedAt = new Date().toISOString();
    clearTimeout(jTimer);
    jTimer = setTimeout(() => {
      try { save(s); } catch { toast("Couldn't save: storage is full.", 'bad'); }
      if (j.text.trim().length >= 40 && award(s, 'journal', 'journal', g.XP.journal, today)) {
        const before = levelInfo(totalXp(s) - g.XP.journal).level, after = levelInfo(totalXp(s)).level;
        save(s); $('#jr-note').textContent = 'Saved. XP earned for today.';
        after > before ? celebrate(after) : toast(`Nice. +${g.XP.journal} XP`, 'xp');
      }
    }, 600);
  }
});
document.addEventListener('change', async (e) => {
  if (!e.target.matches('[data-import]')) return;
  const file = e.target.files[0]; if (!file) return;
  try { s = parseBackup(await file.text()); save(s); close(); render(); toast('Backup restored'); }
  catch (err) { toast(err.message, 'bad'); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheet.hidden) { stopRun(); ui.picking = false; close(); }
  if (e.key === 'Enter' && !e.shiftKey && e.target.matches('#coach-in')) { e.preventDefault(); e.target.form.requestSubmit(); }
});
addEventListener('hashchange', () => { if (ui.run) stopRun(); render(); });
// new day while the app was open or in the background
let lastToday = dkey();
function settle() {
  const before = levelInfo(totalXp(s)).level, lost = g.settleMisses(s);
  try { save(s); } catch { /* commit() reports a full phone on the next change */ }
  if (!lost) return;
  const after = levelInfo(totalXp(s)).level;
  toast(`Missed habits and to-dos cost ${lost} XP${after < before ? `. Down to level ${after}` : ''}.`, 'bad');
}
function rollover() {
  const t = dkey();
  if (t !== lastToday) { settle(); if (ui.day === lastToday) ui.day = t; if (ui.healthDay === lastToday) ui.healthDay = t; lastToday = t; render(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rollover(); tick(); } });
setInterval(() => { rollover(); tick(); }, 1000);

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js');
render();
settle();
