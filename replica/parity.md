# Parity: Ember vs the original

**Feature score: 84.3 / 100.** 40 features counted, 15 of 16 must-haves done, 20 left out on purpose (accounts, payments and everything social, because this is one person's app). Full breakdown: `parity-score.md`.

**Layout score: not run.** The only reference images of the original are App Store marketing composites: angled phones with captions over them, not plain screenshots. An edge-map diff against those would measure the marketing art, not the layout. Structurally Ember keeps the original's hierarchy where it matters: a level ring at the top of Today, a week strip, a habit list with round check buttons, goal cards with % pills, per-habit heatmaps, and a rank ladder.

## Missing, in build order

1. **[must] Reminders: partial.** Each habit can have a reminder time, and Settings exports them to iOS Calendar as repeating events with alerts. A home-screen web app can't schedule its own notifications without a push server. Building that server is the upgrade path, if Calendar alerts aren't enough.
2. [should] Screen Time app blocking: not possible in a web app (Apple's FamilyControls API is native-only).
3. [should] Goal photos.
4. [should] Home-screen widgets: native only.
5. [should] Searchable food database: today it's recent foods plus manual entry.

## Behaviour differences

| flow | original | Ember | keep or fix |
| --- | --- | --- | --- |
| F01 first run | long quiz, a contract to sign, then a hard paywall ($18–35 a year) | 3 short screens, then straight to Today, no payment | keep |
| F01 taps from install to first checked habit | ~20+ plus a purchase (estimated from reviews) | 6 | keep, beats it |
| F03 XP per habit | custom XP was promised, not yet shipped (dev reply, Aug 2025) | 5/10/20/30/50 per habit | keep |
| F05 progress over time | no level-history chart (asked for in a top review) | 30-day level chart | keep |
| F09 long journal entries | can't be read in full (review) | expand to read the full text | keep |
| data | account and cloud sync | on the phone only, export and import backup | keep, by design |

## Verdict

By the tool's rule this is **not shippable**, because one must-have is partial. For a private app on one phone, reminders through Calendar alerts do the job, and the limit is a platform one, written down above. No open S1 or S2 bugs. Three fixes go beyond the original: custom XP, the level-history chart, and readable long journal entries.
