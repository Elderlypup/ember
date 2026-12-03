import { test, expect, seeded, open, stored, xpOf, axe } from './fixtures.js';
import * as g from '../js/game.js';

const today = g.dkey();

test('F01-H1 first run: name, areas, starter habits, lands on Today', async ({ page }) => {
  await open(page);
  await page.getByLabel('What should I call you?').fill('Zoë 🔥');
  await page.getByRole('button', { name: 'Next' }).click();
  const next = page.getByRole('button', { name: 'Next' });
  await expect(next).toBeDisabled(); // F01-E1 no area picked
  await page.getByRole('button', { name: 'Fitness' }).click();
  await page.getByRole('button', { name: 'Learning' }).click();
  await next.click();
  await page.getByRole('checkbox', { name: /Walk 8,000 steps/ }).uncheck();
  await page.getByRole('button', { name: "Let's go" }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Zoë 🔥' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mark done: Read 20 pages/ })).toBeVisible();
  await expect(page.getByText('Walk 8,000 steps')).toHaveCount(0);
  await expect(page.getByText('Put Ember on your Home Screen')).toBeVisible();
  const s = await stored(page);
  expect(s.habits.map((h) => h.name).sort()).toEqual(['Read 20 pages', 'Work out']);
  expect(s.tags.map((t) => t.name).sort()).toEqual(['Fitness', 'Learning']);
});

test('F02-H1 create a habit with a new area, edit it, delete it', async ({ page }) => {
  await open(page, seeded());
  await page.getByRole('button', { name: 'Habit' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Stretch for ten minutes before bed every single night ok');
  await page.getByLabel('Area', { exact: true }).selectOption('new');
  await page.getByLabel('New area name').fill('Mobility');
  await page.getByRole('radio', { name: 'Some days' }).check(); // E: "some days" with none picked falls back to daily
  for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) await page.getByRole('checkbox', { name: d }).uncheck();
  await page.getByRole('radio', { name: '20', exact: true }).check();
  await page.getByRole('button', { name: 'Add habit' }).click();
  await expect(page.getByRole('button', { name: /Mark done: Stretch for ten minutes/ })).toBeVisible();
  let s = await stored(page);
  const h = s.habits.find((x) => x.name.startsWith('Stretch'));
  expect(h.schedule.type).toBe('daily');
  expect(h.xp).toBe(20);
  expect(s.tags.find((t) => t.id === h.tagId).name).toBe('Mobility');

  await page.getByText(/^Stretch for ten minutes/).click();
  await page.getByLabel('Name', { exact: true }).fill('Stretch');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Mark done: Stretch' })).toBeVisible();

  await page.getByText('Stretch', { exact: true }).click();
  await page.getByRole('button', { name: 'Delete habit' }).click();
  await page.getByRole('button', { name: 'Tap again to confirm' }).click();
  await expect(page.getByRole('button', { name: 'Mark done: Stretch' })).toHaveCount(0);
  s = await stored(page);
  expect(s.habits.find((x) => x.name === 'Stretch').archived).toBe(true);
});

test('F03-H1 tick, count up, undo, level up, survives reload', async ({ page }) => {
  await open(page, seeded());
  await page.getByRole('button', { name: 'Mark done: Run' }).click();
  await expect(page.getByRole('status')).toHaveText('Nice. +30 XP');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Mark done: Drink water' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('51'); // 40 XP crosses level 50 -> 51
  await page.getByRole('button', { name: 'Keep going' }).click();
  expect(xpOf(await stored(page))).toBe(40);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Undo: Run' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Undo: Run' }).click();
  await expect(page.getByRole('status')).toHaveText('Undone. -30 XP');
  expect(xpOf(await stored(page))).toBe(10);
});

test('F03-E1 past days can be filled in, future days cannot', async ({ page }) => {
  await open(page, seeded());
  await page.getByRole('button', { name: g.parseKey(g.addDays(today, -1)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) }).click();
  await expect(page.getByRole('heading', { name: 'Yesterday' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark done: Run' }).click();
  const s = await stored(page);
  expect(s.logs['h-run'][g.addDays(today, -1)]).toBe(1);
  expect(s.xp[0].date).toBe(g.addDays(today, -1));
  await page.getByRole('button', { name: g.parseKey(g.addDays(today, 1)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) }).click();
  await expect(page.getByRole('button', { name: 'Mark done: Run' })).toBeDisabled();
});

test('F03-E2 to-dos: add, finish, carry over, delete', async ({ page }) => {
  const s0 = seeded({ tasks: [{ id: 't-old', title: 'Old thing', date: g.addDays(today, -2), doneAt: null }] });
  await open(page, s0);
  await expect(page.getByText('From ')).toBeVisible(); // overdue carries over to today
  await page.getByLabel('New to-do').fill('Call the dentist');
  await page.getByLabel('New to-do').press('Enter');
  await page.getByRole('button', { name: 'Done: Call the dentist' }).click();
  expect(xpOf(await stored(page))).toBe(5);
  await page.getByRole('button', { name: 'Delete Call the dentist' }).click();
  expect(xpOf(await stored(page))).toBe(0); // deleting a finished to-do takes its XP back
  await page.getByLabel('New to-do').press('Enter'); // empty input does nothing
  expect((await stored(page)).tasks).toHaveLength(1);
});

test('F04-H1 goals: create, update, achieve, delete', async ({ page }) => {
  await open(page, seeded(), '#progress');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Goal', { exact: true }).fill('Run a 10k');
  await page.getByRole('slider').evaluate((el) => { el.value = 40; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.getByRole('button', { name: 'Add goal' }).click();
  await expect(page.getByText('40%')).toBeVisible();
  await page.getByText('Run a 10k').click();
  await page.getByRole('button', { name: /Mark achieved/ }).click();
  await page.getByRole('button', { name: 'Keep going' }).click(); // 50 XP is a level-up
  await expect(page.getByText('Done', { exact: true })).toBeVisible();
  expect(xpOf(await stored(page))).toBe(50);
  await page.getByText('Run a 10k').click();
  await page.getByRole('button', { name: 'Delete goal' }).click();
  await page.getByRole('button', { name: 'Tap again to confirm' }).click();
  await expect(page.getByText('Run a 10k')).toHaveCount(0);
  expect(xpOf(await stored(page))).toBe(0);
});

test('F05-H1 rank shows level, tier, ladder and history', async ({ page }) => {
  const s = seeded(); g.award(s, 'habit', 'h-run', 1000, g.addDays(today, -3), 'tag-fit');
  await open(page, s, '#rank');
  const lvl = g.levelInfo(1000).level;
  await expect(page.locator('.rank-hero')).toContainText(String(lvl));
  await expect(page.locator('.rank-hero')).toContainText(g.tierLabel(lvl));
  await expect(page.getByRole('img', { name: /Level over the last 30 days, from 50 to/ })).toBeVisible();
  await expect(page.locator('.ladder li.cur')).toContainText(g.tierOf(lvl).name);
  await expect(page.getByText('Fitness').first()).toBeVisible();
});

test('F06-H1 food: log, calories left, log again, delete', async ({ page }) => {
  await open(page, seeded(), '#health');
  await page.getByRole('button', { name: 'Food', exact: true }).last().click();
  await page.getByLabel('What').fill('Burrito');
  await page.getByLabel('Calories').fill('800');
  await page.getByLabel('Protein g').fill('40');
  await page.getByRole('button', { name: 'Log it' }).click();
  await expect(page.locator('.kcal')).toContainText('1,400');
  await page.getByRole('button', { name: 'Food', exact: true }).last().click();
  await page.locator('#sheet').getByRole('button', { name: /Burrito/ }).click();
  await expect(page.locator('.kcal')).toContainText('600');
  await page.getByRole('button', { name: 'Delete Burrito' }).first().click();
  await expect(page.locator('.kcal')).toContainText('1,400');
});

test('F07-H1 workout: needs reps, finishes, saves routine, routine restarts', async ({ page }) => {
  await open(page, seeded(), '#health');
  await page.getByRole('tab', { name: 'Training' }).click();
  await page.getByRole('button', { name: 'Start a workout' }).click();
  await page.getByLabel('Search exercises').fill('squat');
  await expect(page.getByRole('button', { name: /Bench press/ })).toBeHidden();
  await page.getByRole('button', { name: /Back squat/ }).click();
  await page.getByRole('button', { name: /Finish/ }).click();
  await expect(page.getByRole('status')).toHaveText('Log at least one set with reps first.');
  await page.getByLabel('Set 1 weight').fill('100');
  await page.getByLabel('Set 1 reps').fill('5');
  await page.locator('#sheet').getByRole('button', { name: 'Set', exact: true }).click();
  await expect(page.getByLabel('Set 2 weight')).toHaveValue('100'); // new set copies the last one
  await page.getByText('Save as a routine').click();
  await page.getByLabel('Workout name').fill('Leg day');
  await page.reload(); // mid-workout refresh keeps it
  await page.getByLabel('Workout name').fill('Leg day');
  await page.getByText('Save as a routine').click();
  await page.getByRole('button', { name: /Finish/ }).click();
  const s = await stored(page);
  expect(s.workouts[0].items[0].sets).toHaveLength(2);
  expect(s.routines[0]).toMatchObject({ name: 'Leg day', exercises: ['Back squat'] });
  expect(xpOf(s)).toBe(g.XP.workout);
  await expect(page.locator('.attrs')).toContainText('Starter');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Leg day' })).toBeVisible();
});

test('F09-H1 reflection autosaves, earns XP once, past entries read in full', async ({ page }) => {
  const long = 'Yesterday was a long one.\n\n' + 'I kept going even though I was tired. '.repeat(20);
  await open(page, seeded({ journal: [{ id: 'j1', date: g.addDays(today, -1), text: long, createdAt: '' }] }), '#mind/journal');
  await page.getByLabel("Today's reflection").fill('Short.');
  await page.waitForTimeout(800);
  expect(xpOf(await stored(page))).toBe(0);
  await page.getByLabel("Today's reflection").fill('Today I finally went for the run I kept putting off. Felt good.');
  await expect(page.getByRole('status')).toHaveText(`Nice. +${g.XP.journal} XP`);
  await page.getByLabel("Today's reflection").fill('Edited again, still long enough to count for the XP rule.');
  await page.waitForTimeout(800);
  expect(xpOf(await stored(page))).toBe(g.XP.journal);
  await page.locator('summary').first().click();
  await expect(page.locator('.entry')).toContainText('I kept going even though I was tired. I kept going');
  await page.reload();
  await expect(page.getByLabel("Today's reflection")).toHaveValue(/Edited again/);
});

test('F10-H1 focus timer survives reload and pays out when finished', async ({ page }) => {
  await open(page, seeded(), '#mind/focus');
  await page.getByRole('radio', { name: '10m' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('#focus-left')).toHaveText(/^(10:00|9:5\d)$/);
  await page.clock.install();
  await page.reload();
  await expect(page.getByRole('button', { name: 'End early' })).toBeVisible();
  await page.clock.fastForward('10:01');
  await expect(page.getByRole('status')).toHaveText('Session done. +10 XP');
  const s = await stored(page);
  expect(s.focus[0]).toMatchObject({ minutes: 10, completed: true });
  expect(s.active.focus).toBeNull();
});

test('F11-H1 quit timer: start, slip resets, best run kept', async ({ page }) => {
  await open(page, seeded(), '#mind');
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByLabel('What are you quitting?').fill('Vaping');
  const start = new Date(Date.now() - 3 * 864e5 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  await page.getByLabel('Clean since').fill(start);
  await page.getByRole('button', { name: 'Start the timer' }).click();
  await expect(page.locator('.quit .display-sm')).toHaveText(/^3d/);
  await page.getByRole('button', { name: 'I slipped' }).click();
  await page.getByRole('button', { name: 'Tap again to confirm' }).click();
  await expect(page.locator('.quit .display-sm')).toHaveText('0m');
  await expect(page.locator('.quit')).toContainText('Best: 3d');
});

test('F12-H1 coach: needs a key, replies, crisis card, errors keep the message', async ({ page }) => {
  let body;
  await page.route('https://api.anthropic.com/v1/messages', async (route) => {
    body = route.request().postDataJSON();
    const headers = route.request().headers();
    if (headers['x-api-key'] === 'bad') return route.fulfill({ status: 401, json: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, headers: { 'access-control-allow-origin': '*' } });
    return route.fulfill({ json: { content: [{ type: 'text', text: 'Start with two minutes. Go.' }], stop_reason: 'end_turn' }, headers: { 'access-control-allow-origin': '*' } });
  });
  await open(page, seeded(), '#mind/coach');
  await page.getByRole('button', { name: 'Open Settings' }).click();
  await page.getByLabel(/Anthropic API key/).fill('sk-test');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await page.goto('/#mind/coach');
  await page.getByLabel('Message').fill('I keep skipping my run');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Start with two minutes. Go.')).toBeVisible();
  expect(body.model).toBe('claude-opus-5-5');
  expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'I keep skipping my run' });
  expect(body.system).toContain('Run (streak 0)');

  await page.getByLabel('Message').fill('some days I want to die');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '988' })).toBeVisible();
  expect(body.messages.filter((m) => m.role === 'user')).toHaveLength(2);

  await page.goto('/#mind/settings');
  await page.getByLabel(/Anthropic API key/).fill('bad');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await page.goto('/#mind/coach');
  await page.getByLabel('Message').fill('hello?');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('That API key was rejected. Check it in Settings.')).toBeVisible();
  await expect(page.getByLabel('Message')).toHaveValue('hello?');
});

test('F14-H1 backup export, import, bad file, erase everything', async ({ page }, info) => {
  const s = seeded(); g.award(s, 'habit', 'h-run', 30, today, 'tag-fit');
  await open(page, s, '#today/settings');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = info.outputPath('backup.json');
  await (await dl).saveAs(file);
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.getByRole('button', { name: 'Tap again to confirm' }).click();
  await expect(page.getByLabel('What should I call you?')).toBeVisible();

  await page.evaluate((json) => localStorage.setItem('ember.v1', json), JSON.stringify(seeded()));
  await page.goto('/#today/settings');
  await page.reload();
  await page.locator('[data-import]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"v":9}') });
  await expect(page.getByRole('status')).toHaveText("That file isn't an Ember backup.");
  await page.locator('[data-import]').setInputFiles(file);
  await expect(page.getByRole('status')).toHaveText('Backup restored');
  expect(xpOf(await stored(page))).toBe(30);
});

test('Offline: the app opens with no network after the first visit', async ({ page, context }) => {
  await open(page, seeded());
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mark done: Run' })).toBeVisible();
  await context.setOffline(false);
});

test('@a11y every screen passes axe (serious and critical)', async ({ page }) => {
  const s = seeded(); g.award(s, 'habit', 'h-run', 300, today, 'tag-fit');
  s.goals = [{ id: 'g1', title: 'Run a 10k', targetDate: '', progress: 30, doneAt: null }];
  s.quits = [{ id: 'q1', name: 'Vaping', startAt: new Date().toISOString(), relapses: [] }];
  await open(page, s);
  for (const h of ['#today', '#grow', '#progress', '#health', '#mind', '#rank', '#today/habit/h-run', '#progress/goal/new', '#health/food', '#mind/journal', '#mind/focus', '#mind/breathe', '#mind/coach', '#mind/quit', '#today/settings']) {
    await page.goto(`/${h}`);
    await page.waitForTimeout(300);
    await axe(page);
  }
});

test('F02-H2 reminder time exports as a calendar file', async ({ page }) => {
  await open(page, seeded());
  await page.getByText('Run', { exact: true }).click();
  await page.getByLabel('Reminder time (optional)').fill('07:30');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/#today/settings');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Add reminders to Calendar' }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toBe('ember-reminders.ics');
  const text = (await import('node:fs')).readFileSync(await d.path(), 'utf8');
  expect(text).toContain('T073000');
  expect(text).toContain('SUMMARY:🏃 Run');
});

test('F15-H1 missed days cost XP on open, the tree wilts, filling the day in earns it back', async ({ page }) => {
  const s0 = seeded(); s0.profile.penaltyFrom = g.addDays(today, -2);
  g.award(s0, 'habit', 'h-run', 200, g.addDays(today, -5), 'tag-fit');
  await open(page, s0);
  // two days x (Run 30 + Drink water 10)
  await expect(page.getByText('Missed habits and to-dos cost 80 XP')).toBeVisible();
  expect(xpOf(await stored(page))).toBe(120);
  await page.getByRole('link', { name: 'Grow' }).click();
  await expect(page.getByRole('img', { name: /Your tree: Sprout, level 52\. A little dry/ })).toBeVisible();
  await expect(page.getByText('−80')).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: g.parseKey(g.addDays(today, -1)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) }).click();
  await page.getByRole('button', { name: 'Mark done: Run' }).click();
  expect(xpOf(await stored(page))).toBe(180); // the miss is gone and the habit pays
  await page.reload();
  expect(xpOf(await stored(page))).toBe(180); // not charged again
});
