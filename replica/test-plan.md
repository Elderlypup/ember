# Test plan: Ember

Automated: `npm test` (game math and storage, run in UTC, New York and Auckland time) and `npm run e2e` (Playwright, iPhone 15 size, dark and light). Each e2e test fails on any console error. Accessibility scans fail on serious or critical axe findings.

Flows F08 (community) and F13 (squads/leagues) are out of scope: single user, no network.

| case | what | how | result |
| --- | --- | --- | --- |
| F01-H1 | onboarding: name with emoji and accent, areas, untick a starter habit, land on Today | e2e | pass |
| F01-E1 | Next disabled with no area picked | e2e | pass |
| F02-H1 | new habit with a new area, custom XP; edit; delete keeps XP | e2e | pass |
| F02-E1 | "Some days" with no days picked falls back to every day | e2e | pass |
| F02-E2 | 56-character habit name wraps, no overflow | e2e + screenshot | pass |
| F03-H1 | tick, counted habit (3 taps), level-up dialog, reload keeps state, undo removes XP | e2e | pass |
| F03-E1 | fill in yesterday; tomorrow's checks are disabled | e2e | pass |
| F03-E2 | to-dos: add, finish (+5), overdue carries over, delete refunds XP, empty input ignored | e2e | pass |
| F03-E3 | streaks skip unscheduled days, an unfinished today doesn't break them, weekly habits count weeks | unit | pass |
| F03-E4 | dates across month ends and DST, in three time zones | unit | pass |
| F04-H1 | goal create, progress, achieve (+50, level-up), delete refunds XP | e2e | pass |
| F05-H1 | rank: level, tier, 30-day chart, current rung on ladder, attributes | e2e | pass |
| F06-H1 | food: log, calories left, log again from recents, delete | e2e | pass |
| F07-H1 | workout: search, finish blocked with no reps, new set copies last, refresh mid-workout, save routine, start routine | e2e | pass |
| F09-H1 | reflection: autosave, XP only after a few lines and only once a day, past entry readable in full, survives reload | e2e | pass |
| F10-H1 | focus timer survives reload and pays out at the end (fake clock) | e2e | pass |
| F11-H1 | quit timer: backdated start, slip resets with two-tap confirm, best run kept | e2e | pass |
| F12-H1 | coach: no key → settings; reply; request uses the right model and includes stats; crisis text shows 988 first; bad key shows an error and keeps the message | e2e (API mocked) | pass |
| F14-H1 | backup export, erase everything, bad file rejected, import restores | e2e | pass |
| OFF-1 | opens with no network after the first visit (service worker) | e2e | pass |
| A11Y | 14 screens, dark and light, axe WCAG 2 A/AA | e2e | pass |

## Manual, on the real iPhone (can't be automated here)

- [ ] Add to Home Screen from Safari; icon and name show as "Ember"
- [ ] Opens full-screen, no Safari bars, status bar readable
- [ ] Airplane mode: still opens and works
- [ ] Export backup: share sheet appears, "Save to Files" works
- [ ] Coach with a real key (optional)
