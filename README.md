# Ember

A private habit game for one person on one iPhone. You build habits, earn XP and climb from Rookie to Legend. It also covers to-dos, goals, streaks, food and workouts, reflections, a focus timer, breathing, affirmations, quit timers and an optional AI coach.

It's a web app you install from Safari, so it needs no App Store and no Mac, and nothing expires.

## Install on the iPhone (once)

1. Open the app's link in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open Ember from its icon from now on. It runs full-screen and works offline.

Your data lives only on the phone, inside the Home Screen app. Use **Settings → Export backup** now and then. Deleting the icon deletes the data.

## Develop

```
npm test          # game math + storage
npm run e2e       # Playwright, iPhone-sized, dark and light, offline, accessibility
npm run serve     # http://127.0.0.1:8765
```

No build step. GitHub Pages serves the files in this folder as they are. Planning notes live in `replica/`.
