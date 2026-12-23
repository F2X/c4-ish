# Plan: V3

Spec: specs/vue.md
Demo review: a slice ends when its demo can be played in the product itself, not only in tests. Stop there and show it to the PM; the next slice starts after their reply.
Tests: each test reads what the user gets (the screen, the file, the command's output), never a function that only tests call.

Every demo is played on `complex_hierarchy` with the blocks text of the prototype, plus the lines the demo names.

## T1 · An assumption on a role

Demo: With `? role -VAA is about -5 V` under "Alimentation négative", the box shows that sentence followed by "? assumption" in a dashed frame, and still does at the next opening.
Depends on: none
Delivers: [REQ-VUE-3ajt], [REQ-VUE-0kwf], [REQ-VUE-478w]

## T2 · A feedback given by its name

Demo: With the line `feedback S_OUT+`, the details of each of the two amplifiers read "Inner signals: S_OUT+ ↩ feedback".
Depends on: none
Delivers: [REQ-VUE-qtn4], [REQ-VUE-kg1c], [REQ-VUE-cte4]

## T3 · A feedback link drawn dashed

Demo: With the amplifier sheet split into two blocks, the link between them is drawn dashed and reads "S_OUT+ ↩ feedback · signal".
Depends on: T2
Delivers: [REQ-VUE-tk8p]

## T4 · The mark follows the role everywhere

Demo: The mark "? assumption" stays after the "…" of a cut role, after the assumed sentence in the details, and after "Role: ▲ written" with "Show origin" on.
Depends on: T1
Delivers: [REQ-VUE-3x8d], [REQ-VUE-bd72], [REQ-VUE-0x36]

## T5 · An assumed supply and an assumed direction

Demo: With `? supplies HT` and `? connector P201 in`, the rail reads "HT · power · ? assumption" and the link from outside reads "PIEZO_IN · signal · in · ? assumption".
Depends on: T1
Delivers: [REQ-VUE-kbk7], [REQ-VUE-7ckd]

## T6 · An assumed purpose and an assumed outside name

Demo: With `? purpose` and `? outside P101 "Source haute tension"`, the purpose under the title and the name of the outside box are each followed by "? assumption".
Depends on: T1
Delivers: [REQ-VUE-xpvq], [REQ-VUE-q7jq]

## T7 · Assumptions on the first level

Demo: In the columns of the first level, the sentence of `P102` and the lines of `+12V` and `P202` each end with "? assumption".
Depends on: T5
Delivers: [REQ-VUE-bmrh], [REQ-VUE-r8xk]

## T8 · An assumption seen from above

Demo: With an assumed role in a block of the split amplifier sheet, the boxes of both amplifiers and the box of the board carry "? assumption inside".
Depends on: T1
Delivers: [REQ-VUE-f9wx]

## T9 · Lines that cannot apply

Demo: "Checks" shows "Assumption mark ignored on line 12" for `? block "Alimentation négative"` and "Not in the schematic: S_OUT" for `feedback S_OUT`.
Depends on: T1, T2
Delivers: [REQ-VUE-8658], [REQ-VUE-8crt]

## T10 · The legend

Demo: The legend shows the dashed stroke "feedback" and the mark "? assumption", each only on a level that draws one.
Depends on: T1, T3
Delivers: [REQ-VUE-8aw1]

## T11 · Rare feedback lines

Demo: `feedback VCC` gives "Not a signal: VCC" in "Checks", and `? feedback S_OUT+` reads "S_OUT+ ↩ feedback · ? assumption".
Depends on: T3
Delivers: [REQ-VUE-grrx], [REQ-VUE-dk4a], [REQ-VUE-p9dj]

## T12 · The mark on a category, a declared supply and a column text

Demo: `? category power`, `? power HT` and `? explain out "…"` each show "? assumption", next to the category pictogram, at the end of the rail's label and after the column text.
Depends on: T1, T7
Delivers: [REQ-VUE-83ff], [REQ-VUE-rmxn], [REQ-VUE-0n81]
