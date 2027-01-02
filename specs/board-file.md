# Board file

Intent: As someone who designs a board, I want its complete file, made from my KiCad project or my ForgED netlist and from the text I write next to it, so that others understand the board, review it and assemble it without opening the drawing tool.
Projection: adding the drawn schematic, then the board layout (PCB), then review comments and questions put to an AI.
MVP intent (V5): I open `pic_programmer`, or the 5 V supply exported from ForgED, and get a PDF: a cover, one page per level, the components by block, and the checks. The drawn schematic, the PCB, prices and stocks, comments, AI and Flux files are left out.

## Case: print the board level for a design review

An electronics engineer prepares the design review of `pic_programmer`. She opens its board level, 7
blocks and 4 boxes outside the board, saves it as a PDF, prints it and puts it on the table. Her
colleagues only have the sheet: they cannot click or zoom. On the drawing, the link between "Serial
port" and "Level buffers" reads `VPP_ON, PC-DATA-OUT, PC-CLOCK-OUT +1`; the list after it also gives
`PC-DATA-IN`. On A4 the smallest text of this level is 4.7 points high, on A3 it is 7.2 points: the
tool says so, and she may still keep A4. Her screen is in the dark theme, "Serial port" is selected
and `PC-DATA-OUT` is set to 1 in the simulation: none of it shows on the sheet.

| Rule | Priority |
|---|---|
| REQ-DOC-g7kg After the drawing of a level, the PDF lists each link of that level with all its signals, without "+N", then each supply rail with its source and the blocks it reaches. | M V5 |
| REQ-DOC-1bt8 Before the PDF of a level is made, the tool gives the size of the smallest text on the chosen paper; under 6 points it says the text is small and gives the size on A3, and when that is under 6 points too, it advises larger blocks; the user can keep their choice. | S V5 |
| REQ-DOC-scnx The page of a level shows that level only: no button, no panel, no selection and no simulation state. | M V5 |
| REQ-DOC-ee89 The PDF is on a light background, whatever the theme of the screen. | M V5 |
| [REQ-VUE-q33v] | |
| [REQ-VUE-56e0] | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-f0mg] | |

## Case: send the whole board as one PDF

An electronics engineer sends `pic_programmer` to a colleague who does not know the board. She makes
one PDF. He first reads what the board is, then goes from the most general to the most detailed: the
cover, the board and its outside (1 block, 4 boxes outside) with the list of its links, then the board
level (7 blocks) with the list of its links. `pic_sockets` has no block inside: it gets no page, and
the list of pages says "pic_sockets: no blocks inside, no page".

| Rule | Priority |
|---|---|
| REQ-DOC-k9v7 One PDF holds, in this order, the cover, the checks page, the levels of the board from the highest down, each level followed by its own sub-levels, the lists by block, then the parts to order. | M V5 |
| REQ-DOC-385g The cover gives the title, the revision, the date and the company of the KiCad title block, the sentence of the blocks text that says what the board is for, the number of components, and the list of pages; with no company in the title block, it has no company line and no warning. | M V5 |
| REQ-DOC-r1w2 A level with no block inside, and the highest level when nothing is drawn outside the board, have no page; the list of pages names each of them with the reason. | S V5 |
| REQ-DOC-cmff Each page carries its number and the total number of pages, for example "4 / 5". | M V5 |
| [REQ-VUE-vf46] | |
| [REQ-VUE-1kz3] | |
| [REQ-DOC-g7kg] | |

## Case: order the parts of a board

A technician orders the parts of `pic_programmer`: 56 parts, in 36 lines. He reads the components page
of the PDF, then opens the same list in a spreadsheet to fill his basket. `R1` to `R7`, all `10K`, are
one line of 7. `R8` and `RV1` are both `1K`, but `RV1` is a potentiometer with another footprint: two
lines. `C4` has the value `0` and `R10` the value `5,1K`: both are copied as they are. Under the list
he reads "Not to order: JP1, P101 to P106 (excluded from the BOM in KiCad)".

| Rule | Priority |
|---|---|
| REQ-DOC-chdn The components page has one line per pair of value and footprint, with the quantity, the references, the value and the footprint. | M V5 |
| REQ-DOC-5g1v A part excluded from the BOM in KiCad, or marked "Do not populate", has no line in the list of parts to order; it is named under the list with the reason. | M V5 |
| REQ-DOC-wgqf The list gives each value as it is written in KiCad, with no correction and no grouping of close values. | M V5 |
| REQ-DOC-zbb7 The same list can be saved as a CSV file, with the same lines and the same columns; a value that holds a comma stays in one column. | C V5 |
| [REQ-VUE-ra4a] | |

## Case: order the parts of a board where a sheet is excluded

A technician orders the parts of `complex_hierarchy`, a board that uses the same amplifier sheet twice. The
author marked the copy `ampli_ht_vertical` "Do not populate": its 29 parts must not be ordered. She reads 39
parts instead of 68, with one `LM358N`, `U301`, instead of two. Under the list she reads "Not to order:", the 29
references, `U201` among them, then "(Do not populate)". The cover still gives 68 components, and `U201` keeps its
line in the list of its block. When the excluded sheet holds another sheet, the parts of that one are not ordered either.
When one half of `U201` is drawn in the excluded sheet and the other half in the root sheet, `U201` is still to order.

| Rule | Priority |
|---|---|
| REQ-DOC-djpk A component placed in a sub-sheet excluded from the BOM in KiCad is not to order, as if it were excluded itself. | M V5 |
| REQ-DOC-0142 A component drawn in several sheets is not to order because of them only when all its sheets are excluded or marked "Do not populate". | S V5 |
| [REQ-VUE-ypht] | |
| [REQ-DOC-5g1v] | |
| [REQ-DOC-3281] | |

Source: measured with kicad-cli 10.0.9 on copies of `complex_hierarchy`, 2027-01-01: the mark holds for one use of the sheet, a sheet inside inherits it, and the BOM leaves out a component of several units only when all its units are excluded.

## Case: order the parts of a board where an area is excluded

A technician orders the parts of `complex_hierarchy`, which uses the same amplifier sheet twice. In that sheet
the author drew an area marked "Do not populate" around one diode: `D201` in the first use, `D301` in the second. She
reads 66 parts instead of 68, and "Not to order: D201, D301 (Do not populate)" under the list; both diodes keep their line
in the list of their block. An area that cuts the edge of `D201` excludes it too; an area that only touches its value
text, "1N4148", does not. In the root sheet, an area around `C104`, `D101` and the frame of a sub-sheet excludes `C104` and
`D101`, not the parts of the sub-sheet. With one of the two halves of `U201` in an area, `U201` is still to order; with both
halves in areas, `U201` and `U301` are not.

| Rule | Priority |
|---|---|
| REQ-DOC-ge7m A component located in an area excluded from the BOM in KiCad is not to order, as if it were excluded itself. | M V5 |
| REQ-DOC-rjvj A component is located in an area as soon as the area touches its drawing or its pins; its texts do not count. | M V5 |
| REQ-DOC-h8sg A component drawn in several parts is not to order because of areas only when all its parts are located in such areas. | S V5 |
| [REQ-VUE-61ha] | |
| [REQ-DOC-5g1v] | |
| [REQ-DOC-3281] | |

Source: measured with kicad-cli 10.0.9 on copies of `complex_hierarchy`, 2027-01-01. One difference is wanted: KiCad also counts the visible texts of a component, so an area that only touches a text excludes the component there and not here.

## Case: assemble one block of a board

A technician received the parts of `pic_programmer`. She assembles the board block by block and starts
with "5 V supply", to check the 5 V before she solders the rest. She puts the list of that block next
to the board: 7 lines, from `C1` to `U3`. In the list of "VCC_PIC switch", the line of `JP1` reads
"not to order: excluded from the BOM in KiCad", so she does not look for a missing part. The 7 lists
hold 57 components, the number the cover gives.

| Rule | Priority |
|---|---|
| REQ-DOC-vtjt Each block that holds no other block has its list, with its name, its role and one line per component (reference, value, footprint), in the natural order of the references. | M V5 |
| REQ-DOC-khpb Each component of the board is in one list and only one; the components that are in no block are under "To place". | M V5 |
| REQ-DOC-3281 A component that is not to order keeps its line in the list of its block, with the reason. | S V5 |
| REQ-DOC-3frp The list of a block is not cut between two pages when it fits on one. | C V5 |
| [REQ-DOC-5g1v] | |

## Case: read the checks on a black and white print

A reviewer gets `pic_programmer` printed in black and white. He wants to know what the tool checked,
what is wrong, and where to look. The checks page gives one warning, "Different title block" on
`pic_sockets`, page 4, then one information, "No power" on "Serial port", page 4, then "2 checks found
nothing: Unconnected, Unconnected pin". On the file of `sonde xilinx`, the same page says that nothing
tells where `VCC` comes from, and names the 5 blocks that use it.

| Rule | Priority |
|---|---|
| REQ-DOC-amkn The PDF has a checks page with one line per point found, with its level written as a word, "Warning" or "Information"; the warnings come first. | M V5 |
| REQ-DOC-ty4n When a point is about a block, its line gives the number of the page where that block is drawn. | S V5 |
| REQ-DOC-cvn4 The checks page lists each supply whose source is unknown, with the blocks that use it. | S V5 |
| REQ-DOC-m4pq The legend of a level is printed under its drawing. | S V5 |
| [REQ-VUE-fmfg] | |
| [REQ-VUE-ed3b] | |
| [REQ-VUE-radn] | |
| [REQ-VUE-x6z3] | |

## Case: make the file of a board drawn in ForgED

The author draws "Regulated 5 V supply" in ForgED, exports its netlist, then makes its file. The
netlist holds the name of the schematic and 4 components, `B1` 9 V, `C1` 330 nF, `C2` 100 nF and `U1`
7805; it holds no title, no revision, no date and no footprint. The cover reads "Regulated 5 V supply",
then "Revision not set in the netlist" and "Date not set in the netlist". In the list of parts, the
line of `C1` reads "330 nF", then "No footprint": nobody can tell yet which capacitor to order.

| Rule | Priority |
|---|---|
| REQ-DOC-s8zn When a netlist opened on its own has no title, the PDF takes as its title the name of the schematic the netlist holds; when that name is a file path, only the file name without its extension. | M V5 |
| REQ-DOC-863t For a netlist opened on its own, the PDF says a missing revision or date with "Revision not set in the netlist" and "Date not set in the netlist", and never names KiCad. | S V5 |
| REQ-DOC-7bs9 In the list of parts, a line whose components have no footprint reads "No footprint". | S V5 |
| [REQ-DOC-385g] | |
| [REQ-DOC-chdn] | |

## Case: make a file with missing roles, or sheets that disagree on the revision

The author sends two files to a reviewer who has no KiCad. `sonde xilinx`, opened for the first time,
says neither what the board is for nor what its 6 blocks do: the cover reads "Purpose not written", and
the checks page "Role not written: 6 blocks", then their names. `pic_programmer` is at revision 2, dated
05 jan 2014, but its sheet `pic_sockets` is at revision 3, dated Sun 22 Mar 2015: the cover says so
under the revision, so that the reviewer does not take the whole board for revision 2.

| Rule | Priority |
|---|---|
| REQ-DOC-7pvv The checks page has one line "Information" that counts and names the blocks without a role; "To place" is not counted. | S V5 |
| REQ-DOC-6szh When no sentence says what the board is for, the cover reads "Purpose not written" in its place. | S V5 |
| REQ-DOC-34b0 Under the revision, the cover names each sheet whose revision or date differs from those of the root sheet, with its revision and its date; a sheet used several times is named once, with its blocks. | S V5 |
| REQ-DOC-2wh2 The PDF is made even when information is missing. | M V5 |
| [REQ-VUE-297k] | |
| [REQ-VUE-radn] | |
| [REQ-VUE-0kwf] | |

## Case: make the file again after the schematic changed

The author makes the file of `ecc83-pp` and sends it to the workshop. He changes the schematic into
`ecc83-pp_v2`, still at revision 0.1 dated Sat 21 Mar 2015, and makes the file again. `C2`, 680 nF, was a
disc capacitor and is now an axial one; `U1` has another footprint. The two covers show the same
revision: the content code of each page tells the two files apart, and the second cover reads "Changed
since the file of 2027-01-01, revision still 0.1". The first file made at a revision is the reference, for
everyone who works in the project; it is replaced when the revision changes in KiCad. That first file says
nothing. A board with no revision is compared with the first file made without one.

| Rule | Priority |
|---|---|
| REQ-DOC-n00z Each page carries a short code computed from the content of the file, without its creation date and whatever the paper: the same content gives the same code on A4 and on A3. | C V5 |
| REQ-DOC-jx94 When a component was added or removed, or when the value, the footprint or the exclusion from the order of a component, or a connection, has changed since the first file made at the same revision, the cover says so, with the date of that first file and the revision. | C V5 |
| REQ-DOC-cceb The change marks "New", "Changed in the schematic", "Renumbered in the schematic" and "To re-read" are printed on the blocks, and listed as "Warning" on the checks page. | C V5 |
| [REQ-VUE-99vm] | |
| [REQ-VUE-a40w] | |
| [REQ-VUE-1vgf] | |
| [REQ-VUE-9020] | |

## Case: make the file of a logic circuit drawn in ForgED

The author makes the file of "Full adder", the ForgED example that adds two bits. Its netlist holds 10
components: the inputs `A`, `B` and `Cin` with the value `Input`, the outputs `S` and `Cout` with the
value `Output`, and 5 gates, `U1` to `U5`. The list of parts orders the 5 gates only, then reads "Not
parts: A, B, Cin (inputs), S, Cout (outputs)". The cover reads "5 components, 3 inputs, 2 outputs".

| Rule | Priority |
|---|---|
| REQ-DOC-fss3 In a netlist made by ForgED, a component whose value is `Input` or `Output` is not a part: it is named under the list of parts, with that reason. | C V5 |
| REQ-DOC-9mh1 The cover counts the inputs, the outputs and the sub-circuits of a ForgED netlist apart from its components. | C V5 |
| [REQ-DOC-3281] | |
| [REQ-DOC-7bs9] | |

## Case: compare two files of one board

The author saves the whole PDF of `ecc83-pp`, revision 0.1, and sends it to the workshop, then keeps
the same revision. He moves `R1` on the drawing without touching its connections: the next cover says
nothing. In `ecc83-pp_v2`, `C2` has another footprint, `P5` went from `MOUNTING_HOLE` to `CONN_1`, and
pins 1 and 2 of `P4` are swapped: each of these alone makes the cover say "Changed since the file of
2027-01-01, revision still 0.1". A list of parts saved as CSV on Monday is not the first file when the
whole PDF is saved on Tuesday: the reference is the one of Tuesday.

| Rule | Priority |
|---|---|
| REQ-DOC-k0b0 Only the PDF of the whole board, once saved, becomes the first file of a revision. | C V5 |
| [REQ-DOC-jx94] | |
| [REQ-DOC-n00z] | |
| [REQ-VUE-99vm] | |

## Case: order the parts of a board with sub-circuits

A technician orders the parts of "4-bit adder", drawn in ForgED. Its netlist holds 9 inputs, 5 outputs
and 4 sub-circuits, `FA0` to `FA3`, each one a "Full adder" of 5 gates drawn in another schematic. The 20
gates are not in the netlist. He reads "No part to order", then "Sub-circuits, whose parts are not in
this netlist: FA0 to FA3 (Full adder)", so he knows that something is left to buy. The cover reads "0
components, 9 inputs, 5 outputs, 4 sub-circuits". The list saved as CSV is named after the board and the
content code; the one of `ecc83-pp` also has its revision, 0.1.

| Rule | Priority |
|---|---|
| REQ-DOC-y6fr A component that a ForgED netlist marks as a sub-circuit is not a part: it is named under the list of parts, which says that its parts are not in this netlist. | W V5 |
| REQ-DOC-nnkc The name of the CSV file gives the board, the revision when there is one, and the content code. | C V5 |
| [REQ-DOC-9mh1] | |
| [REQ-DOC-fss3] | |
| [REQ-DOC-zbb7] | |

## Case: make the whole PDF

The author of `pic_programmer` makes the whole PDF on A4 for a reviewer, who reads the cover, the checks
page, the two levels, the lists by block, then the parts to order. The level of the board has 9 links and
3 supply rails to list: the list goes under the drawing when it fits there whole, otherwise on the next
page. Before the PDF is made, the tool says that the smallest text is 4.7 points high, on
`pic_programmer`, and 7.2 points on A3. `complex_hierarchy` has no link and 2 supply rails: its list
holds the 2 rails.

| Rule | Priority |
|---|---|
| REQ-DOC-tf1p The drawing of a level and its legend are on one page; its list goes under them when it fits there whole, otherwise it starts on the next page. | M V5 |
| REQ-DOC-0z87 The whole PDF has one paper size; before it is made, the tool gives the size of the smallest text of all its levels and names that level. | S V5 |
| [REQ-DOC-k9v7] | |
| [REQ-DOC-g7kg] | |
| [REQ-DOC-1bt8] | |
| [REQ-DOC-r1w2] | |
| [REQ-DOC-m4pq] | |
| [REQ-DOC-3frp] | |

## Case: a sheet used twice and split

`complex_hierarchy` uses the sheet `ampli_ht` twice, for `ampli_ht_vertical` and `ampli_ht_horizontal`.
The author splits it with a block "Low-pass filter" of 6 components, then makes the whole PDF. It holds 8
lists and 68 components: "ampli_ht_vertical › Low-pass filter" (6, `R201`, `C201`…), "ampli_ht_vertical ›
To place" (23), the same two for `ampli_ht_horizontal` (6, `R301`, `C301`…, and 23), and the 4 lists of the
board level, its own "To place" included. `ampli_ht_vertical` has no list of its own. Under the revision,
the cover names `ampli_ht` once, revision 1, with its two blocks; the board has no company, and the cover
says nothing about it. On screen, the board box of "Full adder" reads "5 components, 3 inputs, 2 outputs",
as its cover.

| Rule | Priority |
|---|---|
| REQ-DOC-3qp2 The title of the list of a block inside another block gives its path, for example "ampli_ht_vertical › Low-pass filter". | C V5 |
| [REQ-DOC-vtjt] | |
| [REQ-DOC-34b0] | |
| [REQ-DOC-385g] | |
| [REQ-DOC-khpb] | |
| [REQ-VUE-0kdr] | |
| [REQ-VUE-rd74] | |
| [REQ-VUE-bf2q] | |
