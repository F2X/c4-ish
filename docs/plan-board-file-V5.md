# Plan: V5

Spec: specs/board-file.md
Demo review: a slice ends when its demo can be played in the product itself, not only in tests. Stop there and show it to the PM; the next slice starts after their reply.
Tests: each test reads what the user gets (the screen, the file, the command's output), never a function that only tests call.

## T1 · The first PDF

Demo: On `pic_programmer`, a click on "Board file", then on "Make the PDF" with A4 or A3, gives a PDF of 3 pages: the cover, then its 2 levels.
Depends on: none
Delivers: [REQ-VUE-vf46], [REQ-VUE-q33v], [REQ-VUE-ksk5], [REQ-VUE-1kz3], [REQ-VUE-56e0], [REQ-DOC-385g], [REQ-DOC-cmff], [REQ-DOC-scnx], [REQ-DOC-ee89], [REQ-DOC-r1w2]

## T2 · Links and supplies

Demo: In the PDF of `pic_programmer`, the board level has its legend, then its 9 links with all their signals and its 3 supply rails.
Depends on: T1
Delivers: [REQ-DOC-g7kg], [REQ-DOC-tf1p], [REQ-DOC-m4pq]

## T3 · Components by block

Demo: In the PDF of `pic_programmer`, each of the 57 components is in the list of one block.
Depends on: T1
Delivers: [REQ-DOC-vtjt], [REQ-DOC-khpb], [REQ-DOC-3qp2], [REQ-DOC-3frp]

## T4 · The checks page

Demo: In the PDF of `pic_programmer`, a page after the cover lists the points found, warnings first.
Depends on: T1
Delivers: [REQ-DOC-amkn]

## T5 · The parts to order

Demo: The PDF of `pic_programmer` ends with the parts grouped by value and footprint, with `JP1` named apart.
Depends on: T3, T4
Delivers: [REQ-DOC-chdn], [REQ-DOC-5g1v], [REQ-DOC-wgqf], [REQ-DOC-k9v7], [REQ-DOC-3281]

## T6 · The file of a ForgED circuit

Demo: The netlist of the regulated 5 V supply gives a PDF with its name, that reads "Revision not set in the netlist" and "No footprint".
Depends on: T5
Delivers: [REQ-DOC-s8zn], [REQ-DOC-2wh2], [REQ-DOC-863t], [REQ-DOC-7bs9]

## T7 · An incomplete file

Demo: On `complex_hierarchy`, the cover reads "Revision not set in KiCad" and "Purpose not written", and names `ampli_ht` at revision 1.
Depends on: T4
Delivers: [REQ-DOC-6szh], [REQ-DOC-7pvv], [REQ-DOC-34b0], [REQ-VUE-gckg], [REQ-VUE-j9qf], [REQ-VUE-kzsf]

## T8 · Text too small

Demo: Before the PDF of `pic_programmer` is made, the tool gives its smallest text, 4.7 points on A4 and 7.2 points on A3.
Depends on: T1
Delivers: [REQ-DOC-1bt8], [REQ-DOC-0z87]

## T9 · A check read in black and white

Demo: In the PDF of `pic_programmer` printed without colour, each check about a block gives the page of that block.
Depends on: T4
Delivers: [REQ-DOC-ty4n], [REQ-DOC-cvn4], [REQ-VUE-fmfg]

## T10 · The parts as CSV

Demo: The list of parts of `pic_programmer` opens in a spreadsheet with `5,1K` in one column.
Depends on: T5
Delivers: [REQ-DOC-zbb7]

## T11 · The content code

Demo: The file of `pic_programmer` has the same code on A4 and on A3, and the name of its CSV file holds it.
Depends on: T10
Delivers: [REQ-DOC-n00z], [REQ-VUE-99vm], [REQ-DOC-nnkc]

## T12 · Changed since

Demo: On `ecc83-pp`, once the footprint of `C2` has changed, the cover reads "Changed since the file of" with the date of the first file.
Depends on: T5
Delivers: [REQ-DOC-jx94], [REQ-DOC-k0b0]

## T13 · The change marks

Demo: In the PDF, a block changed in the schematic carries its mark on the drawing and on the checks page.
Depends on: T4
Delivers: [REQ-DOC-cceb]

## T14 · Logic circuits

Demo: "Full adder" reads 5 components, 3 inputs and 2 outputs, on screen as on its cover.
Depends on: T6
Delivers: [REQ-DOC-fss3], [REQ-DOC-9mh1], [REQ-VUE-0kdr], [REQ-VUE-rd74]

## T15 · A sheet left out of the order

Demo: In the PDF of `complex_hierarchy` with one sheet marked "Do not populate", the parts to order count 39 parts and name the 29 others.
Depends on: T5
Delivers: [REQ-VUE-ypht], [REQ-DOC-djpk], [REQ-DOC-0142]

## T16 · An area left out of the order

Demo: In the PDF of `complex_hierarchy` with an area marked "Do not populate" around `D201`, the parts to order count 66 parts and name `D201` and `D301`.
Depends on: T15
Delivers: [REQ-VUE-61ha], [REQ-DOC-ge7m], [REQ-DOC-rjvj], [REQ-DOC-h8sg]
