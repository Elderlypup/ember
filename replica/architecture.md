# Architecture: personal "Lock In"-style habit game (one user, one iPhone)

Input: `recon.md`, `features.csv`. Constraint from the owner: an app only for them, opened by tapping an icon on their iPhone, no commands, no hoops.

## The big decision: installable web app (PWA), not a native build

| option | what it takes to keep it on the phone | verdict |
| --- | --- | --- |
| Native Swift / Expo, free Apple ID signing | a Mac with Xcode, and the app **stops opening every 7 days** until re-signed | fails "no hoops" |
| Native + paid Apple Developer ($99/yr) + TestFlight | a Mac or macOS CI, App Store Connect setup, **builds expire every 90 days** | recurring hoops |
| **PWA added to the Home Screen** | open one link in Safari once, Share → Add to Home Screen | **chosen** |

A home-screen web app on iOS gets its own icon, launches full-screen with no browser bars, works offline (service worker), and keeps its own storage. Home-screen apps are not subject to Safari's 7-day storage cleanup. Nothing expires and there's nothing to re-sign.

What a PWA cannot do on iOS, and what is lost:
- **Screen Time app blocking.** Needs a native FamilyControls entitlement. The focus timer stays; it suggests turning on an iOS Focus.
- **Apple Health and home-screen widgets.** Native only.
- **Scheduled reminders.** iOS web apps only get notifications through a push server. With no backend there are none. If you want reminders, that needs a small push sender later.

If native ever matters, the same web code can be wrapped in Capacitor without a rewrite.

## Stack

| layer | choice | why |
| --- | --- | --- |
| app | plain HTML + CSS + JavaScript modules, no framework, no build step | small, nothing to install or upgrade, and the files that ship are the files you read |
| rendering | template strings into `#app`, full re-render on each state change | under ~200 items per screen this is instant on a phone |
| storage | one JSON document in `localStorage`, saved on every change | one user, small data. JSON export/import in Settings for backup. `navigator.storage.persist()` is requested. |
| offline | service worker, cache-first for the app's own files | opens with no signal |
| install | `manifest.webmanifest` + `apple-touch-icon` + `apple-mobile-web-app-capable` | real icon, full-screen launch |
| AI coach | Anthropic Messages API called from the phone with **your own key**, stored only on the phone | optional. Off until you paste a key. |
| hosting | GitHub Pages (static, HTTPS, free) | no server to run. The repo holds code only, never your data. |
| tests | `node --test` for the game math and store; Playwright (iPhone 15 emulation) for the flows | already installed here |

Not built, and not needed for one person: accounts and auth, a database server, payments and paywall, email, background jobs, community, leagues, duos/squads.

## Data model (the "schema")

There's no SQL: one versioned JSON document lives on the phone. Ids are `crypto.randomUUID()`. Dates are local `YYYY-MM-DD` strings (the day you lived it, not UTC). Instants are ISO strings.

```
state = {
  v: 1,
  profile:  { name, createdAt, onboarded, kcalTarget, macros:{c,f,p}, apiKey, theme }
  tags:     [{ id, name, color }]
  habits:   [{ id, name, emoji, tagId, schedule:{ type:'daily'|'days'|'weekly', days:[0-6], perWeek },
               target (count per day, default 1), unit, xp, archived, createdAt }]
  logs:     { [habitId]: { [date]: count } }               // count >= target = done that day
  tasks:    [{ id, title, date, doneAt, xp }]              // one-off to-dos
  goals:    [{ id, title, targetDate, progress 0-100, doneAt, createdAt }]
  quits:    [{ id, name, startAt, relapses:[iso] }]        // timer runs from last relapse or start
  journal:  [{ id, date, text, createdAt, updatedAt }]
  focus:    [{ id, startedAt, minutes, completed }]
  foods:    [{ id, date, at, name, kcal, c, f, p }]
  routines: [{ id, name, exercises:[exerciseName] }]
  workouts: [{ id, startedAt, endedAt, items:[{ name, muscle, sets:[{ w, r }] }] }]
  coach:    [{ role:'user'|'assistant', text, at }]
  xp:       [{ id, at, date, amount, source, refId, tagId }]   // event log; total XP = sum
}
```

Rules:
- **XP is an event log.** Completing something appends an event; undoing removes the event with the same `source + refId + date`. You can't double-earn or end up with negative totals. Total XP, OVR, tier, attributes and the OVR history chart are all **derived** and never stored.
- **Habit done-ness** is `logs[h][date] >= target`. XP is granted once, on the tap that reaches the target.
- **Deleting a habit** archives it, so history and XP stay. Deleting a task or goal removes its XP.
- **Migrations:** `v` is checked on load, and a `migrate()` step runs before use.

### Game math (own design, not the original's numbers)

- OVR starts at 50, caps at 99. XP to go from OVR n to n+1 = `40 + 4·(n−50)`, so 50→51 costs 40 and 98→99 costs 232.
- Tiers, 5 OVR each: Rookie 50, Bronze 55, Silver 60, Gold 65, Platinum 70, Emerald 75, Sapphire 80, Ruby 85, Diamond 90, Legend 95. Division I–V inside a tier. Renamed in the brand step if needed.
- XP sources: habit = its `xp` (default 10, custom per habit); task 5; goal completed 50; reflection 15 (once a day); focus 1 per minute completed; breathing / affirmation session 5 (once a day each); workout finished 20.
- Attributes = your tags. Each tag gets a score from the XP it earned in the last 30 days: `min(99, 50 + floor(sqrt(xp30)))`.
- Streaks: **overall** = consecutive days with at least one completion. **Per habit** = consecutive scheduled days completed. Today unfinished doesn't break either one.
- Muscle levels: hard sets per muscle group in the last 30 days, mapped to Starter / Building / Solid / Strong / Elite / Peak.

## Routes (screens; hash router, no server API)

| hash | screen (recon ID) | flow |
| --- | --- | --- |
| `#welcome` | onboarding: name, pick focus areas, starter habits (S01–S03) | F01 |
| `#today` (default) | home: OVR ring, streak, week strip, habits, to-dos (S07) | F03 |
| `#habit-new`, `#habit-<id>` | create/edit habit sheet (S08) | F02 |
| `#progress` | goals, habit heatmaps (S09, S11) | F04, F05 |
| `#goal-new`, `#goal-<id>` | goal sheet (S10) | F04 |
| `#rank` | insights, attributes, OVR history, rank ladder (S12, S13) | F05 |
| `#health` | calories, macros, food log, workouts, muscle levels (S14–S18) | F06, F07 |
| `#mind` | reflections, focus, breathing, affirmations, quote, quit habits, coach (S22–S29) | F09–F12 |
| `#settings` | name, calorie target, API key, export/import, reset (S35) | F14 |

Bottom tab bar: Today · Progress · Health · Mind · Rank (+ settings from the header).

Outbound calls: only `POST https://api.anthropic.com/v1/messages` (coach, opt-in), with the `anthropic-dangerous-direct-browser-access` header. The key never leaves the phone except to Anthropic.

## The parts that bite

- **Dates:** always the local date (`toLocaleDateString('en-CA')`), never `toISOString()`. Week strips and streaks cross midnight and DST correctly.
- **Data loss:** the only copy is on the phone. Mitigations: persistent-storage request, an export button, and a "last backup N days ago" nudge in Settings. Deleting the home-screen icon deletes the data, so Settings says so plainly.
- **Updates:** the service worker uses a versioned cache. A new deploy is picked up on the next launch after it downloads.
- **Offline:** everything works offline except the coach, which shows a plain "no connection" message.
- **AI safety:** the coach system prompt covers urges and relapse. Any message that matches self-harm language shows the 988 Suicide & Crisis Lifeline first, client-side, before any model call.
- **Storage limit:** localStorage holds ~5 MB, which is years of this data. `shortcut: localStorage 5 MB cap, move to IndexedDB if journal text ever nears it`.

## Build order

1. **Vertical slice:** store + game math + Today (S07) + habit sheet (S08). Create a habit, tick it, watch XP and OVR move, reload and it's still there.
2. **Must-haves:** onboarding, to-dos, week strip/past days, streaks, heatmaps, goals, rank/insights/ladder, settings + export/import, PWA install + offline.
3. **Should-haves:** quit timers, reflections, focus timer, breathing, affirmations, quotes, calories, workouts + muscle levels, AI coach, OVR history chart.
4. **Review fixes from recon:** short onboarding (not a long quiz), no paywall, custom XP per habit, OVR history chart, long journal entries fully readable.
