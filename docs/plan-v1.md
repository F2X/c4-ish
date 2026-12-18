# Plan: V1

Spec: specs/vue.md

## T1 · Open a project and see its sheet blocks

Demo: The engineer opens pic_programmer without KiCad and sees one block per sub-sheet plus "Outside sub-sheets", each with its component count, and the path back up.
Depends on: none
Delivers: [REQ-VUE-0jvk], [REQ-VUE-0cx8], [REQ-VUE-anfm], [REQ-VUE-41ey], [REQ-VUE-d8dv], [REQ-VUE-vabx], [REQ-VUE-0dmc], [REQ-VUE-rcm5], [REQ-VUE-me43], [REQ-VUE-w5w7], [REQ-VUE-ex5f]

## T2 · See the links between blocks

Demo: The links between blocks carry the names of their signals and the count of unnamed signals, and each block lists the power nets it receives.
Depends on: T1
Delivers: [REQ-VUE-g46d], [REQ-VUE-dea6], [REQ-VUE-367c], [REQ-VUE-180t], [REQ-VUE-e5ca], [REQ-VUE-jgn6], [REQ-VUE-6dzb], [REQ-VUE-vcpb], [REQ-VUE-njcj], [REQ-VUE-aajx], [REQ-VUE-601h], [REQ-VUE-xqb1], [REQ-VUE-k2z4], [REQ-VUE-wtcj], [REQ-VUE-2m9t], [REQ-VUE-7vg5], [REQ-VUE-qned], [REQ-VUE-q88z], [REQ-VUE-kr0n]

## T3 · See reused sub-sheets and multi-unit parts

Demo: On complex_hierarchy, a sub-sheet used twice gives two blocks with the references of their copy, and a multi-unit component counts once.
Depends on: T2
Delivers: [REQ-VUE-5thg], [REQ-VUE-vw3m], [REQ-VUE-j4hy]

## T4 · Spot wiring oversights

Demo: The flag summary lists the wiring warnings in words, and says "none found" for a check that found nothing.
Depends on: T2
Delivers: [REQ-VUE-bftj], [REQ-VUE-es47], [REQ-VUE-we3m], [REQ-VUE-vjse], [REQ-VUE-exrx], [REQ-VUE-ra4a], [REQ-VUE-ke4h], [REQ-VUE-ge2v], [REQ-VUE-ttzp], [REQ-VUE-jb6x], [REQ-VUE-w79b], [REQ-VUE-jsxp], [REQ-VUE-ed3b]

## T5 · Receive a proposed grouping

Demo: pic_programmer opens on blocks marked "Proposed", with an "Ungrouped" block and its "Power only (3)" group.
Depends on: T2
Delivers: [REQ-VUE-dhm0], [REQ-VUE-saz9], [REQ-VUE-x8qv], [REQ-VUE-vzy6], [REQ-VUE-296b], [REQ-VUE-ysd7], [REQ-VUE-296e], [REQ-VUE-wcq0], [REQ-VUE-43pv], [REQ-VUE-ke63], [REQ-VUE-j9t0]

## T6 · Correct the blocks in the text

Demo: The engineer corrects the blocks in the blocks text and finds the corrections when the project is reopened.
Depends on: T5
Delivers: [REQ-VUE-rr3p], [REQ-VUE-ymes], [REQ-VUE-df84], [REQ-VUE-w3a8], [REQ-VUE-9k6v]

## T7 · See what the schematic changed

Demo: After the schematic changes, the new components are marked "New" and the blocks concerned "Changed in the schematic".
Depends on: T6
Delivers: [REQ-VUE-a40w], [REQ-VUE-1vgf]

## T8 · Read what the author wrote

Demo: The engineer opens pic_programmer and reads its title, and each note of the author on the block it describes or under "Sheet notes".
Depends on: T5
Delivers: [REQ-VUE-31mg], [REQ-VUE-0tmj], [REQ-VUE-0y5h], [REQ-VUE-m1cn], [REQ-VUE-15qt]

## T9 · Declare where a supply comes from

Demo: `VPP` goes from "Unknown source" to an arrow marked "Declared" once the engineer declares it on the block of `U4`.
Depends on: T6
Delivers: [REQ-VUE-ygs9], [REQ-VUE-y6tz], [REQ-VUE-6c0s], [REQ-VUE-etha], [REQ-VUE-m08q]

## T10 · Say what a block is for

Demo: The sentence the engineer wrote for a block is shown under its name, and is marked "To re-read" when the block changes in the schematic.
Depends on: T7
Delivers: [REQ-VUE-2v14], [REQ-VUE-q4tb], [REQ-VUE-9020]

## T11 · Warn about power only where it is needed

Demo: The block of the serial connector `J1` shows "No power" as an information and no longer as a warning.
Depends on: T4
Delivers: [REQ-VUE-s9nj]

## T12 · Be told about mistakes in the blocks text

Demo: A misspelt mark, an unknown reference such as `R99` and a component named in two blocks each give a warning, and the rest of the text still applies.
Depends on: T6
Delivers: [REQ-VUE-cjbn], [REQ-VUE-cqcv], [REQ-VUE-63gz]

## T13 · Keep a renumbered component in its block

Demo: After the author renumbers `R14` to `R23`, the component stays in the block the engineer chose, with a warning naming both references.
Depends on: T7, T12
Delivers: [REQ-VUE-nf7g], [REQ-VUE-yrcb], [REQ-VUE-8g3w]

## T14 · Count the board and see what is reused

Demo: complex_hierarchy shows 68 components next to its name, and its two `ampli_ht` blocks each say they are drawn from the same file.
Depends on: T3
Delivers: [REQ-VUE-rd74], [REQ-VUE-r431], [REQ-VUE-1h6w]

## T15 · Read a signal shared by many blocks

Demo: A signal shared by three blocks is drawn as one named point linked to each of them, and a level whose blocks share only power says so.
Depends on: T2
Delivers: [REQ-VUE-3eqh], [REQ-VUE-fanq], [REQ-VUE-yydd]

## T16 · Compare title blocks and quiet tool-made blocks

Demo: On pic_programmer, the flag summary says that `pic_sockets` carries revision 3 while the root sheet carries revision 2.
Depends on: T11
Delivers: [REQ-VUE-5fq4], [REQ-VUE-radn], [REQ-VUE-1e2d], [REQ-VUE-ng7v], [REQ-VUE-hyrv]

## T17 · Find the same view again

Demo: The engineer reopens an unchanged project and finds the same blocks in the same place.
Depends on: T7, T9
Delivers: [REQ-VUE-t608], [REQ-VUE-37mg], [REQ-VUE-kse7], [REQ-VUE-ztdt], [REQ-VUE-35yv], [REQ-VUE-7xp9], [REQ-VUE-fvax], [REQ-VUE-b1kp], [REQ-VUE-ygd3], [REQ-VUE-5s82], [REQ-VUE-gakw], [REQ-VUE-841f], [REQ-VUE-j70k], [REQ-VUE-zthj], [REQ-VUE-yqsr], [REQ-VUE-nyj8], [REQ-VUE-gjkk], [REQ-VUE-qjb2]

## T18 · Find where a supply comes from

Demo: Under "Unknown source", `+12V` of complex_hierarchy lists its 5 blocks with the line `supplies +12V`, and ecc83-pp lists its unnamed supply by its pins `C1` pin 1, `P3` pin 1 and `U1` pin 6.
Depends on: T9
Delivers: [REQ-VUE-3pya], [REQ-VUE-zjms]

## T19 · Read the signals that stay inside a block

Demo: The panel of `ampli_ht_vertical` in complex_hierarchy lists `PIEZO_IN`, `PIEZO_OUT`, `S_OUT+` and `Vpil_0_3,3V`.
Depends on: T2
Delivers: [REQ-VUE-hzpz]

## T20 · Be told a role was ignored

Demo: A role written on "Outside sub-sheets" in the blocks text of pic_programmer gives the warning "Role ignored".
Depends on: T10, T12
Delivers: [REQ-VUE-e9y8]
