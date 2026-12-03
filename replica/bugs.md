# Bugs

| ID | sev | what | status |
| --- | --- | --- | --- |
| B1 | S2 | Pressing Finish on a workout with no reps deleted every exercise from it, and the next input threw an error | fixed: validate a copy, keep items until finish succeeds. Covered by F07-H1 |
| B2 | S3 | Every tap inside a sheet replayed the slide-up animation, so the workout logger flickered | fixed: animate only on open |
| B3 | S3 | Light mode: tier names, area tags and locked ladder rows failed WCAG AA contrast | fixed with light-mode tier tokens; covered by the A11Y scans |
| B4 | S3 | The floating + button covered the check buttons of habits mid-list | fixed: "+ Habit" moved into the section header |
| B5 | S4 | After a reload mid-workout, finishing returned to the Food view, not Training | fixed |
| B6 | S4 | After onboarding, Today opened scrolled down | fixed: scroll to top on tab change |

Open: none. S1: none found.

## To check

- On a real iPhone: the timing of service-worker updates after a new deploy. It should be the next launch, or the one after.
