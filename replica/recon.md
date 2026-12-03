# Recon map: Lock In – Reset Your Life (iOS, with an Android twin)

Scope (proposed, needs your yes): **the core loop.** Onboarding, then habits, to-dos and goals that earn XP, which raises an overall rating (OVR) and a rank, with streaks and a heatmap to show progress. Paywall included. Health/workouts, community, AI coach, mindfulness, Screen Time blocking and the social layer (leagues, duos, squads) are mapped below but sit in phase 2.
For: **TBD.** Your own product to sell is assumed. Tell me if it's a niche, such as athletes, students or recovery.
Platform: iOS first (the original is iOS 16.4+, iPhone and iPad). Android exists too (`com.aclo.lockin`, 50K+ installs).
Date: 2026-12-03
Original: Omega Labs, LLC (Dearborn, MI). Version 1.4.7, released 2026-12-03. First release 2025-06-25. Rated 4.7 from 27.8K ratings on iOS and 4.7 from 7.1K on Play. #130 in Health & Fitness.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | App Store listing | https://apps.apple.com/us/app/lock-in-reset-your-life/id6746586837 | description, 6 iPhone + 2 iPad screenshots, IAP list, privacy label, version history, 4 featured reviews + 1 dev response |
| 2 | iTunes lookup API (public) | https://itunes.apple.com/lookup?id=6746586837&country=us | metadata, languages (16), screenshot URLs |
| 3 | App Store reviews feed (public, 1 page) | https://itunes.apple.com/us/rss/customerreviews/id=6746586837/sortby=mostrecent/json | the 50 most recent reviews, Jul–Nov 2026 |
| 4 | Google Play listing | https://play.google.com/store/apps/details?id=com.aclo.lockin&hl=en_US | adds Screen Time feature, Android AccessibilityService disclosure, data-safety summary, 6 screenshots (incl. workouts) |
| 5 | Marketing site | https://www.trylockin.app/ | positioning: "habit tracking, journaling, and AI guidance", "AI sensei" |
| 6 | Terms | https://www.trylockin.app/terms | feature list (§2), subscription plans (weekly/monthly/annual, Apple + web/Stripe), free trials, 18+ eligibility, community rules |
| 7 | Privacy policy | https://www.trylockin.app/privacy | data collected: email, username, avatar, goal photos, habits, journal, forum posts, focus sessions, XP/streaks; Apple + Google sign-in |
| – | changelog | version history inside #1 | see "Recent additions" below |
| – | help center | none found | no public docs |
| – | pricing page | none on web | prices from the IAP list in #1 |
| – | public API docs | none | |
| – | walkthrough videos | not checked | YouTube is not in this environment's allowlist. Worth a manual look for onboarding and paywall flows. |
| – | your own account | not used | public sources only |

Screenshots saved (reference only, never shipped): `screens/ios-01..06.jpg` (iPhone), `screens/ios-07..08.jpg` (iPad), `screens/android-01..06.png`.

Terms note: the terms forbid reverse engineering, decompiling and bots/scrapers (§7). They have no clause against building a competing product. This recon used only public store pages and the public site, so nothing here touches those clauses. Keep it that way, and don't use a paid account of theirs to study the app either.

### Recent additions (changelog, oldest → newest)

Widgets (1.3.3) → Smart Habits (1.3.4) → iOS 26 tab bar (1.3.6) → New Profiles (1.3.8) → Screen Time, Profiles (1.4.0) → Attributes, Seasons, Dark/Light mode, Health integration, new analytics (1.4.1) → Calorie tracking, League leaderboard (1.4.3) → Badges (1.4.5) → Duos & Squads (1.4.6–1.4.7).
Reading: the team is moving from a solo habit tracker to a **social and competitive** game (leagues, seasons, squads) and **fitness** (calories, muscle ranks). The habit → XP → OVR core hasn't changed.

### Pricing (from the IAP list)

Hard paywall. Reviews say nothing works without paying, and there's no trial in practice.
- "Pro Access" yearly SKUs: $17.99, $19.99, $24.99, $29.99 and $34.99, all live at once. That points to price tests and discount offers.
- Lifetime: $59.99.
- One review: "$50 for the year, but if you close your app, and re open it drops the price to $20". That's an exit-intent discount.
- The terms also allow weekly and monthly plans and web checkout through Stripe.

## Core loop

Check off today's habits and to-dos → earn XP → watch your OVR ring fill and your rank climb. You pay for the game layer on top of a habit tracker.

## Screens

States marked *inferred* weren't seen in a screenshot. Build them anyway.

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Welcome / splash | first launch | brand, start | logo, CTA | filled |
| S02 | Onboarding quiz | S01 → start | "what are you struggling with". Reviews call it "annoyingly long". | question card, multi-choice options, progress bar, next | filled; *inferred:* back, skip |
| S03 | Your plan / results | end of S02 | shows "what needs improvement" (review), sets up the hook before the paywall | score bars or areas, CTA | *inferred* |
| S04 | Commitment contract | after S03 | user "signs" a pledge (review: "went to sign the contract… never accepts it") | pledge text, signature pad or hold-to-sign, CTA | error (from the review: sign stuck loading) |
| S05 | Paywall | after S04; also on any locked feature | sell Pro | plan cards (yearly, lifetime), price, restore, terms links, close | filled; *inferred:* exit-offer variant, purchase loading, failed, restored |
| S06 | Sign up / sign in | before or after S05 | account | Sign in with Apple, Google, email + password | *inferred:* error, forgot password |
| S07 | Home / To-Do | tab 1 | the core loop: today's list plus OVR | header logo, streak flame counter, OVR ring with rank gem and "OVR: 89 · Opal III", week date strip (selected day highlighted), "Habits" section, habit rows (icon, name, tag chip, frequency, target such as "3 mi", check button), + FAB | filled; *inferred:* empty (no habits), all done, past day, level-up/rank-up moment |
| S08 | Create / edit habit | S07 → + | define a habit | name, icon, tag picker, frequency (every day / days / x per week), target amount + unit, XP value (dev promised custom XP), reminder time, "smart habit" option | *inferred:* validation error, delete confirm |
| S09 | Goals | tab (progress) | long-term goals | "Goals" header, +, goal card (title, target date, % complete pill green or blue, progress bar) | filled; *inferred:* empty, overdue, 100% |
| S10 | Create / edit goal | S09 → + | define a goal | title, target date, progress or milestones, goal photo | *inferred* |
| S11 | Habit graphs | below goals on S09 | consistency per habit | per-habit card: name + emoji, streak flame + count, GitHub-style heatmap (rows S–S, columns weeks), "95% (144/152)", Less/More legend | filled; *inferred:* new habit with little data |
| S12 | Overall Insights | tap OVR ring on S07 | XP and level detail | "Overall level", "OVR 89", total XP "2,225 XP", progress bar "140 / 180 XP to OVR 90", "Rank Ladder" button, "Your Attributes" cards (Overall 89 (+0), Focus, …) | filled |
| S13 | Rank ladder | S12 → Rank Ladder | the full rank table | vertical list of rank tiers (gem icon, name + division I–III, OVR, "Only 1.5%" percentile chip), current tier marked "(Current)" | filled |
| S14 | Health dashboard | tab (health), "Beta" | calories and macros | "Health Beta" title, history icon, profile pill, week date strip, "Calories Left 2,137", carbs/fats/protein bars with grams, "Recent Activity" food entries (name, kcal, macros, time) | filled; *inferred:* empty day, over target |
| S15 | Log food | S14 → add | add a meal | search, food results, quantity, macros | *inferred* |
| S16 | Muscle ranks / workouts | S14 (page 2) or own tab | strength levels by muscle | front and back body map coloured by level, level legend (Beginner, Intermediate, Experienced, Advanced, Elite, Champion), "Start Empty Workout", routine cards ("Back & Biceps", exercises, "Start Routine", ⋯) | filled; *inferred:* no workouts yet |
| S17 | Exercise picker | S16 → add exercise | choose exercises | Cancel, "Add (n)", search, equipment filter, list with thumbnail, name, muscles | filled |
| S18 | Active workout | S16 → start | log sets | exercise blocks, set rows (weight × reps, check), timer, finish | *inferred* |
| S19 | Community feed | tab (community) | forum | "Community" title, search, history, sort dropdown "Top", post card (author or "Anonymous User", rank badge, age, title, body preview, comment count, upvote arrow + count, app watermark), + FAB | filled; *inferred:* empty search, loading |
| S20 | Post detail | S19 → post | read and reply | back, post, "Comments (3)", comment rows (anonymous avatar, text, Reply, upvote), "Add a comment" input | filled |
| S21 | New post | S19 → + | write a post | title, body, anonymous toggle (inferred from "Anonymous User"), post | *inferred* |
| S22 | Mindfulness hub | tab (mindfulness) | wellness tools | title, chat icon (→ coach), "Core Features": Reflections (daily journaling), LOCK-IN (ultimate focus mode); "Wellness Extras": Breathing, Affirmations, Quote | filled |
| S23 | Reflections (journal) | S22 → Reflections | daily journal | prompt, text editor, past entries list | *inferred.* Known bug: long entries can't be read in full. |
| S24 | Focus mode | S22 → LOCK-IN | timed focus session | duration picker, countdown, give up / end, app-block status | *inferred* |
| S25 | Breathing | S22 → Breathing | guided breathing | animated shape, inhale/hold/exhale label, timer | *inferred* |
| S26 | Affirmations | S22 → Affirmations | read or repeat affirmations | back, countdown "0:58", "Success" label, affirmation card on starfield | filled |
| S27 | Quote | S22 → Quote | daily quote | quote card, share | *inferred* |
| S28 | AI Motivation Coach | S22 chat icon | chat with the AI coach | back, title, online dot, chat bubbles with timestamps, input | filled (greeting only); *inferred:* typing, error, rate limit |
| S29 | Quit habits | from home or habits | time since last relapse | quit-habit cards with a running timer, "relapse" button, relapse history | *inferred* (listing only) |
| S30 | Screen Time | settings or focus | block distracting apps | app picker, focus schedules, daily limits, permission prompt | *inferred:* permission denied |
| S31 | Profile | profile pill / tab | identity and stats | avatar, username, rank gem, OVR, badges, attributes, streak | *inferred* |
| S32 | League leaderboard | tab or profile | weekly or seasonal competition | league tier, ranked list of users by XP, promotion/relegation zone, season timer | *inferred* |
| S33 | Duos & Squads | social | small accountability groups | create/join, invite code, member list, shared streak or XP | *inferred* |
| S34 | Badges | profile | achievements | badge grid, locked/unlocked, detail | *inferred* |
| S35 | Settings | profile → gear | account | theme (dark/light), Apple Health connect, notifications, subscription, restore, delete account, terms/privacy, contact | *inferred* |
| S36 | Home-screen widgets | iOS home screen | glanceable today/OVR/streak | small and medium widgets | *inferred* |

Screenshot map: ios-01 → S07 · ios-02 → S14, S16 · ios-03 → S09, S11 · ios-04 → S19, S20 · ios-05 → S22, S28 · ios-06 → S12, S13 · ios-07 → S28 · ios-08 → S26 · android-02 → S16, S17.

Tab bar: iOS 26 style, 5 icons at the bottom of every screenshot. Which tab is which is a **guess**: Home, Progress (goals/graphs), Health, Community, Mindfulness.

## Flows

```
F01 New user reaches the home screen (the funnel)
    S01 -> S02 (quiz, ~10–20 questions, guess) -> S03 -> S04 sign -> S05 pay -> S06 -> S07
    happy path clicks: ~20–25 (guess, no video seen)
    edge: closes on paywall (exit offer on reopen), purchase fails, restore purchase,
          contract sign hangs (seen in a review), already has an account
    number to beat: time from install to first checked habit

F02 Create a habit
    S07 + -> S08 -> save -> S07
    happy path clicks: ~4
    edge: no tag yet, duplicate name, custom days with none picked

F03 Complete a habit and earn XP (core loop)
    S07 tap check -> XP feedback -> OVR ring fills -> (rank up)
    happy path clicks: 1
    edge: undo a check, check a past day on the date strip, streak broken yesterday,
          crosses an OVR threshold, crosses a rank tier, offline

F04 Set and move a goal
    S09 + -> S10 -> save -> S09; later: open goal -> update progress -> % pill changes
    happy path clicks: ~4 to create
    edge: target date passed, 100% complete (celebration, XP), delete

F05 Check progress
    S07 tap OVR -> S12 -> S13 ; S09 scroll -> S11 heatmaps
    happy path clicks: 2

F06 Log a meal
    S14 + -> S15 search -> pick -> qty -> save -> S14 (calories left drops)
    happy path clicks: ~5
    edge: food not found, over target, edit/delete entry, different day

F07 Log a workout
    S16 Start Empty Workout -> S17 pick exercises -> S18 log sets -> finish -> S16 muscle colours update
    happy path clicks: ~10
    edge: abandon mid-workout, no equipment filter results

F08 Post in the community
    S19 + -> S21 -> post -> S20
    happy path clicks: ~4
    edge: report / block (required by App Store rules for UGC), empty body, self-harm content

F09 Write a reflection
    S22 -> S23 -> write -> save (+XP)
    happy path clicks: 3
    edge: very long entry (known bug in original), edit past entry

F10 Focus session with app blocking
    S22 -> S24 -> pick duration -> start -> (blocked app opens -> block screen) -> done (+XP)
    happy path clicks: 3
    edge: Screen Time permission denied, user quits early, phone locked

F11 Log a relapse on a quit habit
    S29 -> relapse -> confirm -> timer resets
    happy path clicks: 2
    edge: accidental tap (undo), best-streak record kept

F12 Talk to the coach
    S22 chat -> S28 -> type -> reply
    happy path clicks: 2
    edge: crisis language (show resources), rate limit, no network

F13 Compete with friends
    S33 create squad -> share invite -> friend joins; S32 weekly league standings
    edge: invite expired, squad full, season rollover

F14 Leave
    S35 -> manage subscription (App Store) / delete account -> confirm
    edge: active subscription on delete, web (Stripe) subscriber
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Tab bar | 5 tabs, iOS 26 floating | selected, unselected | all main |
| Screen header | large title, title + back, title + trailing icons (search, history, +) | – | all |
| OVR ring | large (home), compact (profile) | progress 0–100%, level-up animation | S07, S12, S31 |
| Rank gem badge | per tier (Wood, Emerald, Diamond, Opal, …), size s/m/l | current, locked | S07, S13, S19, S20, S31 |
| Streak flame counter | pill with count | 0, active, at risk | S07, S11, S14 |
| Week date strip | 7 days, ring per day | selected, today, completed ring, partial, missed | S07, S14 |
| Habit row | with target, with tag, quit-habit timer | todo, done (green check), skipped, past | S07, S29 |
| Tag chip | colour per tag | – | S07, S08 |
| Check button | circle | unchecked, checked, loading | S07 |
| FAB (+) | primary circle | default, pressed | S07, S19 |
| Progress pill | green (done), blue (in progress) | 0–100% | S09 |
| Progress bar | thin linear | – | S09, S12, S14 |
| Heatmap | weekday × week grid, 2-colour scale | empty cell, filled cell | S11 |
| Stat card | number + label + delta (+0) | – | S12 |
| Rank ladder row | gem, name, OVR, percentile chip | current, above, below | S13 |
| Macro bar | carbs / fats / protein, segmented | under, at, over | S14 |
| Food entry row | name, kcal, macros, time | – | S14 |
| Body map | front, back, coloured by level | per-muscle level | S16 |
| Level legend chips | Beginner … Champion, coloured | – | S16 |
| Exercise row | thumbnail, name, muscles | selected, unselected | S17 |
| Routine card | title, exercise list, Start, ⋯ menu | – | S16 |
| Post card | author/anonymous, rank badge, time, title, preview, comments, upvotes | – | S19 |
| Comment row | avatar, text, reply, upvote | – | S20 |
| Vote arrow | up | none, voted | S19, S20 |
| Sort dropdown | Top / New (guess) | open, closed | S19 |
| Feature card (mindfulness) | outlined, colour per tool, icon + title + subtitle | – | S22 |
| Chat bubble | coach, user, timestamp | sending, sent, error | S28 |
| Session timer | big countdown + status label | running, success, cancelled | S24, S25, S26 |
| Text input / search field | single line, multiline | empty, focus, error | many |
| Primary button | filled (purple/blue), destructive (red "Cancel") | default, pressed, disabled, loading | many |
| Modal / sheet | bottom sheet, full screen | – | S08, S10, S15, S17, S21 |
| Paywall plan card | yearly, lifetime, "best value" badge | selected, unselected | S05 |
| Toast / XP pop | "+10 XP" | – | S07, S23, S24 |
| Celebration overlay | level-up, rank-up, goal complete | – | S07, S09 |
| Starfield background | animated stars on dark gradient | dark, light mode | all (brand look) |

## Inferred data model

```
User            id, email, username, avatar_url, auth_provider (apple|google|email), timezone,
                theme (dark|light), created_at
                evidence: privacy policy §1.1, §1.3; S20 handles (@mv2ny); 1.4.1 dark/light
                confidence: high

Subscription    id, user_id, store (apple|google|stripe), product_id, period (week|month|year|lifetime),
                status (trial|active|grace|expired|cancelled), expires_at, original_purchase_at
                evidence: IAP list, terms §8, review on exit discount
                confidence: high

OnboardingResponse  user_id, answers (json), focus_areas (json), contract_signed_at
                evidence: reviews ("quiz", "what you're struggling with", "sign the contract")
                confidence: medium

Tag             id, user_id, name, color
                evidence: description ("Gym, Health, Focus"), S07 chips
                confidence: high

Habit           id, user_id, tag_id, name, icon, kind (build|quit), schedule (daily | weekdays[] | n_per_week),
                target_value, target_unit ("3 mi"), xp_value, reminder_time, is_smart, archived_at, created_at
                evidence: S07 rows, dev reply on custom XP, "Smart Habits" (1.3.4); is_smart meaning unknown (guess)
                confidence: medium

HabitLog        id, habit_id, date, value, completed_at
                evidence: S07 date strip, S11 heatmap "144/152"
                confidence: high

QuitHabit       could be Habit(kind=quit) + Relapse rows
Relapse         id, habit_id, occurred_at, note
                evidence: description ("Quit Habit timers with relapse tracking")
                confidence: medium

Task            id, user_id, title, due_date, completed_at, xp_value
                evidence: S07 "To-Do" header, terms §2 "Task and to-do management", S05 caption "XP from tasks"
                confidence: medium

Goal            id, user_id, title, target_date, progress (0–100) or current/target, photo_url, completed_at
                evidence: S09 cards, terms "Goal photos"
                confidence: high (fields), guess (how progress is entered)

XpEvent         id, user_id, source_type (habit|task|goal|reflection|focus|workout|…), source_id, amount, created_at
                evidence: "Earn XP from tasks, habits, goals, and reflections"; S12 total XP
                confidence: medium

Ovr / Rank      derived: total_xp -> OVR (S12: 2,225 XP = OVR 89, 140/180 XP to the next one, so the cost
                per OVR grows); OVR -> tier + division (Opal III = 89, Opal II = 88, Opal I = 87,
                Diamond III = 86 … so one OVR point per division, three divisions per gem);
                percentile per tier ("Only 1.5%") computed across all users
                evidence: S07, S12, S13
                confidence: medium (curve shape is a guess)

Attribute       user_id, key (overall|focus|fitness|…), score, delta
                evidence: S12 "Your Attributes", 1.4.1 "Attributes"
                confidence: guess on keys and formula

JournalEntry    id, user_id, date, prompt, body, created_at
                evidence: S22 Reflections, privacy policy
                confidence: high

FocusSession    id, user_id, planned_minutes, started_at, ended_at, completed, blocked_app_tokens
                evidence: privacy policy "Focus timer sessions", S22 LOCK-IN, Play Screen Time text
                confidence: medium

ScreenTimeRule  id, user_id, type (schedule|daily_limit), apps (opaque tokens), days, start, end, limit_minutes
                evidence: Play description
                confidence: medium (stays on-device on iOS)

NutritionTarget user_id, calories, carbs_g, fat_g, protein_g
FoodEntry       id, user_id, date, logged_at, name, quantity, calories, carbs_g, fat_g, protein_g
                evidence: S14
                confidence: high

Exercise        id, name, muscle_groups[], equipment, image
Routine         id, user_id, name ; RoutineExercise (routine_id, exercise_id, order)
Workout         id, user_id, routine_id?, started_at, ended_at
WorkoutSet      id, workout_id, exercise_id, set_no, weight, reps
MuscleLevel     user_id, muscle_group, level (beginner|intermediate|experienced|advanced|elite|champion)
                evidence: S16, S17, Play caption "Track all your exercises"
                confidence: medium (exercise and routine high, level formula guess)

Post            id, author_id, is_anonymous, title, body, created_at, score, comment_count
Comment         id, post_id, parent_id, author_id, is_anonymous, body, created_at, score
Vote            user_id, target_type (post|comment), target_id, value
Report / Block  (not seen. App Store guideline 1.2 requires them for UGC)
                evidence: S19, S20
                confidence: high (Post/Comment/Vote)

CoachThread     id, user_id ; CoachMessage id, thread_id, role (user|assistant), body, created_at
                evidence: S28
                confidence: high

Badge           id, key, name, icon, rule ; UserBadge user_id, badge_id, earned_at
Season          id, starts_at, ends_at
League          id, season_id, tier ; LeagueMember league_id, user_id, xp_this_period, rank
Squad           id, name, kind (duo|squad), invite_code ; SquadMember squad_id, user_id, role
                evidence: changelog only (1.4.1–1.4.7)
                confidence: guess

Content         Affirmation(text), Quote(text, author), BreathingPattern(name, phases)
                evidence: S22, S26
                confidence: high (they ship a content list)
```

Relationships: User 1-n Tag, Tag 1-n Habit, User 1-n Habit, Habit 1-n HabitLog, Habit 1-n Relapse, User 1-n Task, User 1-n Goal, User 1-n XpEvent (sum → OVR → Rank), User 1-n JournalEntry, User 1-n FocusSession, User 1-n FoodEntry, User 1-n Workout, Workout 1-n WorkoutSet n-1 Exercise, User 1-n Post 1-n Comment, User n-n Squad, User n-n League (per Season), User n-n Badge, User 1-1 Subscription (current).

## Feature matrix

See `features.csv`. Must: 20, should: 22, could: 16, skip: 5 (63 rows).

## Out of scope (cannot or should not be cloned)

- **Their brand:** the "Lock In" name, the ∞ logo, "OVR" as a branded term, their gem rank names and art, the starfield look, App Store captions and marketing copy. `/replica-brand` replaces all of it.
- **Their community and its users:** 28K+ raters and an active forum. The forum feature can be built. The people and their posts don't come with it.
- **Their content:** affirmation, quote and journal-prompt lists, onboarding quiz wording, coach persona and prompts. Write your own.
- **Exercise images and the body-map illustration:** almost certainly licensed or commissioned. Use your own or a licensed exercise set.
- **Food database:** whatever they license. Use USDA FoodData Central or Open Food Facts (open licences) instead.
- **Their store ranking, ratings and ad funnel** (the Instagram ads reviewers mention).

Not out of scope, but gated: **Screen Time blocking** needs Apple's Family Controls entitlement (you request it from Apple; approval isn't guaranteed). On Android it needs an AccessibilityService, and Google Play reviews that hard. **Apple Health** needs HealthKit review and a health-data privacy section.

Compliance flags seen in the sources: their terms say 18+ while the store rating is 13+ and reviewers say they're 14. Community and AI coach content touches temptation, addiction and "heavy temptation" posts. Plan for age gating, report/block, moderation and crisis resources from day one.

## Size

Screens 36, flows 14, entities ~30.

Hard parts:
1. **Screen Time app blocking.** Uses the FamilyControls, ManagedSettings and DeviceActivity APIs plus an entitlement request, a shield extension and a monitor extension. Android needs an AccessibilityService and a store-policy review.
2. **The game economy.** The XP → OVR curve, rank tiers with live percentiles across all users, attributes, leagues and seasons. Tuning it is the product, and getting it wrong kills retention.
3. **Social plus UGC safety.** Community forum with anonymous posting, duos and squads, leaderboards, moderation, report/block, and an AI coach that has to handle crisis language safely.

Also: subscriptions across Apple, Google and Stripe (with intro and exit offers), HealthKit, widgets, offline-first habit checking, 16 languages.

Size: **full app XL. Rescope it.** The proposed core-loop slice (S01–S13 + S35, F01–F05, F14: onboarding, habits, to-dos, goals, XP/OVR/ranks, streaks, heatmap, paywall, widgets) is **M**, a few weeks. Mindfulness, journal and quit habits add **S**. AI coach adds **S**. Health and workouts add **M**. Community and social add **M–L**. Screen Time adds **M**, gated on Apple's approval.
