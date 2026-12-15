# sdd plugin: field report

As of 2026-12-15, sdd 0.21.0. One real product, from the first intent to eight delivered slices.
Written without product content, so that it can be handed over as is. Every figure was read from the
git history or from a command run on the day; what was not measured says so.

## Where things stand

| Measure | Value |
|---|---|
| Elapsed, first intent to first observable result | 2026-12-10 12:20 to 2026-12-15 13:47 |
| Commits | 370, of which 145 touch the tracking page |
| Rules | 286: M 64, S 37, C 12, W 173 |
| Slices | 8 delivered of 11 planned |
| Tests | 111 pass, 0 fail |
| `check placement`, `check plan` | exit 0 |
| `check spec` | exit 1: one open question, one unverified fact, both known |

## What to keep

| Piece | Evidence |
|---|---|
| Propose, then the PM answers by exception | Seven requests in the last stretch, each settled in one short reply |
| `check contract`, `rule-changed` | A rule reworded for a new case was flagged until its old test was read again |
| `check plan` | Two M rules coded outside any slice were found when the plan was extended |
| Auto mode, foundations map checked against the code | 3 of 10 entries were wrong and were corrected before any rule rested on them |
| Vertical slices | Each one ended on something the PM could look at |
| Asking the PM for a visible result | The first rendered page raised a need that the specification had not: 4 cases, 14 rules |

## What to fix

### F1 · ⚠️ Important · "Done" does not mean the tests pass

- Seen: on the commit that holds only the red tests of a slice, `sdd check contract --slice` exits 0
  while `node --test` reports 0 passed, 8 failed.
- Cause: `sdd-tests` defines a done slice as "exits 0 without `--listed`". The check reads titles, not
  results, by design.
- Proposal: keep the check runner-free. Word the definition as two conditions: the contract exits 0
  **and** the runner passes on the slice's tests. Print that reminder in the exit 0 message.

### F2 · ⚠️ Important · A rule that selects a set is never run over the whole fixture set

- Seen: a rule written as "each X that has Y is listed" went through auto mode, the code check, the
  final review and the priority pass. Enumerating every X of the fixtures, while writing the test list,
  showed that the rule also selects one X nobody wants listed, in all four fixture projects.
- Cause: the passes check the values that a case names, never the other members of the set.
- Proposal: when a rule selects a set and a fixed test set exists, the facilitator lists everything
  the rule selects in it, beside the example, before the rule is accepted. Auto mode adds it to the
  facts given to the investigation.

### F3 · ⚠️ Important · The specification goes far beyond the MVP before anything is shown

- Seen: 173 rules of 286 (60 %) ended W for the target. The first visible result came on the fifth
  day of commits, and then changed the need.
- Cause: the MVP intent is asked for only in the MVP phase, and nothing in the passes goes back to the
  PM with a running slice.
- Proposal: offer the MVP intent right after the intent, and tag a candidate case "outside the MVP"
  when it is listed. Add a "demo review" step after each slice: show it, collect what surprises the
  PM as candidate cases.
- Limit: one project. The W rules may serve later targets.

### F4 · ⚠️ Important · The tracking page is maintained by hand and drifts

- Seen: 145 commits of 370 touch it, it has 1,211 lines, and 30 of its rows still say that a rule has
  no priority although the specification has none without one.
- Cause: it is called derived, but nothing derives it.
- Proposal: an `sdd track` command that writes the parts that can be computed (rules and priorities,
  counts, slices, tests and their anchors) between two markers. Only the mode, the candidate cases and
  the PM's move stay written by hand.

### F5 · 🪶 Minor · Test numbers are not allocated

- Seen: the numbers first drafted for a new slice were already taken by an earlier one. Caught by hand.
- Proposal: give the next free number in the output of `check contract --listed`.

### F6 · 🪶 Minor · `contract confirm` prints the whole manifest

- Seen: confirming 6 rules printed all 69.
- Proposal: print only the rules confirmed, with "new" or "changed".

### F7 · 💡 Suggestion · A one-word approval says little about what was read

- Seen: the rule of F2 was approved three times with `ok`, inside tables of about ten rows.
- Proposal: at a checkpoint, put first the one row most likely to be wrong, with its reason.
- Limit: an impression drawn from a single case, not a measure.

### F8 · 💡 Suggestion · Most acceptance tests never failed

- Seen: 48 test commits are marked green on arrival, 29 red. One slice's code often satisfies the next
  rule before its test exists.
- Proposal: `sdd-tests` asks that a test green on arrival be seen failing once, by breaking the code it
  covers, and notes it on the tracking page.
- Limit: not measured here: how many of the 48 would miss a real fault.

## Suggested order

F1 is a wording change. F2 prevents the costliest defect. F4 saves the most work. F3 needs a decision
on the method first.
