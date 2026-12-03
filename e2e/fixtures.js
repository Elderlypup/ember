import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as g from '../js/game.js';
import { fresh } from '../js/store.js';

// Fail any test that logs a console error or throws in the page.
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/status of 401/.test(m.text())) errors.push(m.text()); }); // 401 is the coach's bad-key test
    await use(page);
    expect(errors, 'console errors').toEqual([]);
  },
});
export { expect };

// A user who already finished onboarding, with two habits and nothing logged.
export function seeded(over = {}) {
  const s = fresh();
  s.profile.name = 'Sam'; s.profile.onboarded = true; s.profile.hideInstall = true;
  const fit = { id: 'tag-fit', name: 'Fitness', color: '#ff6a3d' };
  s.tags = [fit];
  const born = new Date(Date.now() - 30 * 864e5).toISOString();
  s.habits = [
    { id: 'h-run', name: 'Run', emoji: '🏃', tagId: fit.id, schedule: { type: 'daily', days: [], perWeek: 3 }, target: 1, unit: '', xp: 30, archived: false, createdAt: born },
    { id: 'h-water', name: 'Drink water', emoji: '💧', tagId: fit.id, schedule: { type: 'daily', days: [], perWeek: 3 }, target: 3, unit: 'glasses', xp: 10, archived: false, createdAt: born },
  ];
  return Object.assign(s, over);
}

export async function open(page, state, hash = '#today') {
  if (state) await page.addInitScript((json) => { if (!sessionStorage.seeded) { localStorage.setItem('ember.v1', json); sessionStorage.seeded = 1; } }, JSON.stringify(state));
  await page.goto(`/${hash}`);
}

export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ember.v1')));
export const xpOf = (s) => g.totalXp(s);

export async function axe(page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const bad = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
}
