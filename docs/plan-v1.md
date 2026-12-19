# Plan: V1

Spec: specs/vue.md

## T1 · Open a project and see its sheet blocks

Demo: The engineer opens pic_programmer without KiCad and sees one block per sub-sheet and the blocks of its root-sheet components, each with its component count, and the path back up.
Depends on: none
Delivers: [REQ-VUE-0jvk], [REQ-VUE-0cx8], [REQ-VUE-anfm], [REQ-VUE-41ey], [REQ-VUE-d8dv], [REQ-VUE-vabx], [REQ-VUE-0dmc], [REQ-VUE-me43], [REQ-VUE-w5w7], [REQ-VUE-ex5f]

## T2 · See the links between blocks

Demo: The links between blocks carry the names of their signals and the count of unnamed signals, and each block lists the power nets it receives.
Depends on: T1
Delivers: [REQ-VUE-g46d], [REQ-VUE-dea6], [REQ-VUE-367c], [REQ-VUE-180t], [REQ-VUE-e5ca], [REQ-VUE-jgn6], [REQ-VUE-6dzb], [REQ-VUE-vcpb], [REQ-VUE-njcj], [REQ-VUE-aajx], [REQ-VUE-601h], [REQ-VUE-xqb1], [REQ-VUE-k2z4], [REQ-VUE-wtcj], [REQ-VUE-2m9t], [REQ-VUE-7vg5], [REQ-VUE-qned]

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
Delivers: [REQ-VUE-dhm0], [REQ-VUE-saz9], [REQ-VUE-x8qv], [REQ-VUE-vzy6], [REQ-VUE-296b], [REQ-VUE-ysd7], [REQ-VUE-296e], [REQ-VUE-wcq0], [REQ-VUE-ke63], [REQ-VUE-j9t0]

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
Delivers: [REQ-VUE-y6tz], [REQ-VUE-6c0s], [REQ-VUE-m08q]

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

## T21 · Read what the board and each block do

Demo: In complex_hierarchy, the purpose shows under the title, the box "5 V regulator" shows its role and the small line `U101 · 78L05`, and a block without a role shows "Role not written".
Depends on: T10
Delivers: [REQ-VUE-b8ch], [REQ-VUE-645q], [REQ-VUE-hh13], [REQ-VUE-297k], [REQ-VUE-64rp], [REQ-VUE-rcm5]

## T22 · Read the supplies as rails

Demo: In "Outside sub-sheets" of complex_hierarchy, one `VCC` rail leaves `U101 · 78L05` and reaches `U102 · ICL7660` and "Ungrouped".
Depends on: T2, T9
Delivers: [REQ-VUE-q88z], [REQ-VUE-kr0n], [REQ-VUE-ygs9], [REQ-VUE-etha]

## T23 · See which way a connector carries its signals

Demo: With `connector J1 in` in pic_programmer, the link of `J1 · DB9-FEMAL` to `U2 · 74HC125` has an arrowhead leaving `J1`.
Depends on: T2
Delivers: [REQ-VUE-w64q], [REQ-VUE-vfbx]

## T24 · Tell what kind of function a block is

Demo: With `category power` under the block of `U101`, its box shows "⚡ Power supply".
Depends on: T21
Delivers: [REQ-VUE-1b37], [REQ-VUE-tjs1]

## T25 · Open the inside of an amplifier

Demo: A block "Low-pass filter" written once with `R201` to `C203` opens in both amplifiers of complex_hierarchy, the horizontal one with `R301` to `C303`.
Depends on: T5, T10
Delivers: [REQ-VUE-bf2q], [REQ-VUE-43pv]

## T26 · Read the exchanges of a level

Demo: Under the root diagram of complex_hierarchy, a table lists the links, then the rail `-VAA`.
Depends on: T22
Delivers: [REQ-VUE-wxd9]

## T27 · Be told a description line is mistyped

Demo: A second `purpose`, `category filter`, a second `category`, an empty `purpose` or a `category` on an empty block each give their warning, and two `role` lines read as one role.
Depends on: T21, T24
Delivers: [REQ-VUE-h7fd], [REQ-VUE-pnnh], [REQ-VUE-fs5h], [REQ-VUE-9jv5], [REQ-VUE-9pah], [REQ-VUE-mqna]

## T28 · Describe a sheet and its split

Demo: `category signal` shows under `ampli_ht_vertical`, and the category of "Low-pass filter" also shows in `ampli_ht_horizontal`.
Depends on: T24, T25
Delivers: [REQ-VUE-zv4b], [REQ-VUE-a2t8]

## T29 · Be told a split is mistyped

Demo: `R302` in a split written with `R2xx` references gives "Other use of the sheet".
Depends on: T25
Delivers: [REQ-VUE-q4mf], [REQ-VUE-rr36]

## T30 · See a direction at every level

Demo: `connector P201 in` gives an arrowhead from the root level, and two opposite directions on one link give "Directions disagree".
Depends on: T23, T25
Delivers: [REQ-VUE-s01v], [REQ-VUE-egqs], [REQ-VUE-wnq4], [REQ-VUE-55eb]

## T31 · See a rail that comes from another level

Demo: Inside the split `ampli_ht_vertical`, the rail `-VAA` enters from the edge, labelled "from U102 · ICL7660".
Depends on: T22, T25
Delivers: [REQ-VUE-y1bm]

## T32 · Read finished boxes

Demo: A role of 300 characters is cut after 80 with "…", and "Ungrouped" shows its first 3 references then "+N", without "Role not written".
Depends on: T21
Delivers: [REQ-VUE-vfpj], [REQ-VUE-51ef], [REQ-VUE-e3nk]

## T33 · Read a finished exchanges table

Demo: The rows come in natural order with "1 unnamed", and ecc83 shows "No exchange at this level".
Depends on: T26
Delivers: [REQ-VUE-ya6h], [REQ-VUE-3p6h], [REQ-VUE-0fya]

## T34 · Know where each detail line comes from

Demo: Selecting `U101`, each line of its details says "read from the schematic" or "written in the blocks text".
Depends on: T21
Delivers: [REQ-VUE-391a]

## T35 · Write a connector carrying both ways

Demo: `connector J1 both` in pic_programmer gives an arrowhead at each end of its links.
Depends on: T23
Delivers: [REQ-VUE-mn9p]

## T36 · Keep a stable purpose

Demo: A `purpose` written inside a block is still the board's, and it is never marked "To re-read".
Depends on: T21
Delivers: [REQ-VUE-c8vq], [REQ-VUE-nw0y]

## T37 · Read complete and ordered lists

Demo: The exchanges table has no row limit, and unnamed signals come by smallest reference, then pin.
Depends on: T26
Delivers: [REQ-VUE-6ed3], [REQ-VUE-ffnj]

## T38 · Spot what the tool drafted

Demo: The details of `U101`, still "Proposed", say "drafted by the tool".
Depends on: T34
Delivers: [REQ-VUE-ab79]

## T39 · See the board and its outside

Demo: complex_hierarchy, with its `connector` lines, opens on the board as one box surrounded by dashed outside boxes, each named and linked to it by its signals; selecting the board opens its blocks.
Depends on: T21, T23
Delivers: [REQ-VUE-0kdr], [REQ-VUE-gerw], [REQ-VUE-374g], [REQ-VUE-5pnh], [REQ-VUE-aqsf], [REQ-VUE-mqp5]

## T40 · Read what comes in, what the board makes, what goes out

Demo: Under the purpose of the board, the three columns list its inputs, the rails it makes and its outputs; on a project with no blocks text, each column says which line to write.
Depends on: T39
Delivers: [REQ-VUE-8txh], [REQ-VUE-gndm], [REQ-VUE-mcgv], [REQ-VUE-mcs4]

## T41 · Tell a category by its shape

Demo: Each block box takes the shape of its category, read by default (`U101` and `U102` as `power`) or written, and the legend explains each shape.
Depends on: T24
Delivers: [REQ-VUE-ptxt], [REQ-VUE-22kc], [REQ-VUE-9rwf], [REQ-VUE-e6f4], [REQ-VUE-x6z3], [REQ-VUE-f7y3], [REQ-VUE-s84r], [REQ-VUE-d3n5]

## T42 · Tell a rail from a signal by its stroke

Demo: In pic_programmer, `VCC` leaves `U3` as a thick stroke reading "power", with a dot at each branch, and the signals are thin strokes reading "signal".
Depends on: T26
Delivers: [REQ-VUE-4d8c], [REQ-VUE-6yzw], [REQ-VUE-jpn9]

## T43 · Read the diagram from top to bottom

Demo: With the blocks text of the prototype, the sources of rails sit on the top row, `P101` and `P102` above the board frame, the other outside boxes below it.
Depends on: T39, T42
Delivers: [REQ-VUE-efsf], [REQ-VUE-n3pn]

## T44 · Read the kind and the direction everywhere

Demo: The first-level exchanges table has a "Kind" column, each link reads its direction, rails carry their arrowheads and a link of unnamed signals is dotted.
Depends on: T39, T42
Delivers: [REQ-VUE-nr5f], [REQ-VUE-gxx9], [REQ-VUE-4j1x], [REQ-VUE-w85g], [REQ-VUE-rmez]

## T45 · See where each part of a box comes from

Demo: The switch "Show origin" adds "■ read", "▲ written" or "◇ drafted" to each part of the boxes and to the exchanges table.
Depends on: T39, T41
Delivers: [REQ-VUE-tct1], [REQ-VUE-6sbq], [REQ-VUE-62db], [REQ-VUE-ydww], [REQ-VUE-71q4]

## T46 · Read grouped columns

Demo: "PIEZO_OUT (P202, P302)" sits on one line, and a declared `+12V` moves under "What comes in".
Depends on: T40, T43
Delivers: [REQ-VUE-hra2], [REQ-VUE-j8zd], [REQ-VUE-0j82], [REQ-VUE-3z5m]

## T47 · Read what each connector carries

Demo: `J1` reads "PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT +1", `P2` reads "signal" with `VCC_PIC` among its signals, and a block made only of connectors is "interface".
Depends on: T39, T41
Delivers: [REQ-VUE-ebeg], [REQ-VUE-69wm], [REQ-VUE-dpm0], [REQ-VUE-t5pn]

## T48 · Keep a stable and whole diagram

Demo: Reordering the blocks text moves no box, and a large diagram scrolls without hiding any box.
Depends on: T43
Delivers: [REQ-VUE-8bmc], [REQ-VUE-9w0k], [REQ-VUE-7ah0], [REQ-VUE-st00]

## T49 · Be told about wrong outside and connector lines

Demo: A second `outside` line, an `outside` line with no direction, an unknown direction word, an empty name and a mounting hole each give their warning.
Depends on: T39
Delivers: [REQ-VUE-n18s], [REQ-VUE-r0at], [REQ-VUE-1mt4], [REQ-VUE-h6wn], [REQ-VUE-1wa6]

## T50 · Finishing touches

Demo: A rail between two sources runs along the top row, "Show origin" keeps its position across levels, and a link label never cuts a name.
Depends on: T43, T45
Delivers: [REQ-VUE-pd9z], [REQ-VUE-96td], [REQ-VUE-a9xa]

## T51 · Tell power from signal by colour too

Demo: In `complex_hierarchy`, the rail `HT` and its branch points are orange, the link `PIEZO_IN` is blue, and the link from "Alimentation 12 V" reads `12Vext` in bold with "power · in" under it.
Depends on: T42
Delivers: [REQ-VUE-hrba], [REQ-VUE-kjte], [REQ-VUE-a01t], [REQ-VUE-kb3y]

## T52 · Read a box from its top left corner

Demo: The box of "Régulateur 5 V" reads "⚡ POWER SUPPLY", then its name in bold, then "U101 · 78L05" in a fixed-width font, and the box of `P102` starts with "┄ OUTSIDE THE BOARD", all left-aligned.
Depends on: T41, T43
Delivers: [REQ-VUE-1dzx], [REQ-VUE-nr1s]

## T53 · The board frame in dashes

Demo: The frame around the blocks of `complex_hierarchy` is dashed, its title centred at its top.
Depends on: T43
Delivers: [REQ-VUE-f2nw]

## T54 · Lines at right angles

Demo: In `complex_hierarchy`, `12Vext` falls straight down to "Entrée 12 V", and `HT` runs as one horizontal line between the two rows with an arrow down to each amplifier.
Depends on: T43, T50
Delivers: [REQ-VUE-mqms], [REQ-VUE-8s3e]

## T55 · Only the marks that say something

Demo: In `complex_hierarchy`, the page shows only the marks that say something: no branch point where a rail turns at its end, the frame titled with the board's name alone, folded tables of exchanges with their number of rows.
Depends on: T54
Delivers: [REQ-VUE-pjcx], [REQ-VUE-3gsm], [REQ-VUE-bxxs], [REQ-VUE-15yx], [REQ-VUE-ewvc], [REQ-VUE-n02v]

## T56 · Links clear of the blocks

Demo: the engineer opens `pic_programmer` with no blocks text and sees each link reach its two blocks only and each link label in full; with the blocks text of `docs/living-doc-gaps.md`, no label sits under `pic_sockets`.
Depends on: T55
Delivers: [REQ-VUE-te1g], [REQ-VUE-4mqp]

## T57 · Unnamed signals read by their pins

Demo: the engineer opens `pic_programmer` with the blocks text of `docs/living-doc-gaps.md` and reads `R8.1 – U2.3` on the link of "Level buffers" and "VPP switch" instead of "1 unnamed"; the non-regression suite opens the four projects of the test set as she does.
Depends on: T56
Delivers: none

It reopens the four reworded rules [REQ-VUE-dea6], [REQ-VUE-69wm], [REQ-VUE-ya6h] and [REQ-VUE-0j82], which stay delivered by their first slices.
