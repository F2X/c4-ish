# sdd plugin: field report at the end of a plan

As of 2026-12-15. Follows `sdd-feedback.md` (sdd 0.21.0, 8 slices of 11). Same product, now with every
slice delivered. Compared with sdd 0.23.0, read on the day; most of the slices ran before that version.
Written without product content, so that it can be handed over as is. What was not measured says so.

## Where things stand

| Measure | Value |
|---|---|
| Slices | 17 delivered of 17 (6 were added for the S and C rules left out of the first plan) |
| Rules of the target | 113 (M 64, S 37, C 12), each with at least one normal test |
| Tests | 188 pass, 0 fail |
| `check placement`, `check plan`, `check contract` on each slice | exit 0 |
| Open questions | 0 |
| Commits | 407, of which 159 touch the tracking page |

## What became of the first report

| Finding | State in 0.23.0 |
|---|---|
| F1 · "done" without passing tests | ✅ Fixed |
| F2 · a rule that selects a set | ✅ Fixed |
| F3 · nothing shown before the spec is complete | ✅ Fixed: early MVP intent, demo review |
| F4 · tracking page maintained by hand | ⏳ Open, the page has grown (see G5) |
| F5 · test numbers | ✅ Settled another way: numbers no longer kept |
| F6 · `contract confirm` prints everything | ✅ Fixed |
| F7 · a one-word approval says little | ⏳ Open (see G6) |
| F8 · tests that never failed | ⏳ Open (see G3) |

## What to keep

| Piece | Evidence |
|---|---|
| The demo review | It found an M rule that was tested green and displayed nowhere. The slice had been called done since the first plan |
| Checking the rules left out of a plan against the product first | Of 35 S and C rules, 18 were already followed. Six slices were enough, one of them tests only |
| One table, answered by exception | Every test list since slice 9 was settled in one reply |

## What to fix

### G1 · ⚠️ Important · A test can pass on something the user never gets

- Seen twice, with one cause: the test calls an internal function instead of what the user is shown.
  - An M rule asks for a labelled group. The test read the label from a function that nothing else
    called. The group was displayed nowhere, for 11 slices.
  - A later slice changed how one situation is drawn. Three older tests kept asserting the old drawing
    and stayed green (replayed on that commit: 21 pass, 0 fail). They were found by reading.
- Neither `check contract` nor the fingerprints can see it: the rules' texts had not moved.
- The demo review catches the first kind for what the `Demo:` line shows, not for the other rules of
  the slice.
- Proposal: add an "Observed on" column to the test table (screen, file, command output), and require
  the test to read that output. A test that can only read an intermediate result is marked as such,
  and its rule joins the demo review.

### G2 · ⚠️ Important · A slice can be built on a question still open

- Seen: a `Question:` line asked whether a proposal had a size limit. The slice that makes the proposal
  was coded the next day, and the PM was asked only once the whole plan was finished. The answer happened
  to match the code.
- Cause: `sdd-plan` flags a rule that rests on a `To verify:` line. It says nothing of `Question:` lines,
  and neither does `sdd-tests`.
- Proposal: both skills list the open `Question:` lines of the cases a slice covers, and ask them before
  the slice's test list.

### G3 · ⚠️ Important · A test that passes on arrival proves nothing until it has failed once

- Seen: the last slice was tests only, and its 18 tests passed at once. Six deliberate faults, in a copy of
  the code, made the tests of 12 of its 18 rules fail. The other 6 have not been seen failing.
- Seen: in an earlier slice, one test first passed before the code existed, because it counted warnings
  instead of reading them. Its assertion was corrected.
- Proposal: `sdd-tests` asks for one deliberate fault per test green on arrival, on a copy, and the
  tracking page says which tests were never seen failing.

### G4 · ⚠️ Important · A new slice can contradict the tests of an older one, with no rule for it

- Seen: in the case of G1, the three older tests needed another example. That is a change to accepted
  examples, so it went to the PM, but no skill says so.
- Proposal: before the test list of a slice, search the existing tests for the situations it changes, and
  put them in the same table as "to rewrite", with the old and the new expected result.

### G5 · ⚠️ Important · The tracking page is now bigger than the specification

- Seen: 1,421 lines (1,211 at the first report) and 196 kB, against 108 kB for the specification.
- Seen: 137 of its rows still show no priority for a rule that has one. The first report said 30: it had
  missed a second wording of the same stale state.
- Seen: a count was wrong on the last day, caught by hand.
- Proposal: F4 unchanged, an `sdd track` command that writes the computed parts.

### G6 · 🪶 Minor · The reply the PM really gives is not in the skill

- Seen: since slice 9, all 9 test lists were answered by "ok for everything", with no exception. The skill
  knows `ok`, which leaves the proposals out, and an approval by number.
- Proposal: add `ok for everything`, proposals included, to the reply shapes. Since it is the usual
  answer, put the doubtful rows first, with the reason for the doubt.

### G7 · 🪶 Minor · Nothing closes a plan

- Seen: after the last slice, no skill says what comes next. The contract had to be checked with a loop over
  17 slices: `--plan` without `--slice` is refused, and without either only the M rules are checked.
- Proposal: `check contract --plan <file>` checks every slice. `sdd-plan` gets a closing step: open
  questions, unverified facts, rules of the target outside the plan, slices not reviewed.

## Suggested order

G1 first: it is the only one that let a missing M rule be called done. G2 and G7 are small. G3 and G4 fit
in the same change to `sdd-tests`. G5 saves the most work.

## Limits

One product, one PM, one agent. The demo review was seen at work once, run by another session.
