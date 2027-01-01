# Visualization

Intent: As an electronics engineer, I want the functional-block architecture of an existing KiCad project, drafted from its design files and then completed and corrected by me, with the blocks and the interfaces between them kept as text I can read, edit and version alongside the design, and viewable without KiCad or any other CAD tool, so that the architecture I document for design verification stays faithful to the design as it evolves. Reproducing every schematic element is not a goal.
Projection: opening several KiCad projects together, supporting other types of projects, a view built from the board layout (PCB) rather than from the schematic, sharing the architecture as a static website that opens without the tool, exporting it as images or in other diagram formats, importing an architecture drawn in another diagram tool, letting AI assistants query it, and editing the blocks text with the view beside it through an extension for VS Code and for the editors that install extensions from Open VSX.
MVP intent (V1): An electronics engineer opens one of the KiCad projects of a fixed test set (the KiCad demos complex_hierarchy, ecc83 and pic_programmer) without having KiCad installed, sees its blocks, the links between them and its wiring warnings, corrects the blocks by editing the text by hand and finds their corrections when they reopen the project; when the schematic files of that project change, their corrections are kept and the blocks the change affects are pointed out to them. Correcting blocks with the mouse, any schematic structure absent from this set, several projects opened together and other types of projects are left out.
MVP intent (V2): Open a netlist on its own and see its blocks.
MVP intent (V3): An electronics engineer writes in the blocks text what the schematic cannot say, that a line is an assumption and that a signal is a feedback, and sees it in the view, on the three KiCad demos with the prototype's blocks text for complex_hierarchy. Changes to how a netlist is re-read, correcting blocks with the mouse and everything in the projection are left out.

## Reference rendering

The PM validated this design prototype as the target look on 2026-12-18. It is drawn by hand on
`complex_hierarchy`, in French; its texts are examples, not rules. A case that settles how the view
looks cites the capture it follows. Each capture is in `specs/assets/`.

| Capture | What it shows |
|---|---|
| ![What the board does](assets/proto-board-purpose.png) | The purpose of the board, then what comes in, what it makes, what goes out |
| ![Legend](assets/proto-legend.png) | One shape per category and one stroke per kind of link, each with its word and pictogram |
| ![Level 1](assets/proto-level-1-board-and-outside.png) | Level 1: the board as one box, and outside it one dashed box per connector, with its exchanges table |
| ![Level 2](assets/proto-level-2-functional-blocks.png) | Level 2: the functional blocks, the outside boxes above the board frame, rails drawn top to bottom |
| ![Level 2, origin shown](assets/proto-level-2-origin-shown.png) | The same level with the origin switch on: each line marked read, written or assumption |
| ![Block sheet](assets/proto-block-sheet.png) | The sheet of a box once clicked, with the origin of each piece of information |
| ![Level 3](assets/proto-level-3-inside-amplifier.png) | Level 3: the inside of one amplifier |
| ![Written text](assets/proto-written-text.png) | The blocks text an engineer would write to get this view |
| ![Read or written](assets/proto-read-or-written.png) | What the tool reads and what the engineer writes |

## Case: understand a small board at a glance

An electronics engineer receives the KiCad folder of a small board, without having KiCad installed.
The schematic fits on a single sheet. She wants to see the board's main functions
(power, microcontroller, sensor…) and how they talk to each other, without reading each
component one by one.

| Rule | Priority |
|---|---|
| REQ-VUE-0jvk The tool opens a KiCad project as received, without KiCad being installed. | M V1 · W V2 · W V3 |
| REQ-VUE-dhm0 For a single-sheet schematic, the view shows blocks, one per function of the board. | M V1 · W V2 · W V3 |
| REQ-VUE-me43 Each component of the schematic belongs to a single block, and none is forgotten. | M V1 · M V2 · W V3 |
| REQ-VUE-g46d A link connects two blocks when they share at least one net, and it carries the name of the signals that pass through it. | M V1 · M V2 · W V3 |
| REQ-VUE-rcm5 Each block lists its components when it is selected; their number is shown in its details, not in its box. | M V1 · M V2 · W V3 |
| [REQ-VUE-b1kp] | |
| REQ-VUE-yq2s On a single-sheet schematic, each group the author created in KiCad becomes a block, named after the group, or "Unnamed group" if it has no name. | W V1 · W V2 · W V3 |
| REQ-VUE-wb0h Components that are in no group form a separate block "To place". | W V1 · W V2 · W V3 |
| REQ-VUE-ngn8 A component that the file places in two groups that do not nest is put in "To place" and flagged "In several groups". | W V1 · W V2 · W V3 |
| REQ-VUE-saz9 On a single-sheet schematic where the author has created no group, the tool drafts blocks based on the connections, which the user corrects in the blocks text. | M V1 · M V2 · W V3 |
| REQ-VUE-j9t0 A block marked "Proposed" in the text is shown marked "Proposed"; the mark goes when the user removes it from the text. | M V1 · M V2 · W V3 |
| REQ-VUE-ymes The blocks text is read at each opening: the user's corrections are found again from one opening to the next. | M V1 · M V2 · W V3 |
| REQ-VUE-pccw A group that contains other groups becomes a block that opens onto one block per sub-group, like a sub-sheet. | W V1 · W V2 · W V3 |
| REQ-VUE-9pp9 In such a block, the components that are in none of its sub-groups form a separate block "Outside sub-groups". | W V1 · W V2 · W V3 |
| REQ-VUE-dea6 A net that links two blocks without a label placed by the author is an unnamed signal: the link shows each unnamed signal by the pins it connects, as component reference and pin number (`R8.1 – U2.3`), next to the names of the others. | M V1 · M V2 · W V3 |
| REQ-VUE-367c Selecting a link shows, for each unnamed signal, the pins it connects, by component reference and pin number. | M V1 · M V2 · W V3 |
| REQ-VUE-180t The tool never invents a name for a signal that the author has not named. | M V1 · M V2 · W V3 |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-r0jy] | |
| [REQ-VUE-0dmc] | |

## Case: drill down into a schematic spread over several sheets

An electronics engineer receives the KiCad folder of a board, without having KiCad installed.
The author organised the schematic in nested sheets: the root sheet shows one rectangle per
sub-sheet, each one named, and a sub-sheet can itself contain sub-sheets. She wants to
see the main functions of the board first, open one of them to see what it
contains, then go back up.

| Rule | Priority |
|---|---|
| REQ-VUE-d8dv When the schematic is spread over sub-sheets, each sub-sheet of the root sheet becomes a block, named as the author named it. | M V1 · M V2 · W V3 |
| REQ-VUE-r0jy Opening a block that contains sub-sheets shows a view of the same form, one block per sub-sheet: we go down one level. | W V1 · W V2 · W V3 |
| REQ-VUE-0dmc The view always shows where we are (for example `Board › Power supply`) and lets us go back up one level. | M V1 · M V2 · W V3 |
| REQ-VUE-vabx The blocks made of components placed on the root sheet, written or proposed, sit on the root level next to the sub-sheet blocks; the root level has no block "Outside sub-sheets". | M V1 · M V2 · W V3 |
| REQ-VUE-cvpj When the project has several root sheets, the top level of the view shows one block per root sheet, named as the author named it. | W V1 · W V2 · W V3 |
| REQ-VUE-g8m3 The rules about the root sheet hold for each of them. | W V1 · W V2 · W V3 |
| REQ-VUE-bsdg A block's number of components also counts those of all its sub-sheets. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-rcm5] | |

## Case: open a folder where a sub-sheet is missing

An electronics engineer receives the KiCad folder of a board, without having KiCad installed.
The schematic is organised in nested sheets, each sub-sheet being a separate file; on the
root sheet, each sub-sheet's rectangle carries its sheet pins, which name
the nets going in and out of it. The author forgot one of these files. She still
wants to see the board and know what is missing.

| Rule | Priority |
|---|---|
| REQ-VUE-dmdd If a sub-sheet is missing, the tool still opens the project and shows everything else. | W V1 · W V2 · W V3 |
| REQ-VUE-a44v The block of the missing sub-sheet appears, marked in plain words "Missing sub-sheet", with the name of the expected file. | W V1 · W V2 · W V3 |
| REQ-VUE-4g6v The links from this block to the others remain displayed, based on the sheet pins drawn on the root sheet. | W V1 · W V2 · W V3 |
| REQ-VUE-265b The missing block's number of components is displayed as "unknown", and the board's total is flagged incomplete. | W V1 · W V2 · W V3 |
| REQ-VUE-9agn On opening, a message lists the missing files. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |

## Case: spot wiring oversights

An electronics engineer must check a board before manufacturing, from the KiCad
folder and without having KiCad installed. The schematic is organised in nested sheets, and the author
marks power nets with power symbols (such as 3.3 V or ground).
She wants the view to show her what was forgotten, without rereading each component.

| Rule | Priority |
|---|---|
| REQ-VUE-e5ca A pin is connected when its net reaches at least one other pin, through wires, pins, labels or power symbols sharing its point. | M V1 · W V2 · W V3 |
| REQ-VUE-bftj A component none of whose pins is connected is flagged "Unconnected", on its block and in the block's list, unless the author marked all its pins as no connect. | M V1 · W V2 · W V3 |
| REQ-VUE-es47 A component only some of whose pins are connected, and another of whose pins is not connected without the author having marked it no connect, is flagged "Unconnected pin", with the number of pins concerned. | M V1 · W V2 · W V3 |
| REQ-VUE-we3m Mounting holes, logos and fiducials are not components: they are neither counted, nor listed, nor flagged "Unconnected". | M V1 · W V2 · W V3 |
| REQ-VUE-t608 Mounting holes and logos are not drawn in the view. | S V1 · W V2 · W V3 |
| REQ-VUE-ke4h A block whose content is known and into which no net marked as power by the author enters is flagged "No power". | M V1 · S V2 · W V3 |
| REQ-VUE-nq7r When no net of the board is marked as power, the "No power" check is not run: no block is flagged, and the flag summary says so in one line. | W V1 · W V2 · W V3 |
| REQ-VUE-w79b Each flag says in words what is wrong, never by colour alone. | M V1 · W V2 · W V3 |
| REQ-VUE-jsxp A summary lists all the flags of the board; choosing a line shows the block concerned. | M V1 · W V2 · W V3 |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-g46d] | |

## Case: see a product made of two boards connected by a cable

An electronics engineer receives a product made of two boards, without having KiCad installed.
Each board is a separate KiCad project; a cable connects a connector of one to a
connector of the other, and neither folder describes the cable itself. She wants to
see the whole product in a single view, what passes through the cable, then the detail of
each board.

| Rule | Priority |
|---|---|
| REQ-VUE-srac The tool opens several KiCad projects of the same product together, and the highest view shows one block per board, named after its project. | W V1 · W V2 · W V3 |
| REQ-VUE-4rek Opening a board's block shows the blocks of that board, as if it were opened alone. | W V1 · W V2 · W V3 |
| REQ-VUE-kzwv A link connects two boards when a cable plugs a connector of one into a connector of the other, and it carries the name of the signals that pass through the cable. | W V1 · W V2 · W V3 |
| REQ-VUE-j962 When the two boards name the same cable wire differently, the link shows both names. | W V1 · W V2 · W V3 |
| REQ-VUE-gve9 When the folders do not say which connector is plugged into which, the tool asks the user to indicate it. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-0dmc] | |

## Case: export the view for a design review report

An electronics engineer is preparing the design review of a board, without having KiCad
installed, and is writing a report to which she wants to attach the architecture view. In KiCad,
the author filled in the schematic's title block: project name, revision and date. She wants an
export that a reviewer understands without the tool, even printed.

| Rule | Priority |
|---|---|
| REQ-VUE-f0mg The displayed view can be exported as an image and as a PDF. | W V1 · W V2 · W V3 · W V5 |
| REQ-VUE-56e0 The export reproduces the displayed level, with the path (for example `Board › Power supply`) written as the title. | W V1 · W V2 · W V3 · S V5 |
| REQ-VUE-ksk5 The export carries the title block's title, the revision and the date entered by the author in KiCad, and the export date. | W V1 · W V2 · W V3 · M V5 |
| REQ-VUE-fmfg Flags remain legible in the export, including when printed in black and white. | W V1 · W V2 · W V3 · S V5 |
| REQ-VUE-vf46 A single PDF can contain all the levels of the board, one drawing per page, except the levels that [REQ-DOC-r1w2] leaves without a page. | W V1 · W V2 · W V3 · M V5 |
| [REQ-VUE-0dmc] | |
| [REQ-VUE-w79b] | |

## Case: open a folder that does not open at all

An electronics engineer chooses a folder in the tool, without having KiCad installed. A
KiCad project is made of a project file, the entry point, and a root sheet
from which the possible sub-sheets start. Here, nothing can be displayed: the folder contains
no KiCad project, or the root sheet is corrupted or cannot be found. She wants to understand
why and know what to do.

| Rule | Priority |
|---|---|
| REQ-VUE-p1ct When the project cannot be opened at all, the tool displays a full-page error message, in place of the view. | W V1 · W V2 · W V3 |
| REQ-VUE-k231 The message states the reason in plain words, and it changes depending on the case: no KiCad project, project in the old KiCad 4 or 5 format, corrupted root sheet, root sheet not found. | W V1 · W V2 · W V3 |
| REQ-VUE-y3jh The message names the folder or file at fault. | W V1 · W V2 · W V3 |
| REQ-VUE-ysfg The message says what to do next: choose another folder, or ask the author for the file again. | W V1 · W V2 · W V3 |
| REQ-VUE-4b6x When the root sheet is corrupted, no partial view is shown. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |

## Case: open a file saved by an unsupported KiCad version

An electronics engineer opens a board in the tool, without having KiCad installed. KiCad
changes its file format from one version to the next, and each file states the version
that saved it; the tool can only read a list of versions. The schematic is organised in
nested sheets, and one of the files comes from a version the tool does not read. She wants to
know what is refused, why, and which versions work.

| Rule | Priority |
|---|---|
| REQ-VUE-bbhn The tool displays the list of KiCad versions it can read. | W V1 · W V2 · W V3 |
| REQ-VUE-0cx8 The tool reads at least the files of the most recent KiCad version. | M V1 · W V2 · W V3 |
| REQ-VUE-ntmy A sub-sheet from an unsupported version is refused: its block is marked "Unsupported KiCad version" with the file name, and the rest of the board is displayed. | W V1 · W V2 · W V3 |
| REQ-VUE-1f7b When the root sheet comes from an unsupported version, the full-page error message gives that reason. | W V1 · W V2 · W V3 |
| REQ-VUE-j88k Each refusal due to version gives the version found and the supported versions. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-p1ct] | |
| [REQ-VUE-y3jh] | |

## Case: open a board with a file that is unreadable for lack of permissions

An electronics engineer opens a board from a shared folder, without having KiCad
installed. The schematic is organised in nested sheets, each sheet in its own file. All
the files are there, but one of them is protected by access permissions that do not
concern her: the tool sees it, but cannot read it. She wants to see what is readable, know what
is not, and know what to do.

| Rule | Priority |
|---|---|
| REQ-VUE-6bd9 A sub-sheet file that is present but unreadable is flagged as an error: its block is marked "Unreadable file" with the file name, and the rest of the board is displayed. | W V1 · W V2 · W V3 |
| REQ-VUE-ay3m The number of components of an unreadable block is displayed as "unknown", and the board's total is flagged incomplete. | W V1 · W V2 · W V3 |
| REQ-VUE-wj13 On opening, a message lists the unreadable files. | W V1 · W V2 · W V3 |
| REQ-VUE-tqh8 When the root sheet is unreadable, the full-page error message gives that reason. | W V1 · W V2 · W V3 |
| REQ-VUE-atn9 The message says that access to the file is denied and invites her to ask for access from the person who shared the folder. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-p1ct] | |
| [REQ-VUE-y3jh] | |

## Case: check the wiring of a board where a block has unknown content

Before manufacturing, an electronics engineer checks the wiring of a board without having
KiCad installed: the tool flags components connected to nothing and blocks into which no
power net enters. The schematic is organised in nested sheets, and a sub-sheet is missing
from the folder: of the corresponding block, only the sheet pins are known. She does not
want a false alarm on this block, but she wants to know that it was not checked.

| Rule | Priority |
|---|---|
| REQ-VUE-4rdp A block whose sub-sheet is missing is excluded from the "No power" and "Unconnected" checks. | W V1 · W V2 · W V3 |
| REQ-VUE-zx24 The same goes for an unreadable block or one from an unsupported KiCad version: any block with unknown content is excluded from the checks. | W V1 · W V2 · W V3 |
| REQ-VUE-3wck The flag summary lists each unchecked block, with the reason. | W V1 · W V2 · W V3 |
| [REQ-VUE-a44v] | |
| [REQ-VUE-4g6v] | |
| [REQ-VUE-jsxp] | |
| [REQ-VUE-ke4h] | |

## Case: see a board where two blocks reuse the same sub-sheet file

An electronics engineer opens a board that drives two identical motors, without having
KiCad installed. One motor's circuit is drawn once, in a sub-sheet
file, and the root sheet uses it twice, under two names. On the manufactured board,
each use has its own components, with their own references. She wants to see the board
as it is manufactured, and know that the two blocks are the same drawing.

| Rule | Priority |
|---|---|
| REQ-VUE-5thg When two sub-sheets point to the same file, each becomes a block with its own components. These components count in the board's total as many times as the file is used. | M V1 · W V2 · W V3 |
| REQ-VUE-vw3m In each block, the components carry the references of their copy. | M V1 · W V2 · W V3 |
| REQ-VUE-1h6w Each block indicates that it reuses a shared file, with the file name and the names of the other blocks that use it. | S V1 · W V2 · W V3 |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |

## Case: export the view of a board whose title block is incomplete

An electronics engineer is preparing a design review without having KiCad installed, and
exports the view for the report. The schematic's author left some fields of the
title block, the drawing's identification frame, empty: revision and date. She does not want the tool to
invent these values, and she wants the report to show that they are missing.

| Rule | Priority |
|---|---|
| REQ-VUE-gckg When the title block has no revision, the export writes nothing in its place and carries the warning "Revision not set in KiCad". | W V1 · W V2 · W V3 · S V5 |
| REQ-VUE-j9qf When the title block has no date, the export writes nothing in its place and carries the warning "Date not set in KiCad". | W V1 · W V2 · W V3 · S V5 |
| REQ-VUE-kzsf When the title block of a KiCad project has no title, the export writes nothing in its place and carries the warning "Title not set in KiCad". | W V1 · W V2 · W V3 · S V5 |
| REQ-VUE-5fq4 Each missing piece of title block information also appears in the view's flag summary. | C V1 · W V2 · W V3 |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-f0mg] | |
| [REQ-VUE-fmfg] | |
| [REQ-VUE-jsxp] | |

## Case: see a board whose sub-sheets have no name or share the same name

An electronics engineer opens a board without having KiCad installed. The schematic is organised in
nested sheets, and each sub-sheet becomes a block named as the author named it. But
two sub-sheets have the same name, and another has none. She wants to be able to tell
each block apart, and know that the names are a problem.

| Rule | Priority |
|---|---|
| REQ-VUE-qk4w A sub-sheet without a name becomes a block that carries its file name, marked "Unnamed in KiCad". | W V1 · W V2 · W V3 |
| REQ-VUE-k1nq When two sub-sheets of the same sheet have the same name, their two blocks are marked "Duplicate name" and each displays the name of their file. | W V1 · W V2 · W V3 |
| REQ-VUE-xzj6 These two flags appear in the view's flag summary. | W V1 · W V2 · W V3 |
| REQ-VUE-xhe5 In the path displayed at the top of the view, a block with no name or with a duplicate name is designated by its name followed by the name of its file. | W V1 · W V2 · W V3 |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-0dmc] | |
| [REQ-VUE-jsxp] | |

## Case: see a product where the user indicated the cable connection wrongly

An electronics engineer opens together the two boards of a product, connected by a cable,
without having KiCad installed. The folders do not say which connector is plugged into which:
she indicates it herself, and picks the wrong connector. She wants to be alerted to the mistake, without
the tool changing her choice for her.

| Rule | Priority |
|---|---|
| REQ-VUE-2gvj When the two connectors paired by the user do not have the same number of pins, the cable's link is marked "Different pin counts", with the number of pins of each. | W V1 · W V2 · W V3 |
| REQ-VUE-4g6q A connector's shield pin does not count in the pin count comparison. | W V1 · W V2 · W V3 |
| REQ-VUE-7efm When the cable carries a power net of one board onto the ground or onto another power net of the other board, the link is marked "Crossed power", with the name of both nets. | W V1 · W V2 · W V3 |
| REQ-VUE-q7s6 The user can confirm that two power nets with different names on the two boards are the same supply; the link is then no longer marked "Crossed power", and her choice is remembered with the pairing. | W V1 · W V2 · W V3 |
| REQ-VUE-s3w4 The tool never corrects on its own the pairing indicated by the user, but may propose one. | W V1 · W V2 · W V3 |
| REQ-VUE-4d3m The user can change at any time the pairing she indicated. | W V1 · W V2 · W V3 |
| REQ-VUE-g9jt These flags appear in the view's flag summary. | W V1 · W V2 · W V3 |
| [REQ-VUE-gve9] | |
| [REQ-VUE-kzwv] | |
| [REQ-VUE-j962] | |
| [REQ-VUE-jsxp] | |

## Case: see a board whose blocks are connected without a drawn wire

An electronics engineer opens a board without having KiCad installed. The author drew no
wires for power: in each block they placed power symbols of the same
name, and they connected a reset signal through a global label. For KiCad, these
elements of the same name form a single net. She wants to see these connections without the view being
drowned under power links.

| Rule | Priority |
|---|---|
| REQ-VUE-aajx Two blocks also share a net when they each carry a power symbol not marked local, or a global label, of the same name, even without a wire drawn between them. | M V1 · W V2 · W V3 |
| REQ-VUE-xqb1 Ground is never drawn between blocks, and power nets are not drawn as signal links: each block displays the list of power nets it receives. | M V1 · W V2 · W V3 |
| REQ-VUE-k2z4 A power symbol placed in a block counts as a power net entering that block. | M V1 · W V2 · W V3 |
| REQ-VUE-37mg A block that receives a power net is never flagged because no block produces it. | S V1 · W V2 · W V3 |
| REQ-VUE-gsx5 Two nets whose names differ only by case are two different nets: "SDA" and "sda" do not connect two blocks. | W V1 · W V2 · W V3 |
| REQ-VUE-601h On a single-sheet schematic, local labels of the same name also connect the blocks to each other. On different sheets, they do not connect them. | M V1 · W V2 · W V3 |
| REQ-VUE-a5qe An invisible power pin connects the component to the power net of the same name, and counts as a power net entering its block. | W V1 · W V2 · W V3 |
| REQ-VUE-ejb5 A label or a symbol whose connection point shares no point with a wire or a pin connects nothing. | W V1 · W V2 · W V3 |
| REQ-VUE-86c2 When two nets differ only by case, they are flagged "Similar names" in the flag summary. | W V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |
| [REQ-VUE-ke4h] | |


## Case: see which block supplies the others

An electronics engineer opens the KiCad demo `pic_programmer` without a blocks text and opens the block
"Outside sub-sheets". The regulator `U3` (7805) produces `VCC`: its output pin is marked as a power
output in its symbol. The blocks of `U2`, `U4` and `D9` receive `VCC`. The converter `U4` (LT1373)
produces `VPP`, but its symbol does not mark its output pin as a power output. She wants to see which
block supplies the others.

| Rule | Priority |
|---|---|
| REQ-VUE-q88z When a pin marked as a power output in a component's symbol drives a power net, the block of that component is drawn as the source of a rail labelled with the net's name, which reaches each block of the same level that receives it. | M V1 · S V2 · W V3 |
| REQ-VUE-kr0n A power net that no pin marked as a power output drives, and that no block declares as its supply, has no rail; it stays in the list of power nets of each block that receives it. | M V1 · S V2 · W V3 |
| [REQ-VUE-xqb1] | |
| [REQ-VUE-37mg] | |
## Case: count the components of a board that also carries symbols with no component role

An electronics engineer opens a board without having KiCad installed. A block announces more
items than it has real components: the author placed power symbols there, which
are only net labels. The board also carries test points and fiducials
for the pick-and-place machine. She wants the number of components to match what
will be mounted on the board.

| Rule | Priority |
|---|---|
| REQ-VUE-w5w7 A symbol whose reference starts with "#" (power symbol, power flag) is not a component: it is neither counted, nor listed, nor flagged. | M V1 · W V2 · W V3 |
| REQ-VUE-0dc6 A symbol marked "Exclude from board" in KiCad is not a component: it is neither counted, nor listed, nor flagged. | W V1 · W V2 · W V3 |
| REQ-VUE-040m A test point that is only a pad of the printed circuit board, with no mounted part, is neither counted nor listed. | W V1 · W V2 · W V3 |
| REQ-VUE-q00t A test point that is a mounted part (pin, loop) is counted and listed as a component. | W V1 · W V2 · W V3 |
| REQ-VUE-hhcy A test point that is a mounted part (pin, loop) is subject to the "Unconnected" check; a pad is not. | W V1 · W V2 · W V3 |
| REQ-VUE-v5ya A test point whose footprint is not set is counted, and flagged "Test point without footprint" in the flag summary. | W V1 · W V2 · W V3 |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bftj] | |
| [REQ-VUE-jsxp] | |

## Case: see a board where a component has its units spread over several blocks

An electronics engineer opens a board without having KiCad installed. An integrated circuit
groups several functions in a single package, and the author drew each of its
units on a different sub-sheet. On the manufactured board, there is only one chip.
She wants the component count to reflect the board, and to know where each unit is.

| Rule | Priority |
|---|---|
| REQ-VUE-r431 A component whose units are spread over several blocks counts only once, in the board's total as well as in that of any block that contains several of its units. | S V1 · W V2 · W V3 |
| REQ-VUE-5rrq This component belongs to the block that contains its lowest-numbered unit. | W V1 · W V2 · W V3 |
| REQ-VUE-02j8 The other blocks where one of its units appears list it with the note "Unit of <reference>, counted in <block>", without counting it. | W V1 · W V2 · W V3 |
| REQ-VUE-kckm Sharing a component does not create a link between two blocks. | W V1 · W V2 · W V3 |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |
| [REQ-VUE-g46d] | |

## Case: export a board whose sheets do not have the same title block

An electronics engineer exports a board's view for a design review, without
having KiCad installed. In KiCad, each sheet has its own title block: the author updated
the revision and date of the root sheet, but not those of a sub-sheet. She wants to know
which revision the export carries, and be alerted to the discrepancy.

| Rule | Priority |
|---|---|
| REQ-VUE-1kz3 The export's title block title, revision and date come from the title block of the board's root sheet, whatever level is exported. | W V1 · W V2 · W V3 · M V5 |
| REQ-VUE-radn When a sub-sheet has a revision or a date different from those of the root sheet, it is flagged "Different title block" in the flag summary, with both values. | C V1 · W V2 · W V3 |
| REQ-VUE-rmkr For a multi-board product, the export of the highest view carries the name, revision and date of each board. | W V1 · W V2 · W V3 |
| REQ-VUE-1e2d A sub-sheet whose file serves several blocks is flagged "Different title block" only once, with the list of those blocks. | C V1 · W V2 · W V3 |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-56e0] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-jsxp] | |

## Case: see a product whose cable pairing was proposed by the tool without being confirmed

An electronics engineer opens together the two boards of a product, connected by a cable,
without having KiCad installed. The folders do not say which connector is plugged into which:
the tool asks her and suggests an answer. In a hurry, she closes the question without confirming,
then exports the view. She does not want the suggestion to pass for an established fact.

| Rule | Priority |
|---|---|
| REQ-VUE-1yy0 When the tool asks which connector is plugged into which, it can present a proposed pairing, which the user confirms or changes. | W V1 · W V2 · W V3 |
| REQ-VUE-bsvd As long as it is not confirmed, a proposed pairing is drawn marked "Proposed", distinct from a confirmed pairing. | W V1 · W V2 · W V3 |
| REQ-VUE-htvy The tool never proposes a pairing that would be flagged "Crossed power". | W V1 · W V2 · W V3 |
| REQ-VUE-2atr The export of a view that contains an unconfirmed pairing shows it with the note "Proposed, not confirmed". | W V1 · W V2 · W V3 |
| REQ-VUE-kdt2 The tool only proposes a pairing between two connectors with the same number of pins that have at least one signal name in common. | W V1 · W V2 · W V3 |
| [REQ-VUE-gve9] | |
| [REQ-VUE-s3w4] | |
| [REQ-VUE-4d3m] | |
| [REQ-VUE-kzwv] | |

## Case: see a product whose cable connection nobody has indicated

An electronics engineer opens together the two boards of a product, without having KiCad
installed. The folders do not say which connector of the cable is plugged into which, and
the tool has no answer to suggest. She does not know the answer and closes the question.
She still wants to see and export both boards, without the gap going unnoticed.

| Rule | Priority |
|---|---|
| REQ-VUE-zaey When the user closes the pairing question without answering and the tool proposed nothing, the boards are displayed without a cable link between them, with the note "Cable not specified". | W V1 · W V2 · W V3 |
| REQ-VUE-k9zq "Cable not specified" appears in the flag summary, and choosing that line asks the pairing question again. | W V1 · W V2 · W V3 |
| REQ-VUE-h9nv The export of a view where the cable is not specified carries the note "Cable not specified". | W V1 · W V2 · W V3 |
| [REQ-VUE-gve9] | |
| [REQ-VUE-1yy0] | |
| [REQ-VUE-4rek] | |
| [REQ-VUE-jsxp] | |

## Case: reopen a product whose cable connection has already been indicated

An electronics engineer opened together the two boards of a product, without having KiCad
installed, and indicated which connector of the cable is plugged into which. She reopens the product
on the following days, while the author keeps modifying their boards, then passes it on to
a colleague. The KiCad folders belong to the author: she must not modify them.

| Rule | Priority |
|---|---|
| REQ-VUE-ex5f The tool never modifies the KiCad files of the projects it opens; in a project folder, it writes only the blocks text and a state folder of its own. | M V1 · S V2 · W V3 |
| REQ-VUE-k78p The tool remembers, from one opening to the next, the projects opened together and the confirmed cable pairings. | W V1 · W V2 · W V3 |
| REQ-VUE-r619 A pairing proposed by the tool and never confirmed is not remembered. | W V1 · W V2 · W V3 |
| REQ-VUE-qtq6 When a project has changed since (connector gone, different pin count), the remembered pairing is kept and flagged "Pairing to review". | W V1 · W V2 · W V3 |
| REQ-VUE-8b95 The user can save the projects opened together and their pairing in a separate file, and pass it on to a colleague who gets the same view. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-4d3m] | |

## Case: open a board where a sub-sheet file is corrupted

An electronics engineer receives the folder of a board and opens it without having KiCad
installed. The schematic is organised in nested sheets. A sub-sheet's file is in
the folder, but it is corrupted: empty, cut off during transfer, or not a KiCad file. She
wants to see the rest of the board, know which file is the problem, and what to do.

| Rule | Priority |
|---|---|
| REQ-VUE-7zcm A sub-sheet file that is present but corrupted (empty, cut off, or not a KiCad file) is flagged as an error: its block is marked "Corrupted file" with the file name, and the rest of the board is displayed. | W V1 · W V2 · W V3 |
| REQ-VUE-tv60 The number of components of a corrupted block is displayed as "unknown", and the board's total is flagged incomplete. | W V1 · W V2 · W V3 |
| REQ-VUE-26gt The opening message that lists unreadable files also lists corrupted files, each with its reason. | W V1 · W V2 · W V3 |
| REQ-VUE-56y5 For a corrupted file, the message invites her to ask the author for the file again. | W V1 · W V2 · W V3 |
| [REQ-VUE-zx24] | |
| [REQ-VUE-wj13] | |
| [REQ-VUE-4b6x] | |
| [REQ-VUE-0jvk] | |

## Case: see a block where only one of the sub-sheets is missing

An electronics engineer opens a board without having KiCad installed. The schematic is organised in
nested sheets over two levels: a block contains three sub-sheets, two of which are there and
one is missing from the folder. From the overview, without opening the block, she wants to know
whether it is complete and whether what is known has been checked.

| Rule | Priority |
|---|---|
| REQ-VUE-cp52 When a block contains a sub-sheet with unknown content, its number of components counts those that are known and is flagged incomplete. | W V1 · W V2 · W V3 |
| REQ-VUE-7cpe This block remains subject to the "No power" and "Unconnected" checks for its known content; only the sub-sheet with unknown content is excluded from them. | W V1 · W V2 · W V3 |
| REQ-VUE-8m37 This block carries, from the level above, the note of the number of its sub-sheets with unknown content. | W V1 · W V2 · W V3 |
| [REQ-VUE-bsdg] | |
| [REQ-VUE-265b] | |
| [REQ-VUE-zx24] | |
| [REQ-VUE-ke4h] | |

## Case: open a folder that contains several KiCad projects

An electronics engineer receives the folder of a board and opens it without having KiCad
installed. The author left two projects there, for example an old and a new version,
and nothing says which is the right one. She wants to look at the right version, and for her review
export to say which one she looked at.

| Rule | Priority |
|---|---|
| REQ-VUE-gjkk When the opened folder contains several KiCad projects, the tool asks the user which to open, listing them by file name. | S V1 · W V2 · W V3 |
| REQ-VUE-kse7 The tool never picks one on its own, even if only one is more recent. | S V1 · W V2 · W V3 |
| REQ-VUE-ztdt The view and its exports name the project file that was opened. | S V1 · W V2 · W V3 |
| REQ-VUE-jxts The user can then open the other projects of the folder together, if she wishes, like the boards of the same product. | W V1 · W V2 · W V3 |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-k231] | |

## Case: open a sub-sheet whose components the author has grouped

An electronics engineer opens a board spread over sub-sheets, without having KiCad installed.
The "Power supply" sub-sheet has no sub-sheet of its own, but the author created groups there
in KiCad, one per circuit that produces a voltage. She opens the "Power supply" block and wants to
see these building blocks rather than a flat list of its components.

| Rule | Priority |
|---|---|
| REQ-VUE-8mh4 Opening the block of a sub-sheet that has no sub-sheet, but where the author created groups, shows one block per group, named after the group, or "Unnamed group" if it has no name. | W V1 · W V2 · W V3 |
| REQ-VUE-yvxj In this block, the components that are in no group form a separate block "To place". | W V1 · W V2 · W V3 |
| REQ-VUE-43pv A sub-sheet with neither sub-sheet nor group opens onto other blocks only when the blocks text splits its sheet file: the tool does not propose a grouping there, and otherwise its component list is shown. | M V1 · W V2 · W V3 |
| [REQ-VUE-pccw] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |

## Case: open a sub-sheet that has sub-sheets and components placed directly on it

An electronics engineer opens a board spread over sub-sheets, without having KiCad installed.
The "Power supply" sub-sheet has two sub-sheets of its own, and the author also placed a few
components directly on it: the input connector, a fuse, capacitors. She opens
the "Power supply" block and wants to know where these components are.

| Rule | Priority |
|---|---|
| REQ-VUE-gjxq Opening the block of a sub-sheet that has sub-sheets also shows a block "Outside sub-sheets", with the components placed directly on it. | W V1 · W V2 · W V3 |
| [REQ-VUE-vabx] | |
| [REQ-VUE-r0jy] | |
| REQ-VUE-mhzf At any level, an author's group made of components placed outside the sub-sheets becomes a block next to the sub-sheet blocks. "Outside sub-sheets" keeps only the components that are in no group. | W V1 · W V2 · W V3 |
| [REQ-VUE-me43] | |

## Case: see a board where a group contains no component

An electronics engineer opens a single-sheet board, without having KiCad installed. The author
created groups there, one that contains only the logo and a text, and another that contains
only mounting holes. She wants to know whether these groups appear in the view.

| Rule | Priority |
|---|---|
| REQ-VUE-4n2g A group that contains neither a component nor a sub-sheet (only text, drawings, logos or mounting holes) does not become a block. | W V1 · W V2 · W V3 |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-we3m] | |

## Case: reopen a board where the author created groups after a confirmed grouping

An electronics engineer opens a single-sheet board, without having KiCad installed. The author
had created no group there: on a Monday, she confirms the grouping the tool proposes to her.
On Tuesday, the author creates groups in KiCad. She reopens the project and wants to know what becomes of
her grouping.

| Rule | Priority |
|---|---|
| REQ-VUE-aq7a When the schematic contains author groups created after a grouping was confirmed, the confirmed grouping stays in place, and the view offers to adopt the author's groups. | W V1 · W V2 · W V3 |
| REQ-VUE-syv6 When the user adopts the author's groups, they form the blocks, and the confirmed grouping is kept aside, marked "Obsolete", and the user can still display it. | W V1 · W V2 · W V3 |
| REQ-VUE-k7zc On this opening, the view states in one line how many groups the author created since the confirmation. | W V1 · W V2 · W V3 |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-ymes] | |

## Case: know by what criterion the tool recognises a mounting hole, a logo or a fiducial

An electronics engineer opens a board without having KiCad installed. The board carries mounting
holes, a logo and fiducials. She wants to know how the tool tells them apart
from components, to be sure that no real part disappears from the count.

| Rule | Priority |
|---|---|
| REQ-VUE-vjse A symbol that the author excluded from the BOM, and that has no pin or whose pins are all marked no connect, is treated as a mounting hole, a logo or a fiducial. | M V1 · W V2 · W V3 |
| REQ-VUE-ppe4 A component that has no pin but appears in the BOM is counted and listed, and is not flagged "Unconnected". | W V1 · W V2 · W V3 |
| [REQ-VUE-we3m] | |
| [REQ-VUE-t608] | |
| [REQ-VUE-040m] | |

Source: measurement on the installed KiCad 10.0.8 symbol library (22,911 symbols) and 12 public schematics. Of 63 symbols without a pin, 20 are real parts; of the 38 without a pin and excluded from the BOM, only one is one (a screw).

## Case: see a board where a part has all its pins marked no connect

An electronics engineer opens a board without having KiCad installed. A metal standoff,
soldered onto the board, has two pins, and the author marked each one "no connect": it is
connected to nothing, on purpose. She does not want an alert for a part that the author declared free.

| Rule | Priority |
|---|---|
| [REQ-VUE-bftj] | |
| [REQ-VUE-es47] | |

## Case: see a board where a component is marked "Do not populate"

An electronics engineer opens a board without having KiCad installed. In the "Sensor" block,
which has 10 components, the author marked a resistor "Do not populate": its place is provided on
the printed circuit board, but it is not soldered on this version. She wants to know what the block
really contains.

| Rule | Priority |
|---|---|
| REQ-VUE-z0dk A component marked "Do not populate" in KiCad is counted and listed, with the note "Do not populate". | W V1 · W V2 · W V3 |
| REQ-VUE-ypht A component placed in a sub-sheet marked "Do not populate" is treated as if it were marked itself. | W V1 · W V2 · W V3 · M V5 |
| REQ-VUE-61ha A component located in an area that the author marked "Do not populate" is treated as if it were marked itself. | W V1 · W V2 · W V3 · M V5 |
| [REQ-VUE-0dc6] | |

## Case: see a board where some components are not yet annotated

An electronics engineer opens a board without having KiCad installed. The author has not yet
run annotation: in the "Sensor" block, three resistors all carry the reference
"R?", and only one is connected to the link that goes to the "Power supply" block. She wants to know what
the block contains and which pin goes where.

| Rule | Priority |
|---|---|
| REQ-VUE-f8jz A component whose reference ends with "?" is counted and listed under that reference, with the note "Unannotated". | W V1 · W V2 · W V3 |
| REQ-VUE-yqnm When components are not annotated, the flag summary says so, with their number. | W V1 · W V2 · W V3 |
| REQ-VUE-rdph In a link's pin list, the pin of an unannotated component is designated by its reference, its value and its pin number, with the note "Unannotated". | W V1 · W V2 · W V3 |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-367c] | |

## Case: see a board where two components carry the same reference

An electronics engineer opens a board without having KiCad installed. By mistake, the author
gave the reference "R1" to two resistors: a 10k one in the "Sensor" block, a 1k one in
the "Radio" block. She wants to know whether the board is consistent.

| Rule | Priority |
|---|---|
| REQ-VUE-f7yf Two components that carry the same reference and the same unit number are counted as two components. | W V1 · W V2 · W V3 |
| REQ-VUE-n23n They are flagged "Duplicate reference", on their block and in the flag summary. | W V1 · W V2 · W V3 |
| [REQ-VUE-r431] | |

## Case: tell apart two components that carry the same reference

An electronics engineer opens a board without having KiCad installed. By mistake, the author
gave the reference "R1" to two resistors: a 10k one in the "Sensor" block, a 1k one in
the "Radio" block. A link connects the two blocks through pin 2 of one and pin 1 of
the other. When she selects this link, she wants to know which resistor it is.

| Rule | Priority |
|---|---|
| REQ-VUE-hstk Wherever the view cites a duplicate reference, it accompanies it with the component's value and the name of its block. | W V1 · W V2 · W V3 |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-367c] | |

## Case: see a board that the author modifies while reading

An electronics engineer has opened a board's project without having KiCad installed. While
she reads the view, the author fixes the board and saves the "Power supply" sub-sheet, where they
add a capacitor. She wants to know that her view is no longer up to date, without losing what she is
looking at.

| Rule | Priority |
|---|---|
| REQ-VUE-sv2k When a KiCad file of the project changes while the view is open, the view indicates it with "Project modified since opening", and the user reloads it when she decides. | W V1 · W V2 · W V3 |
| [REQ-VUE-ex5f] | |

## Case: reopen a board where the author added a component after a confirmed grouping

An electronics engineer opens a board without having KiCad installed. The author created no
group there: on a Monday, she confirms the grouping the tool proposes to her. On Tuesday, the author
adds to the schematic a capacitor connected to the sensor, and she reopens the board. She wants to keep her
Monday work and know where the new component went.

| Rule | Priority |
|---|---|
| REQ-VUE-ekz9 A component that appeared since the confirmation is placed in the block the tool proposes based on its connections, marked "Proposed" as long as the user has not confirmed it. | W V1 · W V2 · W V3 |
| [REQ-VUE-ymes] | |
| [REQ-VUE-j9t0] | |

## Case: reopen a board where the author deleted components after a confirmed grouping

An electronics engineer opens a board without having KiCad installed. The author created no
group there: on a Monday, she confirms the grouping the tool proposes to her. The "Sensor" block
contains three components, the small "Option" block a single resistor. On Tuesday, the author
deletes a resistor from the "Sensor" block and the one from the "Option" block, and she reopens the board.
She wants to see what has changed since her confirmation.

| Rule | Priority |
|---|---|
| REQ-VUE-mebh A component deleted since the user last saved the blocks text disappears from its block, and the view states in one line the components removed since then. | W V1 · W V2 · W V3 |
| REQ-VUE-pqyy A block of the blocks text that has lost all its components since the user last saved the blocks text disappears, and the view flags it. | W V1 · W V2 · W V3 |
| [REQ-VUE-ymes] | |

## Case: reopen the same unchanged project

An electronics engineer opens a board without having KiCad installed. The author created no
group there: the tool proposes a grouping, which she does not confirm. She sends a screenshot of it to
a colleague, closes the tool, then reopens the next day the same project, which nobody has modified.
She wants yesterday's screenshot to still match what she sees.

| Rule | Priority |
|---|---|
| REQ-VUE-35yv Two openings of the same unchanged project that has no blocks text draft the same blocks. | S V1 · W V2 · W V3 |
| REQ-VUE-7xp9 Two openings of the same unchanged project place the blocks in the same spot. | S V1 · W V2 · W V3 |
| REQ-VUE-99vm Two exports of the same unchanged project, at the same level, are identical, apart from the export date. | W V1 · W V2 · W V3 · C V5 |
| [REQ-VUE-saz9] | |

## Case: share a confirmed grouping with the team

An electronics engineer opens a board without having KiCad installed. The author created no
group there: she confirms the grouping the tool proposes to her, after moving two
components in it. The project is in a repository that the whole team shares, and a colleague will open the
same board the next day. She wants him to find her grouping.

| Rule | Priority |
|---|---|
| REQ-VUE-fvax The blocks of a project are saved as text in a separate file, placed in the project folder, next to the KiCad files. | S V1 · S V2 · W V3 |
| [REQ-VUE-ymes] | |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-8b95] | |

## Case: confirm a grouping from a read-only folder

An electronics engineer opens a board without having KiCad installed, from a folder where she
has no write permission, such as the team's network share. The author created no
group there: she adjusts the proposed grouping, then confirms it. She wants to keep her work for
the duration of her reading, and know that it will not be saved.

| Rule | Priority |
|---|---|
| REQ-VUE-x1b9 When the project folder is read-only, the grouping is confirmed for the duration of the opening only, marked "Not saved", and the view says why. | W V1 · W V2 · W V3 |
| [REQ-VUE-fvax] | |
| [REQ-VUE-ex5f] | |

## Case: open at a colleague's a multi-board product file

An electronics engineer opened together the two boards of the same product, indicated which
connectors plug together, and saved everything in a product file. She sends it to
a colleague who cloned the same repository, with the same subfolders, but in a different place on
his computer. He wants to get the same view without configuring anything.

| Rule | Priority |
|---|---|
| REQ-VUE-wxr6 The product file designates each board by its path from its own folder. | W V1 · W V2 · W V3 |
| [REQ-VUE-8b95] | |

## Case: open a product file where a board cannot be found

An electronics engineer sends a colleague the product file of two boards. He
saves it next to his clone of the repository, but did not get the folder of the second board,
stored in another repository. He still wants to see what is available, without losing what she
indicated about the connectors.

| Rule | Priority |
|---|---|
| REQ-VUE-6frx When a board of the product file cannot be found, the tool opens the other boards, and the missing board's block is marked "Board not found", with the path that was searched. | W V1 · W V2 · W V3 |
| REQ-VUE-evzz The number of components of the board that was not found is displayed as "unknown", and the product's total is flagged incomplete. | W V1 · W V2 · W V3 |
| REQ-VUE-2av5 Pairings with the board that was not found are kept in the product file, and the view marks them "Unverified". | W V1 · W V2 · W V3 |
| [REQ-VUE-srac] | |

## Case: go back on a grouping confirmed too early

An electronics engineer opens a board without having KiCad installed. The author created no
group there: she moves a resistor from one proposed block to another, then confirms the
grouping too early, when she still wanted to split a block in two. She wants to resume
her work without losing it, or start again from the initial proposal.

| Rule | Priority |
|---|---|
| REQ-VUE-cq9g The user can cancel a confirmation: the grouping becomes "Proposed" again, with its adjustments, and the separate file no longer retains it. | W V1 · W V2 · W V3 |
| REQ-VUE-sdzh The user can return to the tool's original proposal, which erases her adjustments. | W V1 · W V2 · W V3 |
| [REQ-VUE-saz9] | |
| [REQ-VUE-j9t0] | |
| [REQ-VUE-fvax] | |

## Case: delete a pairing indicated by mistake

An electronics engineer opened together the two boards of the same product and indicated that a
connector of the first plugs into a connector of the second. She saved it in the
product file. The author then tells her that no cable connects the two boards. She does not
want to replace the pairing with another one: she wants to remove it.

| Rule | Priority |
|---|---|
| REQ-VUE-e91r The user can delete a pairing she indicated. | W V1 · W V2 · W V3 |
| REQ-VUE-nz30 A deleted pairing is no longer remembered, neither from one opening to the next, nor in the product file. | W V1 · W V2 · W V3 |
| [REQ-VUE-4d3m] | |
| [REQ-VUE-k78p] | |

## Case: indicate that no cable connects two boards

An electronics engineer opened together the two boards of the same product. She deletes
the pairing she had indicated between them, because the author told her that no cable
connects them. She does not want to be told about a missing cable at every opening.

| Rule | Priority |
|---|---|
| REQ-VUE-2yec The user who deletes a pairing can indicate that no cable connects these boards. They are then displayed without a cable link, with the note "No cable", and nothing is flagged. | W V1 · W V2 · W V3 |
| [REQ-VUE-zaey] | |
| [REQ-VUE-k9zq] | |
| [REQ-VUE-h9nv] | |

## Case: find a sub-sheet that the author placed in a group

An electronics engineer opens a board without having KiCad installed. On the root sheet,
the author made a group that contains a sub-sheet's rectangle and a resistor placed next to it.
She wants to know where to find this sub-sheet in the view.

| Rule | Priority |
|---|---|
| REQ-VUE-3sk4 A sub-sheet that the author placed in a group becomes a block inside the block of that group. | W V1 · W V2 · W V3 |
| REQ-VUE-pv2f In this group's block, the components that are in neither a sub-sheet nor a sub-group form the block "Outside sub-groups". | W V1 · W V2 · W V3 |
| [REQ-VUE-pccw] | |
| [REQ-VUE-9pp9] | |
| [REQ-VUE-4n2g] | |

## Case: tell apart two groups with the same name

An electronics engineer opens a board without having KiCad installed. The author made two
groups named "Sensor": one contains the temperature sensor, the other the pressure
sensor. She sees two blocks and wants to know which to open.

| Rule | Priority |
|---|---|
| REQ-VUE-2h63 When several groups carry the same name, each block is followed by the reference of the component with the lowest reference that it contains. | W V1 · W V2 · W V3 |
| [REQ-VUE-yq2s] | |

## Case: spot two groups with the same name

An electronics engineer opens a board without having KiCad installed. The author made two
groups named "Sensor". She wonders whether it was intended or a mistake, and wants to note it
in her review remarks.

| Rule | Priority |
|---|---|
| REQ-VUE-pgyg Blocks of groups that carry the same name are flagged "Duplicate group name". | W V1 · W V2 · W V3 |
| REQ-VUE-njde This flag appears in the view's flag summary. | W V1 · W V2 · W V3 |
| [REQ-VUE-2h63] | |

## Case: spot a block that receives only ground

An electronics engineer opens a board without having KiCad installed. The sensor block
receives only a single power net: ground. No positive voltage enters it, the sensor cannot
work, and it is probably an oversight by the author. She wants the view
to show it to her.

| Rule | Priority |
|---|---|
| REQ-VUE-ge2v A block that receives only ground is flagged "No power". | M V1 · W V2 · W V3 |
| REQ-VUE-ttzp A power net is ground when its name starts with `GND` or `Earth`. | M V1 · S V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-7efm] | |
| [REQ-VUE-xqb1] | |

## Case: check the power of a block connected by a global label

An electronics engineer opens a board without having KiCad installed. In the USB sub-sheet,
the author did not place a power symbol on the 5 V that arrives through the socket: they put there a
global label with the same name as the power symbol placed in the power block. She
does not want a false alarm when the net is marked elsewhere, but wants to see the oversight when it
is marked nowhere.

| Rule | Priority |
|---|---|
| REQ-VUE-znwq A net is a power net in every block it enters, as soon as a power symbol marks it somewhere on the board. | W V1 · W V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-aajx] | |

## Case: receive a grouping proposal on a sheet where everything touches ground

An electronics engineer opens a board without having KiCad installed. The root sheet contains
thirty components, with no author group, and all of them touch ground; most also touch
3.3 V. She wants the tool to propose blocks that make sense, not a single block that contains
everything.

| Rule | Priority |
|---|---|
| REQ-VUE-vzy6 To propose a grouping, the tool takes into account neither power nets nor ground. | M V1 · W V2 · W V3 |
| REQ-VUE-296b A component that is connected only to power nets or to ground is placed in the proposal's "To place" block, unless it has a pin marked as a power output. | M V1 · W V2 · W V3 |
| REQ-VUE-ysd7 In "To place", the components connected only to power nets or to ground are gathered under "Power only (n)", and the user can move them to another block; a component with a pin marked as a power output gets its own proposed block instead. | M V1 · W V2 · W V3 |
| REQ-VUE-srcm The block "To place" is never drawn as a receiver of a rail, neither on the drawing nor in the exchanges table. | S V1 · W V2 · W V3 |
| [REQ-VUE-saz9] | |
| [REQ-VUE-ttzp] | |

## Case: see the groups of a sub-sheet used twice

An electronics engineer opens a board without having KiCad installed. The same schematic file
serves the two channels of a stereo amplifier, and the author made a "Filter" group in it. She wants to
find each channel's filter, with its own components, without a false alarm.

| Rule | Priority |
|---|---|
| REQ-VUE-6zpk In a sub-sheet whose file is used several times, each copy has its own group blocks, with the components of that copy. | W V1 · W V2 · W V3 |
| REQ-VUE-r7vh Groups of the same name that are in different copies of the same sub-sheet are not flagged "Duplicate group name". | W V1 · W V2 · W V3 |
| [REQ-VUE-5thg] | |
| [REQ-VUE-vw3m] | |
| [REQ-VUE-8mh4] | |
| [REQ-VUE-pgyg] | |

## Case: see a design block placed from a library

An electronics engineer opens a board without having KiCad installed. For the USB input, the author
placed from a library a ready-made piece of schematic, which KiCad saves as an unnamed group
linked to that library. She wants to find it as a block, under a name that tells her
what it does.

| Rule | Priority |
|---|---|
| REQ-VUE-k7dx A design block placed from a library counts as a group created by the author. | W V1 · W V2 · W V3 |
| REQ-VUE-dp5w When it has no name, its block takes the name of the design block in its library. | W V1 · W V2 · W V3 |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-8mh4] | |

## Case: review a specific version of a board with variants

An electronics engineer opens a board without having KiCad installed. The author defined two
variants there: in one, a resistor and the Wi-Fi module are not populated, in the other they
are. She must review the high-end version, and wants her export to say which version
it is.

| Rule | Priority |
|---|---|
| REQ-VUE-sdm2 The user chooses the displayed variant. Without a choice, the view shows the values without a variant. The displayed variant is named in the view and in the export. | W V1 · W V2 · W V3 |
| [REQ-VUE-z0dk] | |

## Case: know what a missing sub-sheet of a KiCad 6 project contained

An electronics engineer opens a board made with KiCad 6, without having KiCad installed. The
file of a sub-sheet is missing, but the root sheet still lists the components of this
sub-sheet, with their reference and value. She wants to know which components are missing, to
tell the author.

| Rule | Priority |
|---|---|
| REQ-VUE-5xny When the root sheet still lists the components of a missing sub-sheet, this sub-sheet's block lists them with their reference and value, marked "From the root sheet", and gives their number instead of "unknown". The board's total remains flagged incomplete. | W V1 · W V2 · W V3 |
| [REQ-VUE-dmdd] | |
| [REQ-VUE-a44v] | |
| [REQ-VUE-265b] | |

## Case: open a board saved by a development version of KiCad

An electronics engineer opens a board without having KiCad installed. The author saved it
with a test version of KiCad, not yet released, which writes a format number that does not
match any published version. She wants to understand why a file is refused, or
know that it was read anyway.

| Rule | Priority |
|---|---|
| REQ-VUE-gmt0 When a file's format number is newer than the most recent supported KiCad version and matches no published version, the refusal speaks of "KiCad development version" and gives the version written in the file and the format number. | W V1 · W V2 · W V3 |
| REQ-VUE-yjjw A file from a development version older than a supported version is read as that version, and marked "Development version". | W V1 · W V2 · W V3 |
| [REQ-VUE-ntmy] | |
| [REQ-VUE-j88k] | |

## Case: open a board where a sub-sheet contains itself

An electronics engineer opens a board without having KiCad installed. By mistake, the author placed
in a sub-sheet a sub-sheet rectangle that points to the same file. She wants to see the board
anyway, without an infinite loop or components counted several times, and know where the mistake is.

| Rule | Priority |
|---|---|
| REQ-VUE-p4dg A sub-sheet that contains itself, directly or through other sub-sheets, is opened only once. The block where the loop comes back is marked "Looping sub-sheet", with the file name, and the rest of the board is displayed. | W V1 · W V2 · W V3 |
| REQ-VUE-45pe A "Looping sub-sheet" block is not counted in the board's total, the board's total is flagged incomplete, and the block is excluded from the checks. | W V1 · W V2 · W V3 |
| [REQ-VUE-dmdd] | |
| [REQ-VUE-zx24] | |

## Case: read a link that carries a bus

An electronics engineer opens a board without having KiCad installed. The processor and the memory
are connected by an eight-wire bus, which the author named with a single label, and by a separate
signal. She wants a legible link, then the detail of the eight wires when she needs it.

| Rule | Priority |
|---|---|
| REQ-VUE-wjv5 The signals of a same bus appear on the link under the bus name, with their number. Selecting the link shows each of them. | W V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |

## Case: export a project with several root sheets

An electronics engineer opens a project without having KiCad installed. The author put two root
sheets in it, each with its title block, title and revision. She exports the highest view
for her review and wants the export to say which revisions are involved, without hiding one.

| Rule | Priority |
|---|---|
| REQ-VUE-97qz When the project has several root sheets, the export of the highest view carries the title, revision and date of each one's title block. | W V1 · W V2 · W V3 |
| [REQ-VUE-cvpj] | |
| [REQ-VUE-g8m3] | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-rmkr] | |

## Case: open a folder whose KiCad projects sit in sub-folders

An electronics engineer receives a product folder from a colleague, without having KiCad installed.
The folder holds no KiCad project at its top: each board's project is in its own sub-folder, and an
old revision sits deeper, in an archive sub-folder. She opens the product folder and wants to reach
the boards without having to guess where they are.

| Rule | Priority |
|---|---|
| REQ-VUE-57m5 The tool looks for KiCad projects in the opened folder and in all its sub-folders, and lists them by their path from that folder. | W V1 · W V2 · W V3 |
| [REQ-VUE-gjkk] | |
| [REQ-VUE-k231] | |

## Case: read a signal shared by many blocks

An electronics engineer opens a board without having KiCad installed. The author named a reset
signal with a global label, and it reaches ten blocks: the processor, the radio, three sensors, the
memory and others. With one link per pair of blocks, that single signal would draw forty-five links.
She wants to see at a glance which blocks share it.

| Rule | Priority |
|---|---|
| REQ-VUE-3eqh A signal that connects more than two blocks is drawn as a point bearing its name, connected by a link to each of these blocks. | S V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |
| [REQ-VUE-xqb1] | |

## Case: open a board where a multi-unit component is only partly placed

An electronics engineer opens a board without having KiCad installed. One component is a quad
amplifier, four units in one package, and the author placed only the first two units on the
schematic. The pins of the two other units appear on no sheet. She wants to know what is really
missing rather than hunt for unconnected pins she cannot find.

| Rule | Priority |
|---|---|
| REQ-VUE-fwa7 The pins of a unit that is never placed do not count for "Unconnected pin". The component is flagged "Unit not placed", with the number of each missing unit. | W V1 · W V2 · W V3 |
| [REQ-VUE-es47] | |

## Case: tell apart two groups of the same name by their smallest reference

An electronics engineer opens a board without having KiCad installed. The author created two groups
both named "Filter". Each block name is followed by the smallest reference it contains, and one of
the blocks holds R2, R10 and R11. She expects R2 to come before R10, as anyone reading the board
would.

| Rule | Priority |
|---|---|
| REQ-VUE-b1kp References are compared in natural order: the letters in alphabetical order, then the number as a number (C5 before R2, R2 before R10). | S V1 · W V2 · W V3 |
| [REQ-VUE-2h63] | |

## Case: read a block whose ground has a name the tool does not recognise

An electronics engineer opens an audio board without having KiCad installed. The preamplifier block
receives only an analog ground named by the author and a supply whose name does not start with
GND. The tool lists both as power nets. She knows which one is the ground and wants the view to
treat it as such from now on.

| Rule | Priority |
|---|---|
| REQ-VUE-1ksf The user can indicate in the blocks text that a power net is ground. Without a choice, the name rule for ground applies. | W V1 · W V2 · W V3 |
| [REQ-VUE-ttzp] | |
| [REQ-VUE-ge2v] | |

## Case: recognise a ground written in lower case

An electronics engineer opens a board without having KiCad installed. The author wrote the ground
net name in lower case, and named an isolated ground with a mixed-case name. She expects both to be
read as ground, while nets that differ only by case still stay separate.

| Rule | Priority |
|---|---|
| REQ-VUE-vbkf Recognising ground by its name ignores case: "gnd" and "Gnd" start with `GND`. | W V1 · W V2 · W V3 |
| [REQ-VUE-ttzp] | |
| [REQ-VUE-gsx5] | |

## Case: open a board whose component has pins that the library marks as no connect

An electronics engineer opens a board without having KiCad installed. One integrated circuit has
three pins that its library declares of type no connect. The author placed no no-connect mark on
them, and no wire reaches them. She does not want to be warned about pins that are not meant to be
connected.

| Rule | Priority |
|---|---|
| REQ-VUE-exrx A pin that the library declares of type no connect is treated as if the author had marked it no connect. | M V1 · W V2 · W V3 |
| [REQ-VUE-es47] | |
| [REQ-VUE-bftj] | |

## Case: reopen a board after the author renumbered a component

An electronics engineer confirmed the grouping of a board on Monday, while one resistor was still
unannotated, with a reference ending in a question mark. On Tuesday the author annotated it, and it
now carries a real reference. She reopens the board and expects the resistor to stay in the block
she confirmed, not to disappear from one block and reappear as a new proposal.

| Rule | Priority |
|---|---|
| REQ-VUE-yrcb A component is recognised from one opening to the next even when the author has renumbered it: it stays in its confirmed block. | C V1 · W V2 · W V3 |
| [REQ-VUE-ymes] | |
| [REQ-VUE-ekz9] | |
| [REQ-VUE-mebh] | |

## Case: open a sub-sheet whose sheet pin no longer matches a label inside

An electronics engineer opens a board split into sub-sheets, without having KiCad installed. On the
root sheet, the sensor sub-sheet rectangle has a sheet pin named for the data line of a bus, but
inside the sensor sheet the author renamed the matching hierarchical label. She wants to know that
the connection is broken rather than see a link that the schematic does not make.

| Rule | Priority |
|---|---|
| REQ-VUE-njcj No link passes through a sheet pin that has no hierarchical label of exactly the same name in its sub-sheet, nor through a hierarchical label that has no matching sheet pin. | M V1 · W V2 · W V3 |
| REQ-VUE-ns00 The block of that sub-sheet is flagged "Unmatched sheet pin" or "Unmatched hierarchical label", with the name concerned. | W V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |

## Case: read which pin of a cable goes to which pin of the other board

An electronics engineer opens two boards together, without having KiCad installed, and indicates
which connector of the first is plugged into which connector of the second. A cable may be straight,
pin 1 to pin 1, or crossed, for example a serial transmit line arriving on the receive pin, and a
connector mounted upside down reverses the order without the cable being crossed. She wants the
link to show which signal meets which, and to know when that is only assumed.

| Rule | Priority |
|---|---|
| REQ-VUE-7ac1 By default, pin n of one connector goes with pin n of the other, and the cable link is marked "Assumed straight" as long as the user has not confirmed it. | W V1 · W V2 · W V3 |
| REQ-VUE-zzfs The user can indicate, pin by pin, that the cable is crossed or remapped; her mapping is remembered with the pairing. | W V1 · W V2 · W V3 |
| [REQ-VUE-kzwv] | |
| [REQ-VUE-j962] | |
| [REQ-VUE-gve9] | |

## Case: two boards where several connector pairings could be proposed

An electronics engineer opens two boards together, without having KiCad installed. Each board has two
connectors of six pins, and each possible pair of connectors shares at least one signal name, so
several pairings meet the conditions for a proposal. She wants the tool to propose the most likely
one, the same one at every opening, or nothing when it cannot tell.

| Rule | Priority |
|---|---|
| REQ-VUE-mvyx When several pairings meet the conditions for a proposal, the tool proposes the one whose connectors share the most signal names; on a tie, it proposes none and asks the question without a proposal. | W V1 · W V2 · W V3 |
| [REQ-VUE-kdt2] | |
| [REQ-VUE-1yy0] | |

## Case: reopen a board on the variant chosen the day before

An electronics engineer chose the high-end variant of a board on Monday to review it. On Tuesday she
reopens the board and expects to find the same variant rather than the values without a variant.

| Rule | Priority |
|---|---|
| REQ-VUE-1pny The displayed variant chosen by the user is remembered from one opening to the next, with the grouping. | W V1 · W V2 · W V3 |
| [REQ-VUE-sdm2] | |
| [REQ-VUE-fvax] | |

## Case: reopen a board whose remembered variant was deleted by the author

An electronics engineer reviewed the high-end variant of a board. Since then the author deleted that
variant from the project. She reopens the board and needs to know that what she sees is no longer
that variant.

| Rule | Priority |
|---|---|
| REQ-VUE-p97d When the remembered variant no longer exists in the project, the view shows the values without a variant and states "Variant no longer exists", with its name. | W V1 · W V2 · W V3 |
| [REQ-VUE-sdm2] | |

## Case: two boards connected by several cables

An electronics engineer opens two boards together, without having KiCad installed. A first cable
plugs the serial connector of one into the serial connector of the other; a second cable carries the
power between two other connectors. She wants to see each cable, so that a missing power cable does
not hide behind the serial one.

| Rule | Priority |
|---|---|
| REQ-VUE-6v7v Two boards can be connected by several cables: each connector pairing gives its own link, named after its two connectors. | W V1 · W V2 · W V3 |
| [REQ-VUE-k78p] | |
| [REQ-VUE-kzwv] | |
| [REQ-VUE-e91r] | |
| [REQ-VUE-8b95] | |

## Case: recognise the shield pin of a connector

An electronics engineer pairs two connectors, without having KiCad installed. One of them, a USB
connector, has its signal pins plus a shield pin tied to the metal shell. She expects the tool to
leave the shield out of the pin count without her having to point at it, and to let her correct it
when a library names the shield in an unusual way.

| Rule | Priority |
|---|---|
| REQ-VUE-naa7 A connector pin is recognised as a shield when its number is `SH` or `MP`, or its name is `Shield`, `SH`, `Shell`, `MountPin`, `MP` or `PAD`, regardless of case. | W V1 · W V2 · W V3 |
| REQ-VUE-3rx9 The user can mark a connector pin as a shield, or remove that mark; her choice is remembered with the pairing. | W V1 · W V2 · W V3 |
| [REQ-VUE-4g6q] | |
| [REQ-VUE-2gvj] | |

## Case: open a board whose project file is corrupted

An electronics engineer receives a board folder, without having KiCad installed. The root sheet and
the sub-sheets are intact, but the project file next to them is cut off. She wants to see the board
anyway and to know that something is missing.

| Rule | Priority |
|---|---|
| REQ-VUE-fzn3 When the project file is corrupted and the root sheet is readable, the board is displayed and flagged "Corrupted project file"; information that only the project file holds is shown as unknown. | W V1 · W V2 · W V3 |
| [REQ-VUE-26gt] | |
| [REQ-VUE-56y5] | |

## Case: reload a view whose displayed level no longer exists

An electronics engineer is looking at the "Sensor" sub-sheet of a board. Meanwhile the author removed
that sub-sheet. The tool tells her the project changed; she reloads.

| Rule | Priority |
|---|---|
| REQ-VUE-8asb When the displayed level no longer exists after a reload, the view shows the closest level that still exists above it, with the note "Level no longer exists", with its path. | W V1 · W V2 · W V3 |
| [REQ-VUE-sv2k] | |

## Case: export a level with many blocks to PDF

An electronics engineer exports to PDF, without having KiCad installed, the top level of a board that
has many blocks, to print it for a design review. She wants the whole level on one sheet of paper,
in a size she can print.

| Rule | Priority |
|---|---|
| REQ-VUE-q33v The PDF export puts the drawing of the exported level on a single page, scaled to fit; the user chooses A4 or A3, A4 by default. | W V1 · W V2 · W V3 · M V5 |
| [REQ-VUE-56e0] | |
| [REQ-VUE-fmfg] | |

## Case: saving the grouping fails

An electronics engineer confirms a grouping, without having KiCad installed, but the disk is full, so
the grouping file cannot be written. She wants to keep working and to know that nothing was saved,
without losing the grouping saved the day before.

| Rule | Priority |
|---|---|
| REQ-VUE-sgs6 When saving the grouping or the product file fails, the confirmed choices stay in the open view, marked "Not saved" with the reason, and the file saved before is left unchanged. | W V1 · W V2 · W V3 |
| [REQ-VUE-x1b9] | |
| [REQ-VUE-fvax] | |
| [REQ-VUE-8b95] | |

## Case: open a grouping file left broken by two colleagues' edits

Two colleagues changed the grouping of the same board at the same time and merged their work; the
grouping file is left with both versions mixed and cannot be read. An electronics engineer opens the
board, without having KiCad installed.

| Rule | Priority |
|---|---|
| REQ-VUE-1kyv A blocks text that cannot be read is flagged "Unreadable blocks text"; the tool shows the draft and never overwrites that text. | W V1 · W V2 · W V3 |
| [REQ-VUE-fvax] | |
| [REQ-VUE-ymes] | |

## Case: an author's group named like the tool's "To place" block

An electronics engineer opens a single-sheet schematic, without having KiCad installed. The author
created a group in KiCad and named it "To place", and some components are in no group at all. She
must not confuse the author's group with the block the tool makes of the components in no group.

| Rule | Priority |
|---|---|
| REQ-VUE-ebk7 When a group of the author carries the name of a block the tool creates ("To place"), both blocks are shown, and the author's block is followed by "(KiCad group)". | W V1 · W V2 · W V3 |
| [REQ-VUE-wb0h] | |
| [REQ-VUE-yq2s] | |

## Case: several groups without a name

An electronics engineer opens a schematic, without having KiCad installed, where the author created
three groups without naming them. She wants to tell the three blocks apart without being told that
their names are duplicated, since they have none.

| Rule | Priority |
|---|---|
| REQ-VUE-0p6s Groups without a name are not flagged "Duplicate group name"; each "Unnamed group" block is followed by the reference of the component with the lowest reference that it contains. | W V1 · W V2 · W V3 |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-2h63] | |
| [REQ-VUE-pgyg] | |

## Case: two boards with the same project name

An electronics engineer opens two boards together, without having KiCad installed. Both projects are
called "main", in two different folders. She wants to know which board is which.

| Rule | Priority |
|---|---|
| REQ-VUE-ztef When boards opened together have the same project name, each one is followed by the path of its folder. | W V1 · W V2 · W V3 |
| [REQ-VUE-ztdt] | |
| [REQ-VUE-57m5] | |

## Case: title block dates written in two formats

An electronics engineer opens a board, without having KiCad installed. The root sheet's title block
date is written `2026-03-01`, and a sub-sheet's is written `01/03/2026`. She wants to know when the
title blocks disagree, without the tool guessing what a date written by hand means.

| Rule | Priority |
|---|---|
| REQ-VUE-ng7v Title block dates are compared as written: two dates written differently are different, even when they could mean the same day. | C V1 · W V2 · W V3 |
| [REQ-VUE-radn] | |
| [REQ-VUE-ksk5] | |

## Case: one board of a product cannot be opened

An electronics engineer opens two boards of the same product together, without having KiCad
installed. The first opens normally; the root sheet of the second is corrupted. She wants to see the
first board and its cable links anyway, and to know why the second is missing.

| Rule | Priority |
|---|---|
| REQ-VUE-4kvk When several boards are opened together and one of them cannot be opened at all, the other boards are displayed, and that board's block is marked "Board cannot be opened", with the reason. | W V1 · W V2 · W V3 |
| REQ-VUE-x3an The number of components of a board that cannot be opened is displayed as "unknown", and the product's total is flagged incomplete; its pairings are kept and marked "Unverified". | W V1 · W V2 · W V3 |
| [REQ-VUE-k231] | |
| [REQ-VUE-6frx] | |
| [REQ-VUE-2av5] | |

## Case: a colleague opens the same boards without the product file

An electronics engineer opened two boards together, paired their connectors, marked a shield pin and
a crossed cable, all without having KiCad installed. A colleague opens the same two boards on
another computer, without the product file. Both need to know what each of them will find.

| Rule | Priority |
|---|---|
| REQ-VUE-ygd3 What concerns a single board (blocks, displayed variant, ground choice) is kept in the blocks text, in the project folder, and a colleague who has the folder finds it. | S V1 · W V2 · W V3 |
| REQ-VUE-2w29 What concerns several boards opened together (pairings, cable mapping, shield marks, same supply) is remembered on the user's own computer, and a colleague only finds it through the product file. | W V1 · W V2 · W V3 |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-fvax] | |
| [REQ-VUE-k78p] | |
| [REQ-VUE-8b95] | |

## Case: adjust a proposed or confirmed grouping

An electronics engineer looks at the grouping the tool proposed, without having KiCad installed. A
block mixes the sensor and its filter; she wants to split it in two, name both halves, and merge two
small blocks that belong together.

| Rule | Priority |
|---|---|
| REQ-VUE-m5qy On a proposed or confirmed grouping, the user can move a component to another block, create a block, rename a block, merge two blocks, and delete an empty block. | W V1 · W V2 · W V3 |
| [REQ-VUE-cq9g] | |
| [REQ-VUE-sdzh] | |
| [REQ-VUE-ysd7] | |

## Case: tell a connector from a solder jumper

An electronics engineer opens two boards together, without having KiCad installed, to indicate which
connector is plugged into which. Board A has a USB connector `J1`, a two-pin solder jumper `JP1` and
a test point `TP2`; a connector from the author's own library is named `OLED1`. She wants only real
connectors offered for a cable, and a way to fix the tool's guess.

| Rule | Priority |
|---|---|
| REQ-VUE-tyst A component is a connector when the default reference of its library symbol starts with `J` or `P`, unless its placed reference starts with `JP`. | W V1 · W V2 · W V3 |
| REQ-VUE-6mnp The user can mark a component as a connector, or remove that mark; her choice is remembered with the pairing. | W V1 · W V2 · W V3 |
| [REQ-VUE-kzwv] | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-kdt2] | |
| [REQ-VUE-2gvj] | |

## Case: reopen a board where the author moved a circuit into a new sub-sheet

An electronics engineer opens a single-sheet board, without having KiCad installed, and confirms on a
Monday the grouping the tool proposes, with the capacitor `C7` in the block "Sensor". On Tuesday, the
author cuts the sensor circuit and pastes it into a new sub-sheet; KiCad gives the pasted components
new identifiers and new references. She reopens the project and wants to understand why her blocks
emptied.

| Rule | Priority |
|---|---|
| REQ-VUE-w273 When the author has added sub-sheets since a grouping was confirmed, the confirmed grouping stays in place, the view states in one line how many sub-sheets were added and how many components are no longer found, and it offers to propose a grouping again. | W V1 · W V2 · W V3 |
| [REQ-VUE-yrcb] | |
| [REQ-VUE-mebh] | |
| [REQ-VUE-aq7a] | |

## Case: save a grouping that a colleague changed in the meantime

An electronics engineer opens a board, without having KiCad installed, and adjusts its 5 confirmed
blocks. Meanwhile a colleague's version of the grouping file, with 7 blocks, lands in the project
folder. She saves her grouping and needs to know whose version is kept.

| Rule | Priority |
|---|---|
| REQ-VUE-g4j4 When the grouping file was changed on disk since the opening, saving does not overwrite it: the view says so, and the user chooses either to reload that file, losing her unsaved changes, or to replace it with her grouping. | W V1 · W V2 · W V3 |
| [REQ-VUE-sgs6] | |
| [REQ-VUE-1kyv] | |
| [REQ-VUE-sv2k] | |

## Case: how many blocks the proposal makes

An electronics engineer opens a single-sheet board of 300 components where the author created no
group, without having KiCad installed. The tool could propose 1 block of 300 components or 150
blocks of 2; she wants blocks that match the functions of the board.

| Rule | Priority |
|---|---|
| [REQ-VUE-dhm0] | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-m5qy] | |

Dismissed: a target for the number or size of proposed blocks — one block per function ([REQ-VUE-dhm0]) is enough.

## Case: name the blocks of a proposal

An electronics engineer opens a single-sheet board of 30 components where the author created no
group, without having KiCad installed. The tool proposes 4 blocks; it cannot know their function
and never invents a signal name. She wants to tell the blocks apart before renaming them.

| Rule | Priority |
|---|---|
| REQ-VUE-x8qv A proposed block is named after the reference and value of its component with the most pins, for example "U3 · ATmega328P", until the user renames it. | M V1 · W V2 · W V3 |
| [REQ-VUE-180t] | |
| [REQ-VUE-m5qy] | |
| [REQ-VUE-2h63] | |

## Case: open the block of components placed outside the sub-sheets

An electronics engineer opens a board whose root sheet holds 3 sub-sheets and 40 components placed
directly on it, without groups, without having KiCad installed. She opens the block "Outside
sub-sheets" and wants to know what she will find there.

| Rule | Priority |
|---|---|
| REQ-VUE-ke63 When the project is opened, the tool proposes a grouping of the components of the root sheet based on the connections, marked "Proposed", which the user corrects in the blocks text; the proposed blocks sit on the root level. | M V1 · W V2 · W V3 |
| [REQ-VUE-vabx] | |
| [REQ-VUE-gjxq] | |
| [REQ-VUE-43pv] | |

## Case: wires that cross without a junction

An electronics engineer checks a board's wiring without having KiCad installed. The wire `SDA`
crosses the wire `3V3` without a junction dot, and the end of a wire `EN` stops on the middle of the
wire `PWR_EN` without a junction dot. She wants the view to connect what KiCad connects, no more.

| Rule | Priority |
|---|---|
| REQ-VUE-jgn6 Two wires are connected only where an end of one meets an end of the other, or where a junction dot joins them; wires that merely cross, or a wire end resting on the middle of another wire without a junction dot, connect nothing. | M V1 · W V2 · W V3 |
| [REQ-VUE-e5ca] | |
| [REQ-VUE-ejb5] | |

## Case: two projects in the same folder, each with its grouping

An electronics engineer keeps `board_v1` and `board_v2`, two KiCad projects, in the same folder,
and has no KiCad installed. She confirms a grouping on each and wants to find each one again.

| Rule | Priority |
|---|---|
| REQ-VUE-5s82 Each project has its own grouping, even when two projects share a folder: confirming or changing the grouping of one leaves the other's unchanged. | S V1 · W V2 · W V3 |
| [REQ-VUE-ygd3] | |
| [REQ-VUE-ex5f] | |

## Case: keep a variant choice on a board that needs no grouping

An electronics engineer opens a board where the author created groups, so there is nothing to
confirm, without having KiCad installed. She picks the variant "High-end" and marks the net `AGND`
as ground, then closes the tool.

| Rule | Priority |
|---|---|
| REQ-VUE-yt7w A variant or ground choice written in the blocks text is found again at the next opening, even when no block has been corrected. | W V1 · W V2 · W V3 |
| [REQ-VUE-ygd3] | |
| [REQ-VUE-1pny] | |
| [REQ-VUE-1ksf] | |

## Case: an unnamed signal shared by three blocks

An electronics engineer opens a board, without having KiCad installed. One net without any label
touches `R4` in the block "Sensor", `U2` in "Radio" and `U5` in "Memory". She wants to see that the
three blocks share it, without the tool making up a name.

| Rule | Priority |
|---|---|
| REQ-VUE-fanq An unnamed signal that connects more than two blocks is drawn as a point marked "Unnamed signal", connected by a link to each of these blocks. | S V1 · W V2 · W V3 |
| [REQ-VUE-3eqh] | |
| [REQ-VUE-dea6] | |
| [REQ-VUE-180t] | |

## Case: a catch-all block with no power net

An electronics engineer checks a board's wiring without having KiCad installed. The block
"To place" that the tool made holds only the fuse `F1` and the connector `J2`, wired to signals and
not to a power net. She wants warnings only on the blocks that stand for a function of the board.

| Rule | Priority |
|---|---|
| REQ-VUE-hyrv The blocks the tool creates ("To place", "Outside sub-groups", "Power only", and "Outside sub-sheets" inside a sub-sheet) are never flagged "No power". | C V1 · W V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-296b] | |
| [REQ-VUE-ysd7] | |
| [REQ-VUE-vabx] | |

## Case: a board whose author marked no power but ground

An electronics engineer opens the KiCad demo `ecc83`, a valve preamplifier, without having KiCad
installed. Its supplies arrive through the connectors `P3` and `P4`, and the author placed no power
symbol other than `GND`. The tool proposes a single block, `U1 · ECC83`.

| Rule | Priority |
|---|---|
| REQ-VUE-jb6x When the author marked no net as power other than ground, no block is flagged "No power", and the summary states in one line that the author marked no power, so the "No power" check was not made. | M V1 · S V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-ge2v] | |
| [REQ-VUE-k2z4] | |
| [REQ-VUE-37mg] | |

## Case: a sub-sheet powered through a sheet pin

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. The
sub-sheet `pic_sockets` holds only `GND` and `PWR_FLAG` as power symbols; its supply comes from the
root sheet through the sheet pin `VCC_PIC`.

| Rule | Priority |
|---|---|
| REQ-VUE-z134 A net that enters a sub-sheet through a sheet pin counts as a power net entering that block when, on the parent sheet, it carries a power symbol. | W V1 · W V2 · W V3 |
| [REQ-VUE-k2z4] | |
| [REQ-VUE-ge2v] | |
| [REQ-VUE-njcj] | |
| [REQ-VUE-xqb1] | |

## Case: mounting holes drawn with one pin

An electronics engineer opens the KiCad demo `ecc83` without having KiCad installed. Its four
mounting holes `P5` to `P8` each have one pin marked no connect, are excluded from the BOM, and use a
mounting hole footprint; in `ecc83-pp_v2` their value reads `CONN_1`.

| Rule | Priority |
|---|---|
| [REQ-VUE-vjse] | |
| [REQ-VUE-we3m] | |
| [REQ-VUE-bftj] | |
| [REQ-VUE-w5w7] | |

## Case: a net name written with an escaped slash

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. On the
root sheet the label reads `VPP/MCLR`, which KiCad stores as `VPP{slash}MCLR`; the same net reaches
the sub-sheet `pic_sockets` through the sheet pin `VPP-MCLR`.

| Rule | Priority |
|---|---|
| REQ-VUE-2m9t A net name is shown as the author typed it: the escaped forms KiCad stores, such as `{slash}` for `/`, are displayed as the character they stand for. | M V1 · W V2 · W V3 |
| [REQ-VUE-njcj] | |
| [REQ-VUE-g46d] | |

## Case: open a schematic saved by KiCad 9 or a development build

An electronics engineer opens the KiCad demos without having KiCad installed. `ecc83` was saved by
KiCad 9 (format `20250114`), `complex_hierarchy` by KiCad 10 (format `20260306`), and
`pic_programmer` by a development build between the two (format `20260101`), which KiCad 10 opens.

| Rule | Priority |
|---|---|
| REQ-VUE-anfm A schematic saved by KiCad 9, or by a development build that KiCad 10 opens, is read like a KiCad 10 schematic; a file from a development build is marked "Development version". | M V1 · W V2 · W V3 |
| [REQ-VUE-0cx8] | |

## Case: power flags placed on several nets

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. The
author placed a `PWR_FLAG` symbol on `GND` and another on `VPP`; KiCad uses it only for its
electrical rules check and never exports it as a net.

| Rule | Priority |
|---|---|
| REQ-VUE-7vg5 A `PWR_FLAG` symbol joins no blocks, does not count as a power net entering its block, and gives its name to no net. | M V1 · W V2 · W V3 |
| [REQ-VUE-aajx] | |
| [REQ-VUE-k2z4] | |
| [REQ-VUE-w5w7] | |

## Case: a sub-sheet fed by a switched supply rail

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. On the
root sheet the transistor `Q3`, with `R21` and `JP1`, switches the supply of the chip to program onto
the net labelled `VCC_PIC`, which carries no power symbol; it enters the sub-sheet `pic_sockets`
through the sheet pin `VCC_PIC`, and `pic_sockets` holds only `GND` as a power symbol.

| Rule | Priority |
|---|---|
| REQ-VUE-qned A net whose label or sheet pin name starts with `VCC` or `VDD`, regardless of case, counts as a power net entering the block it reaches. | M V1 · W V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-ge2v] | |
| [REQ-VUE-z134] | |
| [REQ-VUE-ttzp] | |

## Case: a label placed on the middle of a wire

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. On the
root sheet the label `VPP_ON` sits on the middle of a wire, not on one of its ends, and no other
label names that wire. In the demo `ecc83-pp`, pins 5 and 9 of `U1` (the ECC83 tube) rest on the
middle of the same wire, without a junction.

| Rule | Priority |
|---|---|
| REQ-VUE-6dzb A label whose connection point lies on the middle of a wire connects to that wire; a pin whose end lies on the middle of a wire does not. | M V1 · W V2 · W V3 |
| [REQ-VUE-jgn6] | |
| [REQ-VUE-e5ca] | |
| [REQ-VUE-180t] | |

## Case: one net with several names across a sheet pin

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. One net
carries the root labels `VPP/MCLR` (twice), the sheet pin `VPP-MCLR` and, inside `pic_sockets`, the
hierarchical label `VPP-MCLR`.

| Rule | Priority |
|---|---|
| REQ-VUE-wtcj When a net that crosses a sheet pin carries several names, the link shows the sheet pin's name once, and selecting the link lists the other names. | M V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |
| [REQ-VUE-njcj] | |
| [REQ-VUE-2m9t] | |

## Case: pins shared by the units of a component

An electronics engineer checks the wiring of the KiCad demo `pic_programmer` without having KiCad
installed. `U2`, a 74HC125 with four units, shares its supply pins 7 (GND) and 14 (VCC) across all
its placed units; they are hidden and joined to GND and VCC by name, with no wire.

| Rule | Priority |
|---|---|
| REQ-VUE-j4hy A pin that a multi-unit component repeats on each of its units is one pin: it is counted once, and it is connected when any of its occurrences is. | M V1 · W V2 · W V3 |
| [REQ-VUE-es47] | |
| [REQ-VUE-e5ca] | |

## Case: a multi-unit component in a proposed grouping

An electronics engineer opens the KiCad demo `ecc83` without having KiCad installed. `U1`, a double
triode, has its three units on the single sheet, and the tool proposes a grouping by connections.

| Rule | Priority |
|---|---|
| REQ-VUE-296e A proposed grouping keeps all the units of a component in the same block. | M V1 · W V2 · W V3 |
| [REQ-VUE-me43] | |
| [REQ-VUE-r431] | |
| [REQ-VUE-saz9] | |

## Case: two projects with the same title

An electronics engineer opens, one after the other, the two projects of the KiCad demo `ecc83`,
`ecc83-pp` and `ecc83-pp_v2`, without having KiCad installed. Both schematics carry the same title,
"ECC Push-Pull", revision 0.1.

| Rule | Priority |
|---|---|
| REQ-VUE-41ey The top level of the view is named after the project file, without its extension (`ecc83-pp`, `ecc83-pp_v2`). | M V1 · W V2 · W V3 |
| [REQ-VUE-0dmc] | |

## Case: a pin whose partner is on the parent sheet

An electronics engineer checks the wiring of the KiCad demo `pic_programmer` without having KiCad
installed. In the sub-sheet `pic_sockets`, a pin is wired only to the hierarchical label `DATA-RB7`;
the pin it talks to is on the root sheet, wired to the sheet pin `DATA-RB7`.

| Rule | Priority |
|---|---|
| REQ-VUE-vcpb A net continues through a sheet pin into the sub-sheet's hierarchical label of the same name: a pin that reaches another pin only this way is connected. | M V1 · W V2 · W V3 |
| [REQ-VUE-e5ca] | |
| [REQ-VUE-njcj] | |
| [REQ-VUE-es47] | |

## Case: a check that finds nothing

An electronics engineer opens the KiCad demo `ecc83-pp` without having KiCad installed. Every pin of
the schematic is either wired to another pin or marked no connect by the author, so the
"Unconnected pin" check finds nothing.

| Rule | Priority |
|---|---|
| REQ-VUE-ed3b The checks that ran and found nothing are said in one line of the flag summary, with their number and their names, for example "3 checks found nothing: Unconnected, Unconnected pin, No power". | M V1 · W V2 · W V3 |
| [REQ-VUE-jsxp] | |
| [REQ-VUE-nq7r] | |

## Case: two components with the same number of pins

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. A
proposed block holds only the resistors `R15` and `R16`, two pins each.

| Rule | Priority |
|---|---|
| REQ-VUE-gakw When several components of a proposed block share the highest pin count, the block is named after the one whose reference comes first (`R15` before `R16`). | S V1 · W V2 · W V3 |
| [REQ-VUE-x8qv] | |
| [REQ-VUE-35yv] | |
| [REQ-VUE-b1kp] | |

## Case: blocks that share only power

An electronics engineer opens the KiCad demo `complex_hierarchy` without having KiCad installed. The
top level shows the root and the two sub-sheets `ampli_ht_vertical` and `ampli_ht_horizontal`; they
share only `GND`, `+12V`, `HT` and `-VAA`, and no signal.

| Rule | Priority |
|---|---|
| REQ-VUE-yydd When the blocks of a level share no signal, only power, the level says "No signal between these blocks". | S V1 · W V2 · W V3 |
| [REQ-VUE-xqb1] | |
| [REQ-VUE-g46d] | |

## Case: closing without confirming the adjustments

An electronics engineer opens the KiCad demo `ecc83-pp` without having KiCad installed. On the
proposed grouping she moves `C1` to another block and renames a block, then closes the tool without
confirming.

| Rule | Priority |
|---|---|
| REQ-VUE-gnsj Changes made to a grouping that is not confirmed are lost on closing; before closing, the tool says "Unconfirmed changes will be lost" and lets the user confirm them. | W V1 · W V2 · W V3 |
| [REQ-VUE-ymes] | |
| [REQ-VUE-m5qy] | |
| [REQ-VUE-35yv] | |

Dismissed: confirming a grouping while the project is shown as modified — rests on [REQ-VUE-sv2k], out of V1.

## Case: power reaching a proposed block through a pin

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. On the
root sheet, the tool proposes a block holding the diode `D9` and the resistor `R14`; pin 1 of `R14`
is on `VCC` and pin 1 of `D9` on `GND`, while the `VCC` and `GND` power symbols are drawn elsewhere
on the sheet.

| Rule | Priority |
|---|---|
| REQ-VUE-wcq0 A power net enters a proposed block when a pin of one of its components is on that net, wherever the power symbol is drawn. | M V1 · W V2 · W V3 |
| [REQ-VUE-k2z4] | |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-w5w7] | |

## Case: a jumper excluded from the BOM

An electronics engineer opens the KiCad demo `pic_programmer` without having KiCad installed. The
jumper `JP1` is excluded from the BOM, but its pin 1 is wired to `VCC` and its pin 2 to `VCC_PIC`.

| Rule | Priority |
|---|---|
| REQ-VUE-ra4a A symbol excluded from the BOM whose pins are wired is a component: it is counted, listed and checked like the others. | M V1 · W V2 · W V3 |
| [REQ-VUE-vjse] | |
| [REQ-VUE-rcm5] | |

## Case: a tool-made block with nothing in it

An electronics engineer opens the KiCad demo `ecc83-pp` without having KiCad installed. Every
component has at least one signal connection, so no component is connected only to power or ground.

| Rule | Priority |
|---|---|
| REQ-VUE-841f A block the tool creates ("To place", "Power only") is not shown when it would hold no component. | S V1 · S V2 · W V3 |
| [REQ-VUE-296b] | |
| [REQ-VUE-ysd7] | |

## Case: the total of a board with a reused sub-sheet

An electronics engineer opens the KiCad demo `complex_hierarchy` without having KiCad installed. The
root sheet holds 10 components and the sub-sheet file `ampli_ht` (29 components) is used twice, as
`ampli_ht_vertical` and `ampli_ht_horizontal`.

| Rule | Priority |
|---|---|
| REQ-VUE-rd74 The top level shows the board's total number of components, counted as on the cover ([REQ-DOC-9mh1]), next to the project name (`complex_hierarchy`: 68). | S V1 · W V2 · W V3 · C V5 |
| [REQ-VUE-5thg] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-41ey] | |

## Case: no project chosen in a folder with two projects

An electronics engineer opens the folder of the KiCad demo `ecc83` without having KiCad installed.
The tool asks which project to open, `ecc83-pp` or `ecc83-pp_v2`, and she closes the question
without choosing.

| Rule | Priority |
|---|---|
| REQ-VUE-qjb2 When the user closes the "which project?" question without choosing, no project is opened and the tool stays as it was before the folder was chosen. | S V1 · W V2 · W V3 |
| [REQ-VUE-gjkk] | |

## Case: first opening of a project that has no blocks text yet

An electronics engineer opens the folder of the KiCad demo `ecc83-pp` without having KiCad installed.
Nobody has opened this project with the tool before: there is no blocks text in the folder. The tool
drafts one block, `U1 · ECC83`.

| Rule | Priority |
|---|---|
| REQ-VUE-rr3p At the first opening of a project, the tool writes the drafted blocks as text in the project folder, each block marked "Proposed"; from then on the text belongs to the user, and the tool never rewrites it. | M V1 · W V2 · W V3 |
| [REQ-VUE-fvax] | |
| [REQ-VUE-j9t0] | |
| [REQ-VUE-ex5f] | |

## Case: move a component to another block in the text

An electronics engineer has opened the KiCad demo `pic_programmer`; its blocks text is in the project
folder. In the text, she moves the resistor `R14` from its block to another block, saves, and reopens
the project.

| Rule | Priority |
|---|---|
| REQ-VUE-df84 A component moved from one block to another in the text is shown in its new block at the next opening. | M V1 · W V2 · W V3 |
| REQ-VUE-j70k Editing a block in the text leaves its "Proposed" mark in place; only the user removes it. | S V1 · W V2 · W V3 |
| [REQ-VUE-ymes] | |

## Case: rename a block in the text

An electronics engineer has opened the KiCad demo `ecc83-pp`; its blocks text holds the block
`U1 · ECC83`. In the text, she renames it `Ampli` and reopens the project.

| Rule | Priority |
|---|---|
| REQ-VUE-zthj A block renamed in the text is shown with its new name, and its links stay attached to it. | S V1 · W V2 · W V3 |
| [REQ-VUE-x8qv] | |

## Case: a reference in the text that names no component

An electronics engineer has opened the KiCad demo `pic_programmer`; its blocks text is in the project
folder. In the text, she adds `R99` to a block, but the schematic has no component `R99`. She saves and
reopens the project.

| Rule | Priority |
|---|---|
| REQ-VUE-cqcv A reference in the blocks text that names no symbol of the schematic, and no component renumbered since the text named it, is ignored and pointed out with the warning "Not in the schematic", naming the reference and its block; the rest of the text still applies. | S V1 · W V2 · W V3 |

## Case: one component named in two blocks of the text

An electronics engineer has opened the KiCad demo `ecc83-pp`; she has split its components into two
blocks in the text, `Ampli` and `Power`, and named the capacitor `C1` in both. She saves and reopens the
project.

| Rule | Priority |
|---|---|
| REQ-VUE-63gz A component named in two blocks of the text is shown in the first of them in the text, with the warning "In two blocks", naming the component and both blocks. | C V1 · W V2 · W V3 |
| [REQ-VUE-me43] | |

## Case: editing the text while the view is open

An electronics engineer has opened the KiCad demo `ecc83-pp` and keeps the view open. In her editor,
she renames the block `U1 · ECC83` to `Ampli` in the blocks text and saves.

| Rule | Priority |
|---|---|
| REQ-VUE-nyj8 When the blocks text is saved while the view is open, the view shows the change without the project being reopened. | C V1 · W V2 · W V3 |
| [REQ-VUE-zthj] | |

## Case: the author adds a component after the user's corrections

An electronics engineer has corrected the blocks text of the KiCad demo `pic_programmer`. Later, the
author adds a resistor `R22` to the schematic in KiCad and connects it to the nets of one of her blocks.
She reopens the project; her text does not name `R22`.

| Rule | Priority |
|---|---|
| REQ-VUE-w3a8 A component of the schematic that the blocks text names in no block is shown in "To place"; the tool does not add it to the text. | M V1 · W V2 · W V3 |
| REQ-VUE-64bh In a blocks text, a line `block "Ungrouped"` written before the block was renamed designates the block "To place"; the tool writes `block "To place"`. | C V1 · W V2 · W V3 |
| REQ-VUE-a40w When a component has been added to the schematic since the user last saved the blocks text, it is marked "New", and the blocks it connects to are marked "Changed in the schematic"; the marks stay at each opening until the user next saves the blocks text. | M V1 · S V2 · W V3 |
| [REQ-VUE-rr3p] | |

Source: `src/language/blocks-text.ts:37` and `src/language/board.ts:614`, read on 2026-12-18: the mark "Proposed" is kept per block and reaches the page.
| [REQ-VUE-me43] | |

## Case: the author deletes a component the user had moved

An electronics engineer has moved the resistor `R14` to another block in the blocks text of the KiCad
demo `pic_programmer`. Later, the author deletes `R14` from the schematic in KiCad. She reopens the
project; her text still names `R14`.

| Rule | Priority |
|---|---|
| REQ-VUE-1vgf When a component named in the blocks text has been removed from the schematic since the user last saved the blocks text, the block that named it is marked "Changed in the schematic" until the user next saves the blocks text. | M V1 · S V2 · W V3 |
| [REQ-VUE-cqcv] | |

## Case: the author renumbers a component the user had placed

An electronics engineer has placed the resistor `R14` in the block `Power` in the blocks text of the
KiCad demo `pic_programmer`. Later, the author renumbers it `R23` in KiCad. She reopens the project; her
text still names `R14`.

| Rule | Priority |
|---|---|
| REQ-VUE-nf7g When a component named in the blocks text has been renumbered in the schematic, it stays in the block that names its former reference until the text names its new reference; the text is not changed, and the warning "Renumbered in the schematic", naming the former and the new reference, is shown at each opening until then. | S V1 · S V2 · W V3 |
| [REQ-VUE-yrcb] | |
| [REQ-VUE-cqcv] | |
| [REQ-VUE-rr3p] | |

Source: measurement with `kicad-cli` 10.0.9 on a copy of `pic_programmer`, 2026-12-22: a symbol renumbered `R21` to `R30`, and two symbols swapping `R20` and `R21`, keep their identifier (`tstamps`) in the exported netlist; the identifier follows the symbol, not its reference, and nothing else in the netlist changes. The reference was changed in the file where annotation writes it, since `kicad-cli` has no annotation; that the KiCad Annotate tool itself keeps the identifier rests on the KiCad 10.0.8 source read on 2026-12-14, accepted by the PM, not run.

## Case: a sheet block in the blocks text

An electronics engineer has opened the KiCad demo `pic_programmer`: a root sheet and one sub-sheet,
`pic_sockets`, which holds 7 components. In the blocks text, she moves the resistor `R14`, placed on the
root sheet, into the block `pic_sockets`, and renames that block `Sockets`. She saves and reopens the
project.

| Rule | Priority |
|---|---|
| REQ-VUE-9k6v A block that comes from a sheet follows the schematic: moving a component into or out of it, or renaming it, in the blocks text is ignored with the warning "Sheet block: follows the schematic"; only the blocks drafted by the tool are corrected in the text. | M V1 · W V2 · W V3 |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-vabx] | |
| [REQ-VUE-ke63] | |

## Case: schematic changes seen over several openings and by a colleague

An electronics engineer has corrected and saved the blocks text of the KiCad demo `pic_programmer`. On
Tuesday the author adds the resistor `R22` in KiCad. On Wednesday she opens the project, closes it, and
opens it again without touching the text. The same Wednesday, a colleague clones the folder, blocks text
included, and opens the project for the first time.

| Rule | Priority |
|---|---|
| REQ-VUE-yqsr A project whose blocks text has never been saved shows no "New" or "Changed in the schematic" mark. | S V1 · S V2 · W V3 |
| [REQ-VUE-a40w] | |
| [REQ-VUE-1vgf] | |
| [REQ-VUE-rr3p] | |

## Case: a partly unreadable blocks text

An electronics engineer edits the blocks text of the KiCad demo `ecc83-pp`: she leaves a block without a
name and misspells the mark "Proposed" as `Proposd` on another block. She saves and reopens the project.

| Rule | Priority |
|---|---|
| REQ-VUE-cjbn A part of the blocks text that the tool cannot read is ignored and pointed out with the warning "Unreadable line" and its line number; the rest of the text still applies. | S V1 · W V2 · W V3 |
| [REQ-VUE-1kyv] | |
| [REQ-VUE-cqcv] | |

## Case: two components swap references

An electronics engineer has placed the resistor `R14` in the block `Power` and the resistor `R20` in the
block `Sensor` in the blocks text of the KiCad demo `pic_programmer`, and saved it. Later, the author
swaps their numbers in KiCad: the former `R14` is now `R20`, and the former `R20` is now `R14`. She
reopens the project; her text is unchanged.

| Rule | Priority |
|---|---|
| REQ-VUE-8g3w The references of the blocks text designate the components that carried them when the user last saved the text: after two components swap references, each stays in the block that named it, both are marked "Renumbered in the schematic", and the text is not changed. | C V1 · W V2 · W V3 |
| [REQ-VUE-nf7g] | |
| [REQ-VUE-a40w] | |
| [REQ-VUE-rr3p] | |

## Case: read what the author wrote on the schematic

An electronics engineer who has never seen the board opens the KiCad demo `pic_programmer`. The author
filled in the title of the title block, the drawing's identification frame, and placed text notes next to
the parts they describe: "VPP (13V) power" beside the converter `U4`, "8 to 15V" beside the input
connector `P1`, and "Mounting holes" beside the mounting holes, which are not components of any block. She wants to
understand what the board and its blocks are for from the author's own words.

| Rule | Priority |
|---|---|
| REQ-VUE-31mg The view shows, at every level, the title written in the title block of the board's root sheet; when that title is empty, it shows the project name in its place. | S V1 · W V2 · W V3 |
| REQ-VUE-0tmj Each text note the author placed on a sheet is shown, word for word, on the block that holds the component nearest to the note. | S V1 · W V2 · W V3 |
| REQ-VUE-0y5h A note is listed under "Sheet notes", and not on a block, when the part nearest to it belongs to no block, or when the nearest component of another block is less than twice as far from it. | S V1 · W V2 · W V3 |
| REQ-VUE-15qt A note placed on a sheet used several times is shown for each block made from that sheet. | C V1 · W V2 · W V3 |
| REQ-VUE-m1cn A note is shown only at the most detailed level that has a block holding its nearest component, not on the larger blocks that contain that block. | S V1 · W V2 · W V3 |
| [REQ-VUE-5fq4] | |

## Case: say what a block is for

An electronics engineer has corrected the blocks text of the KiCad demo `pic_programmer`. The block of the
converter `U4` is named, but nothing says what it does on the board. She writes one sentence for it, its
role, in the blocks text and saves. Later, the author changes the value of the resistor `R16`, which
belongs to that block. A colleague receives the folder and opens the project: they want to know what the
block is for, and whether the sentence can still be trusted.

| Rule | Priority |
|---|---|
| REQ-VUE-2v14 The user can write, in the blocks text, one sentence stating the role of a block drafted by the tool or of a block that comes from a sheet; the view shows it under the name of the block. | S V1 · W V2 · W V3 |
| REQ-VUE-q4tb The tool never writes a role itself; a block without a role sentence carries no flag, only the information "Role not written" in its box. | S V1 · W V2 · W V3 |
| REQ-VUE-9020 When a block that has a role sentence is marked "Changed in the schematic", or when one of its components has been added, removed or given another value since the user last saved the blocks text, the sentence is marked "To re-read" until the user next saves the blocks text. | S V1 · C V2 · W V3 |
| [REQ-VUE-a40w] | |
| [REQ-VUE-1vgf] | |
| [REQ-VUE-rr3p] | |

## Case: declare where a supply comes from

An electronics engineer looks for the source of the supplies of the KiCad demo `pic_programmer`. The view
shows that `VCC` comes from the regulator `U3`, but says nothing for `VPP`, the 13 V programming voltage:
no pin of the schematic is marked as its power output, and the author only placed on it the KiCad symbol
`PWR_FLAG`, which says that the net is powered without saying by what. She knows that the converter `U4`
makes it. She declares it in the blocks text, on the block of `U4`, and saves. She does the same for
`VCC_PIC`, the supply of the programmed chips, on the block that switches it, and it also feeds the
sub-sheet `pic_sockets`.

| Rule | Priority |
|---|---|
| REQ-VUE-ygs9 The user can declare, in the blocks text, that a block drafted by the tool supplies a power net other than ground; at every level, the block that is or contains it is then drawn as the source of that net's rail, marked "Declared" when "Show origin" is on. | S V1 · S V2 · W V3 |
| REQ-VUE-y6tz A supply declared on a block that has no pin on that power net is ignored, with the warning "Supply not found in this block". | S V1 · W V2 · W V3 |
| REQ-VUE-6c0s A supply declared for a power net that a pin marked as a power output already drives is ignored, with the warning "Source already in the schematic". | C V1 · W V2 · W V3 |
| REQ-VUE-etha When several blocks declare the same power net, each is drawn as a source of its rail, which reaches each block that receives the net and does not declare it. | C V1 · W V2 · W V3 |
| REQ-VUE-m08q A named power net other than ground on which the author placed `PWR_FLAG`, and that has neither a pin marked as a power output nor a declared supply, is listed once under "Unknown source"; no block is flagged for it. | S V1 · W V2 · W V3 |
| [REQ-VUE-q88z] | |
| [REQ-VUE-37mg] | |
| [REQ-VUE-xqb1] | |
| [REQ-VUE-kr0n] | |
| [REQ-VUE-rr3p] | |

## Case: a connector that needs no power

An electronics engineer opens the KiCad demo `pic_programmer`. The block of the serial connector `J1`
receives only ground and is flagged "No power". Nothing was forgotten: the connector only carries signals,
and none of its pins is marked as a power input. She wants the warning only where a component is
waiting for power.

| Rule | Priority |
|---|---|
| REQ-VUE-s9nj When no component of a block flagged "No power" has a pin marked as a power input other than its ground pin, the flag is shown as an information and not as a warning, and says that no component of the block is marked as needing power. | S V1 · W V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-ge2v] | |
| [REQ-VUE-jb6x] | |

## Case: find where to declare a supply the schematic does not source

An electronics engineer opens the KiCad demo `complex_hierarchy`. The view lists `+12V`, the 12 V supply,
under "Unknown source": no pin of the schematic is marked as its power output. The author's schematic shows
that it comes in through the diode `D101`, but she does not know in which block of the view to declare it.
She wants to see which blocks the net reaches, and the line to write, without the tool choosing the source
for her.

| Rule | Priority |
|---|---|
| REQ-VUE-3pya Under "Unknown source", each power net lists the blocks that have a pin on it, with their components on that net, and the line `supplies <net>` ready to copy into the block of its source; the tool never picks that block. | S V1 · W V2 · W V3 |
| [REQ-VUE-m08q] | |
| [REQ-VUE-ygs9] | |
| [REQ-VUE-9k6v] | |

Source: `test/fixtures/complex_hierarchy/ampli_ht.kicad_sch:5947-5958`: the symbol of `R201` carries two instance paths, `R201` for one use and `R301` for the other; `C201`/`C301` and `C203`/`C303` likewise.

## Case: read the named signals that stay inside a block

An electronics engineer opens the KiCad demo `complex_hierarchy`. The author named the input `PIEZO_IN` and
the output `PIEZO_OUT` of the amplifier drawn on the sub-sheet `ampli_ht_vertical`, which holds no sub-sheet
and does not open. Both signals stay inside that block, so no link carries them, and the view shows neither
name. She wants to find the names the author gave, on the block that holds them.

| Rule | Priority |
|---|---|
| REQ-VUE-hzpz A named signal whose pins all belong to one block, and that therefore shows on no link, is listed in the panel of the smallest block that holds it, in name order. | S V1 · W V2 · W V3 |
| [REQ-VUE-g46d] | |
| [REQ-VUE-180t] | |

## Case: see a supply the author marked on a net with no name

An electronics engineer opens the KiCad demo `ecc83-pp`, a valve amplifier. The supply arrives on the
connector `P3`, and the author placed the KiCad symbol `PWR_FLAG` on its net, which says the net is powered,
but gave that net no name. The view states that the author marked no power. She wants to see that a supply
was marked, and where, without the tool inventing a name for it.

| Rule | Priority |
|---|---|
| REQ-VUE-zjms A `PWR_FLAG` on a net with no name is listed under "Unknown source" by the pins of that net, and the "No power" summary line says the check was not made because the marked power net has no name; the tool gives that net no name. | S V1 · W V2 · W V3 |
| [REQ-VUE-7vg5] | |
| [REQ-VUE-jb6x] | |
| [REQ-VUE-180t] | |

## Case: write a role on a block that holds no component

An electronics engineer opens the KiCad demo `pic_programmer` and writes, in the blocks text, a role on the
block "Outside sub-sheets", which the tool builds from the components left on the root sheet. Nothing shows
under the block, and nothing says why. She wants to know that her sentence was not used.

| Rule | Priority |
|---|---|
| REQ-VUE-e9y8 A block of the text that holds no component of the schematic and carries a role is not shown, with the warning "Role ignored", naming the block. | S V1 · W V2 · W V3 |
| [REQ-VUE-2v14] | |

## Case: say what the board does

An electronics engineer opens the KiCad demo `complex_hierarchy` without knowing the board. The page shows
only the schematic's title, "Complex hierarchy: demo"; nothing in the schematic says what the board is for.
She writes in the blocks text the line `purpose Amplifies two commands to high voltage to drive two piezo
actuators, one per channel (vertical and horizontal).` and the sentence shows under the title, at every
level. Without that line, the page tells her which line to add. A second `purpose` line, for example on line
12, is ignored with a warning naming line 12.

| Rule | Priority |
|---|---|
| REQ-VUE-b8ch The blocks text accepts one line `purpose <sentence>`, shown under the board's title at every level. | M V1 · W V2 · W V3 |
| REQ-VUE-645q Without a `purpose` line, the page shows the information "Purpose not written" once, under its title, saying which line to add; the board box then shows no purpose line; the tool never derives the purpose from the design files. | M V1 · W V2 · W V3 |
| REQ-VUE-h7fd A second `purpose` line is ignored, with a text warning that gives its line number. | S V1 · W V2 · W V3 |
| [REQ-VUE-180t] | |

## Case: a box says what its block does

An electronics engineer opens the KiCad demo `complex_hierarchy` and, under "Outside sub-sheets", sees a box
`U101 · 78L05` with "1 components": she has to know the part to know that it is the regulator that makes
`VCC` (5 V) from `+12V`. She writes in the blocks text `block "5 V regulator"`, `U101` and
`role Makes VCC (5 V) from +12V`. The box then shows "5 V regulator", the role, and `U101 · 78L05` on a small
line. Without a role, the box shows "Role not written". The box of the sheet `ampli_ht_vertical` shows its
role, and the small line names the file `ampli_ht.kicad_sch`.

| Rule | Priority |
|---|---|
| REQ-VUE-hh13 The box of a block shows its role under its name when one is written; the number of its components is not in the box. | M V1 · W V2 · W V3 |
| REQ-VUE-297k Without a role, the box of a block shows the information "Role not written"; the tool never writes a role. | M V1 · W V2 · W V3 |
| REQ-VUE-64rp The box of a block carries a small line saying what it is made of: the file of its sheet for a sheet block, the reference and value of the component the tool named it after for a drafted block. | M V1 · W V2 · W V3 |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-2v14] | |
| [REQ-VUE-180t] | |

Source: `src/language/board.ts:581-585`, read on 2026-12-18: a drafted block is named after its member with the most pins, then the first reference in natural order; a block renamed in the text keeps no naming component, so the small line takes it again by the same order.

## Case: read the supplies as rails

An electronics engineer opens the KiCad demo `complex_hierarchy` and opens "Outside sub-sheets". The regulator
`U101 · 78L05` drives `VCC`, which `U102 · ICL7660` receives. Today one arrow is drawn per
receiving block. She wants one line per supply: a rail labelled `VCC` that leaves `U101` and reaches each
block that receives it. Ground is never drawn.

| Rule | Priority |
|---|---|
| [REQ-VUE-q88z] | |
| [REQ-VUE-kr0n] | |
| [REQ-VUE-ygs9] | |
| [REQ-VUE-etha] | |
| [REQ-VUE-xqb1] | |

Source: the page of a copy of `complex_hierarchy`, 2026-12-18: one supply entry `VCC` from `U101 · 78L05` to `U102 · ICL7660` and "Ungrouped", drawn today as 2 arrows (`src/command/layout.ts:132-133`).

## Case: say which way a connector carries its signals

An electronics engineer opens the KiCad demo `complex_hierarchy`. The connector `P102` brings the 12 V in;
the connector `P201`, in the amplifier sheet, receives the command. The schematic does not say which way a
connector carries its signals, and the links have no arrowhead. She writes `connector P102 in` under the
block that holds `P102`: the links of that block are drawn with an arrowhead leaving it. A link with no
written direction keeps no arrowhead. A line `connector P999 in` names a reference that is not in the block,
and is ignored with a warning.

| Rule | Priority |
|---|---|
| REQ-VUE-w64q The blocks text accepts, under a block, a line `connector <reference> in` or `connector <reference> out` for any component of that block; the tool does not check that the component is a connector. | M V1 · W V2 · W V3 |
| REQ-VUE-vfbx The links of a block that holds a connector written `in` are drawn with an arrowhead leaving that block, `out` with an arrowhead toward it; a link with no written direction has no arrowhead. | M V1 · W V2 · W V3 |
| REQ-VUE-55eb A `connector` line that names a reference not held by its block is ignored, with a text warning naming the reference and the block. | S V1 · W V2 · W V3 |
| [REQ-VUE-180t] | |

## Case: tell what kind of function a block is

An electronics engineer opens the KiCad demo `complex_hierarchy`. Among the boxes, nothing tells a supply from
a signal stage. She writes `category power` under the block of `U101`, and `category signal` under the sheet
`ampli_ht_vertical`: each box shows its category as a word and a pictogram. A line `category filter`, which
is not in the list, is ignored with a warning that gives the allowed words. A block with no category shows
none. The list, decided by the PM on 2026-12-18: `power` shows "Power supply", `signal` shows "Signal processing",
`drive` shows "Power stage", `interface` shows "Interface"; their pictograms, changed by the PM on 2026-12-19
(case "tell a category by its shape"), are drawn in one colour: a lightning bolt, a wave ∿, a triangle ▷ and a plug.

| Rule | Priority |
|---|---|
| REQ-VUE-1b37 The blocks text accepts, under a block, one line `category <word>`, the word taken from a short closed list. | M V1 · W V2 · W V3 |
| REQ-VUE-tjs1 The box of a block shows its category as a word and a pictogram; a block with no category, written or by default, shows none. | M V1 · W V2 · W V3 |
| REQ-VUE-pnnh A `category` line whose word is not in the list is ignored, with a text warning that gives the allowed words. | S V1 · W V2 · W V3 |

## Case: split a shared sheet once

An electronics engineer opens the KiCad demo `complex_hierarchy`. The sheet file `ampli_ht.kicad_sch` is
used twice, by `ampli_ht_vertical` (references 2xx) and `ampli_ht_horizontal` (references 3xx). She writes
once, for that sheet file, a block "Low-pass filter" with `R201`, `R202`, `R203`, `C201`, `C202` and
`C203`. Both amplifiers open onto that block: the vertical one with `R201` to `C203`, the horizontal one with
`R301` to `C303`, the components that take the same place in the sheet.

| Rule | Priority |
|---|---|
| REQ-VUE-bf2q The blocks text can split a sheet file into blocks, written once with the references of one of its uses; every sheet block that uses that file opens onto the same blocks, with its own references. | M V1 · W V2 · W V3 |
| REQ-VUE-rr36 A reference of the split that matches no component of one use of the sheet is shown in the warning "Not in this use", naming the sheet block. | S V1 · W V2 · W V3 |
| [REQ-VUE-43pv] | |
| [REQ-VUE-1h6w] | |
| [REQ-VUE-9k6v] | |

## Case: see that a signal has no name

An electronics engineer opens a KiCad project where a link between two blocks carries signals the author
named and one he did not. She wants to see that this signal exists and has no name, without the tool giving it
one. The view already does so: the link reads the pins of that signal after the names, and its details list "Unnamed
signal" with its pins (`src/command/layout.ts:106-110`, `src/page/view.ts:212`).

| Rule | Priority |
|---|---|
| [REQ-VUE-dea6] | |
| [REQ-VUE-367c] | |
| [REQ-VUE-180t] | |

## Case: read the details of a block and the exchanges of a level

An electronics engineer opens the KiCad demo `complex_hierarchy`. The supplies, the inner signals and the
components sit in lists beside the diagram, apart from the boxes. She selects the box `U101 · 78L05`: its
details open next to it, and each line says whether it was read from the schematic or written in the blocks
text. Under the diagram, a table lists the exchanges of the level: one row per link with its two blocks and
its signals, one row per rail with its source and the blocks it reaches.

| Rule | Priority |
|---|---|
| REQ-VUE-wxd9 Under the diagram of a level, a table lists its exchanges: one row per link, with its two blocks and its signals, then one row per rail, with its source and the blocks it reaches. | M V1 · W V2 · W V3 |
| REQ-VUE-391a With the switch "Show origin" on, each line of the details of a selected block says whether it was read from the schematic or written in the blocks text; with the switch off, no line of the details says it. | S V1 · W V2 · W V3 |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-hzpz] | |

## Case: a connector line on any part

An electronics engineer opens the KiCad demo `complex_hierarchy` and writes `connector U101 in` under the block
"5 V regulator", which holds the regulator `U101`. `U101` is not a connector, but she knows that the 12 V comes
in there. The tool has no rule for telling a connector in V1, so it takes her word: the links of that block are
drawn with an arrowhead leaving it.

| Rule | Priority |
|---|---|
| [REQ-VUE-w64q] | |
| [REQ-VUE-vfbx] | |

## Case: two connectors disagree on one link

An electronics engineer opens the KiCad demo `complex_hierarchy`. She writes `connector P102 in` under the block
that holds `P102`, and, under the block across the link, a connector of that block written `out`. Each line
says the signals go one way, and they disagree. The link is drawn with no arrowhead, and a warning names both
connectors.

| Rule | Priority |
|---|---|
| REQ-VUE-egqs When the directions written for the connectors of one link disagree, the link has no arrowhead, and a text warning "Directions disagree" names the link and the connectors. | S V1 · W V2 · W V3 |
| [REQ-VUE-vfbx] | |

## Case: a connector that carries signals both ways

An electronics engineer opens the KiCad demo `pic_programmer`. The serial connector `J1 · DB9-FEMAL` carries
signals from the computer and back. She writes `connector J1 both` under its block: the links of that block are
drawn with an arrowhead at each end.

| Rule | Priority |
|---|---|
| REQ-VUE-mn9p The blocks text accepts `connector <reference> both`; the links of that block are drawn with an arrowhead at each end. | C V1 · W V2 · W V3 |

## Case: a direction seen from the level above

An electronics engineer opens the KiCad demo `complex_hierarchy`. She writes `connector P201 in` under a block of
the split `ampli_ht_vertical`. At the root level, the box `ampli_ht_vertical` holds `P201` through that block.
The links of `ampli_ht_vertical` that carry a signal of `P201` show the same arrowhead at the root level.

| Rule | Priority |
|---|---|
| REQ-VUE-s01v A written direction holds at every level: a link carries the arrowhead when one of its signals reaches the connector, whichever block holds it at that level. | S V1 · W V2 · W V3 |

## Case: a connector renumbered in the schematic

An electronics engineer opens the KiCad demo `complex_hierarchy`, whose blocks text holds `connector P102 in`.
The author renumbers `P102` to `P110` (assumption) in the schematic. The direction stays on the connector, and
she sees the same warning as for any reference of the text that was renumbered or removed.

| Rule | Priority |
|---|---|
| REQ-VUE-wnq4 The reference of a `connector` line follows the rules of the references of the blocks text: a renumbered connector keeps its direction until the text names its new reference, and a reference that names no component is pointed out as "Not in the schematic". | S V1 · W V2 · W V3 |
| [REQ-VUE-nf7g] | |
| [REQ-VUE-cqcv] | |

## Case: the same line written twice

An electronics engineer opens the KiCad demo `complex_hierarchy`. Under the block of `U101`, she writes
`category power` on line 4 (assumption) and `category signal` on line 6. Under another block she writes
`connector P102 in` and later `connector P102 out`. The first line of each pair applies; the second is ignored,
with a warning that gives its line number.

| Rule | Priority |
|---|---|
| REQ-VUE-fs5h A second `category` line for a block, or a second `connector` line for the same reference, is ignored, with a text warning giving its line number. | S V1 · W V2 · W V3 |

## Case: a line outside any block

An electronics engineer opens the KiCad demo `complex_hierarchy` and writes `connector P102 in` at the top of the
blocks text, before any `block` line. No block is there to hold it: the line is unreadable, and pointed out as
such with its number.

| Rule | Priority |
|---|---|
| [REQ-VUE-cjbn] | |

## Case: a shared sheet split with both uses mixed

An electronics engineer opens the KiCad demo `complex_hierarchy`. She splits the sheet file `ampli_ht.kicad_sch`
and, in its block "Low-pass filter", writes `R201` and `R302`: `R201` belongs to the vertical use, `R302` to the
horizontal one. The split takes the use of the first reference it names; `R302` is ignored, with a warning.

| Rule | Priority |
|---|---|
| REQ-VUE-q4mf A split of a sheet file follows the use of the first reference it names; a reference of another use of that file is ignored, with the text warning "Other use of the sheet" naming it. | S V1 · W V2 · W V3 |
| [REQ-VUE-bf2q] | |

## Case: what is written once applies to every use

An electronics engineer opens the KiCad demo `complex_hierarchy`. In the split of `ampli_ht.kicad_sch`, written
with the references of `ampli_ht_vertical`, she gives "Low-pass filter" a role and the category `signal`, and
writes `connector P201 in`. In `ampli_ht_horizontal`, the same block shows the same role and category, and
`P301`, the connector at the same place, carries the direction.

| Rule | Priority |
|---|---|
| REQ-VUE-a2t8 The role, category and connector lines of a split sheet file apply to every use of that file, each connector through the component at the same place in the sheet. | S V1 · W V2 · W V3 |
| [REQ-VUE-bf2q] | |

## Case: a rail that comes from another level

An electronics engineer opens the KiCad demo `complex_hierarchy` and opens `ampli_ht_vertical`, split into
blocks. Some of them receive `-VAA`, whose source, `U102 · ICL7660`, sits in "Outside sub-sheets". The rail enters
the level from its edge, labelled `-VAA` and "from U102 · ICL7660", and reaches each block that receives it.

| Rule | Priority |
|---|---|
| REQ-VUE-y1bm A supply net whose source is not at the displayed level is drawn as a rail entering from the edge of the level, labelled with the net's name and its source block, and reaching each block of the level that receives it. | S V1 · W V2 · W V3 |
| [REQ-VUE-q88z] | |

Source: the page of a copy of `complex_hierarchy`, 2026-12-18: `ampli_ht_vertical` receives `+12V`, `HT` and `-VAA`; the only supply with a source is `-VAA`, from `U102 · ICL7660` in "Outside sub-sheets"; `+12V` has no source.

## Case: the rows of the exchanges table

An electronics engineer opens the KiCad demo `complex_hierarchy` at its root level. Under the diagram, the
exchanges table lists the links between "Outside sub-sheets", `ampli_ht_vertical` and `ampli_ht_horizontal`, then
the rail `VCC`. Each link row shows its signals as the link does, unnamed signals given by their pins. The link
rows come in the natural order of their first block, then of their second; the rail rows in the natural order
of their net. Every link and rail is listed, whatever their number. On `ecc83`, whose one block `U1 · ECC83`
exchanges nothing, the table gives way to the sentence "No exchange at this level".

| Rule | Priority |
|---|---|
| REQ-VUE-ya6h A row of the exchanges table shows the signals of its link as the link does, unnamed signals given by their pins. | S V1 · W V2 · W V3 |
| REQ-VUE-3p6h A level with no link and no rail shows "No exchange at this level" in place of the exchanges table. | S V1 · W V2 · W V3 |
| REQ-VUE-0fya The link rows of the exchanges table come in the natural order of their first block, then of their second block; the rail rows in the natural order of their net. | S V1 · W V2 · W V3 |
| REQ-VUE-6ed3 The exchanges table lists every link and every rail of the level, with no limit on their number. | C V1 · W V2 · W V3 |
| [REQ-VUE-wxd9] | |
| [REQ-VUE-b1kp] | |

Source: the page of a copy of `ecc83`, 2026-12-18: its two projects have one block `U1 · ECC83` at the top level, 0 links and 0 supplies.

## Case: several unnamed signals on one link

An electronics engineer opens a KiCad project where a link carries 3 unnamed signals (assumption). Selecting the
link lists them in the natural order of their smallest component reference, then of its pin number.

| Rule | Priority |
|---|---|
| REQ-VUE-ffnj In the details of a link, the unnamed signals come in the natural order of their smallest component reference, then of its pin number. | C V1 · W V2 · W V3 |
| [REQ-VUE-367c] | |

## Case: a long role

An electronics engineer opens the KiCad demo `complex_hierarchy` and writes a role of 300 characters (assumption)
for "5 V regulator". The box shows its first 80 characters followed by "…"; the details of the block show the
whole role.

| Rule | Priority |
|---|---|
| REQ-VUE-vfpj A role longer than 80 characters is cut in the box after its 80th character, followed by "…"; the details of the block then show it whole, and show no role when the box shows it whole. | S V1 · W V2 · W V3 |
| REQ-VUE-a54h The details of a block show only what its box does not: its components, its power nets, and its role when the box cut it; its notes, its flags and its shared-file mark stay on the box. | S V1 · W V2 · W V3 |

## Case: the small line of the other blocks

An electronics engineer opens the KiCad demo `complex_hierarchy`. The block "To place" is neither a sheet nor
named after a component. Its small line gives its first 3 references in natural order, then "+N" for the others.
A block written in the text whose components were all removed from the schematic shows "No component".

| Rule | Priority |
|---|---|
| REQ-VUE-51ef A block that is neither a sheet block nor named after a component carries, on its small line, its first 3 references in natural order, then "+N" for the others; a block with no component carries "No component". | S V1 · W V2 · W V3 |
| [REQ-VUE-64rp] | |

## Case: no role asked of "To place"

An electronics engineer opens the KiCad demo `complex_hierarchy`. The block "To place" gathers what the tool
could not tie to a function: it is not a function, and no role is expected of it. Its box shows no "Role not
written".

| Rule | Priority |
|---|---|
| REQ-VUE-e3nk The block "To place" does not show "Role not written". | S V1 · W V2 · W V3 |
| [REQ-VUE-297k] | |

## Case: a role written over several lines

An electronics engineer opens the KiCad demo `complex_hierarchy` and writes, under "5 V regulator",
`role Makes VCC (5 V)` and, on the next line, `role from +12V`. The role reads "Makes VCC (5 V) from +12V".

| Rule | Priority |
|---|---|
| REQ-VUE-mqna Several `role` lines of a block are joined, in their order, into one role. | S V1 · W V2 · W V3 |

Source: `src/language/blocks-text.ts:40`, read on 2026-12-18: the role lines of a block are already joined with a space.

## Case: an empty or misplaced purpose

An electronics engineer opens the KiCad demo `complex_hierarchy`. She writes `purpose` with no sentence: the page
shows "Purpose not written", and a warning gives the line number of the empty line. Later she writes the
`purpose` line inside the section of "5 V regulator": it is still the board's purpose. When the author deletes
the sheet `ampli_ht_horizontal`, the purpose is not marked "To re-read": it says what the board is for, not what
it is made of.

| Rule | Priority |
|---|---|
| REQ-VUE-9jv5 A `purpose` line with no sentence counts as no purpose, with a text warning giving its line number. | S V1 · W V2 · W V3 |
| REQ-VUE-c8vq A `purpose` line is the board's purpose wherever it stands in the blocks text. | C V1 · W V2 · W V3 |
| REQ-VUE-nw0y The purpose is never marked "To re-read". | C V1 · W V2 · W V3 |
| [REQ-VUE-645q] | |

## Case: describing a sheet block

An electronics engineer opens the KiCad demo `complex_hierarchy` and writes `category signal` under the sheet
block `ampli_ht_vertical`, then `connector P201 in`. A sheet block follows the schematic for what it holds, but
describing it changes nothing it holds: both lines apply, as a role does.

| Rule | Priority |
|---|---|
| REQ-VUE-zv4b The `role`, `category` and `connector` lines are accepted under a sheet block. | S V1 · W V2 · W V3 |
| [REQ-VUE-9k6v] | |
| [REQ-VUE-2v14] | |

## Case: a category on an empty block

An electronics engineer opens the KiCad demo `pic_programmer` and writes `category power` under the block "Outside
sub-sheets", which holds no component there. The block is not shown, and a warning names it, as for a role.

| Rule | Priority |
|---|---|
| REQ-VUE-9pah A block of the text that holds no component of the schematic and carries a category is not shown, with the warning "Category ignored", naming the block. | S V1 · W V2 · W V3 |
| [REQ-VUE-e9y8] | |

## Case: where the lines of a drafted block come from

An electronics engineer opens the KiCad demo `complex_hierarchy` for the first time. The tool writes the block
`U101 · 78L05` in the blocks text, marked "Proposed". She selects it: its lines say "drafted by the tool". Once she
removes the mark "Proposed", its lines say "written in the blocks text".

| Rule | Priority |
|---|---|
| REQ-VUE-ab79 With the switch "Show origin" on, in the details of a block still marked "Proposed", the lines the tool wrote say "drafted by the tool". | C V1 · W V2 · W V3 |
| [REQ-VUE-391a] | |
| [REQ-VUE-rr3p] | |

## Case: the board and its outside

Looks like: [Level 1](assets/proto-level-1-board-and-outside.png) and the outside boxes of
[Level 2](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens the KiCad demo `complex_hierarchy` and wants to know what the board is for and what it
talks to, before its blocks. She wrote `connector P102 in` (the 12 V terminal), `connector P101 in` (the high voltage
`HT`), and, in the amplifier sheet used twice, `connector P201 in` and `connector P202 out`, whose copies are `P301` and
`P302`. The view opens on the board as one box, `Complex hierarchy: demo` with its 68 components, surrounded by six
dashed boxes outside the board: `P102 · CONN_2` and `P101 · CONN_2` bring `12Vext` and `HT`, `P201` and `P301` bring
`PIEZO_IN`, `P202` and `P302` take `PIEZO_OUT`. Once she writes `outside P102 "12 V supply"`, that box reads
"12 V supply". On the blocks level, the same boxes sit above the board frame: `P102` feeds "Entrée 12 V", `P202` leaves
`ampli_ht_vertical`. `J1 · DB9-FEMAL` of `pic_programmer`, with no `connector` line, gives no box.

| Rule | Priority |
|---|---|
| REQ-VUE-0kdr The view opens on a first level, "The board and its outside", where the board is one box carrying its title and its number of components, counted as on the cover ([REQ-DOC-9mh1]), its purpose shown only under the title of the page; selecting it opens the blocks level. | M V1 · W V2 · W V3 · C V5 |
| REQ-VUE-gerw Each connector written `in`, `out` or `both` gives a box outside the board, drawn dashed with the pictogram ┄ and the words "Outside the board", never told apart by colour alone. | M V1 · W V2 · W V3 |
| REQ-VUE-mqp5 A connector in a sheet used several times gives one outside box per copy. | M V1 · W V2 · W V3 |
| REQ-VUE-374g An outside box carries the reference and the value of its connector, unless a line `outside <reference> "<name>"` under the block names it; its second line reads "On connector <reference>", unless its name already starts with that reference. The tool never invents its name. | M V1 · W V2 · W V3 |
| REQ-VUE-5pnh The link between an outside box and the board carries the names of the signals on the connector's pins, with the arrowhead of the written direction. | M V1 · W V2 · W V3 |
| REQ-VUE-n3pn On the blocks level, an outside box that is a power entry (its connector written `in` or `both`, in a block that is the source of a rail, read or declared) sits above the board frame, any other outside box below it, each linked to the block that holds its connector. | M V1 · W V2 · W V3 |
| REQ-VUE-nr5f The exchanges table of the first level has one row per outside box: from, to, signal and direction. | W V1 · W V2 · W V3 |
| REQ-VUE-aqsf A connector with no written direction gives no outside box. | M V1 · W V2 · W V3 |
| [REQ-VUE-w64q] | |
| [REQ-VUE-vfbx] | |
| [REQ-VUE-egqs] | |
| [REQ-VUE-s01v] | |

Verified on 2026-12-19: `P201` carries `PIEZO_IN` and `P202` carries `PIEZO_OUT` in `ampli_ht.kicad_sch`, read in the netlist of `complex_hierarchy` by the tests of T39 and T46.

## Case: the blocks of the root sheet

Looks like: [Level 2](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens the blocks of `complex_hierarchy`. Ten components sit on the root sheet, outside the
sub-sheets; she grouped them into "Entrée 12 V", "Régulateur 5 V", "Alimentation négative" and "Entrée haute tension".
The root level shows these four blocks next to `ampli_ht_vertical` and `ampli_ht_horizontal`, with the rails `+12V`,
`VCC`, `-VAA` and `HT` going straight from the supplies to the amplifiers; there is no block "Outside sub-sheets".
Before she writes anything, the proposed blocks `D101 · 1N4007`, `U101 · 78L05`, `U102 · ICL7660` and "To place"
sit there instead. On `pic_programmer`, the 50 components of the root sheet give their blocks next to `pic_sockets`.

| Rule | Priority |
|---|---|
| [REQ-VUE-vabx] | |
| [REQ-VUE-ke63] | |
| [REQ-VUE-hyrv] | |
| [REQ-VUE-w3a8] | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-g46d] | |

## Case: tell a category by its shape

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens the KiCad demo `complex_hierarchy`. She writes `category power` under the block of
`U101`, the 5 V regulator, and `category signal` under the sheet `ampli_ht_vertical`. At a glance, before reading
any text, she tells the supply from the signal stage: the box of `U101` has a thick bar on its left edge, the box of
`ampli_ht_vertical` a plain thin border. A block with `category drive` has a very thick border, a block with
`category interface` rounded corners, and a block with no category a plain thin border. The shape adds to the word
and the pictogram, never replaces them, and reads without colour. A legend on the page shows each shape with its word
and pictogram, and the dashed box "Outside the board". In the fixed test set, no blocks text holds a `category`
line: the shapes appear only once the user writes one.

| Rule | Priority |
|---|---|
| REQ-VUE-ptxt The box of a block with the category `power` has a thick bar on its left edge. | M V1 · W V2 · W V3 |
| REQ-VUE-22kc The box of a block with the category `drive` has a very thick border all around. | M V1 · W V2 · W V3 |
| REQ-VUE-9rwf The box of a block with the category `interface` has rounded corners. | M V1 · W V2 · W V3 |
| REQ-VUE-e6f4 The box of a block with the category `signal`, or with no category, has a thin border and square corners. | M V1 · W V2 · W V3 |
| REQ-VUE-x6z3 The page shows a legend of what the shown level draws: each category shape drawn, with its word and pictogram, the dashed box "Outside the board" when an outside box is drawn, and each kind of stroke drawn, with its word. | M V1 · W V2 · W V3 |
| REQ-VUE-f7y3 The four category pictograms are drawn in one colour: a lightning bolt for `power`, a wave ∿ for `signal`, a triangle ▷ for `drive`, a plug for `interface`. | M V1 · W V2 · W V3 |
| [REQ-VUE-1b37] | |
| [REQ-VUE-tjs1] | |
| [REQ-VUE-gerw] | |

## Case: tell a rail from a signal by its stroke

Looks like: [Legend](assets/proto-legend.png) and [Level 2](assets/proto-level-2-functional-blocks.png), in
"Reference rendering".

An electronics engineer opens `complex_hierarchy` with its blocks written. The rail `-VAA` leaves "Alimentation négative"
as a thick stroke labelled "-VAA · power", and splits toward the two amplifiers: a filled dot marks each branch, and
an arrowhead each amplifier it reaches. The signal `PIEZO_IN` comes from outside the board onto `ampli_ht_vertical`
as a thin stroke labelled "PIEZO_IN · signal · in". Where two strokes cross without a dot, they are not connected. A
link that carries only unnamed signals is dotted; in the fixed test set, no link does (`complex_hierarchy` 0 links,
`ecc83-pp` 0, `pic_programmer` 2 links, both with named signals). In the exchanges table, the row of `VCC` reads
"power" in a column "Kind".

| Rule | Priority |
|---|---|
| REQ-VUE-4d8c A rail and the link of a power entry are drawn with a thick stroke, a link of signals with a thin stroke. | M V1 · W V2 · W V3 |
| REQ-VUE-6yzw Each link and each rail carries, under its name, the word of its kind, "power" or "signal", so the kind never rests on the stroke alone; the link of a power entry is of kind "power". | M V1 · W V2 · W V3 |
| REQ-VUE-4j1x When a direction is written, the word of the direction, "in", "out" or "both", follows the word of the kind. | S V1 · W V2 · W V3 |
| REQ-VUE-w85g A rail has an arrowhead toward each block it reaches. | S V1 · W V2 · W V3 |
| REQ-VUE-jpn9 A filled dot marks each point where a rail branches; two strokes that cross without a dot are not connected. | M V1 · W V2 · W V3 |
| REQ-VUE-rmez A link that carries only unnamed signals is drawn dotted. | S V1 · W V2 · W V3 |
| REQ-VUE-gxx9 The exchanges table has a column "Kind" that reads "power" or "signal" on each row. | S V1 · W V2 · W V3 |
| [REQ-VUE-q88z] | |
| [REQ-VUE-xqb1] | |
| [REQ-VUE-vfbx] | |
| [REQ-VUE-s01v] | |
| [REQ-VUE-dea6] | |
| [REQ-VUE-3eqh] | |
| [REQ-VUE-x6z3] | |

## Case: read the diagram from top to bottom

Looks like: [Level 2](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens the KiCad demo `complex_hierarchy`. The top row holds the sources of rails:
`U101 · 78L05`, which supplies `VCC`, then to its right `U102 · ICL7660`, which makes `-VAA` from `VCC`; the rail
`VCC` runs along that row from one to the other. The two amplifiers sit below. The 12 V supply from outside the board
enters from above the frame; the commands `PIEZO_IN` and the outputs `PIEZO_OUT` sit below it. On `pic_programmer`,
`U3 · 7805` (`VCC`) is alone on the top row; `ecc83-pp` has no rail, and all its blocks sit on one row.

| Rule | Priority |
|---|---|
| REQ-VUE-efsf The diagram of a level reads from top to bottom: the blocks that are the source of a rail sit on the top row, the other blocks below. | M V1 · W V2 · W V3 |
| REQ-VUE-8bmc On the top row, a source sits to the left of a source it supplies. | S V1 · W V2 · W V3 |
| REQ-VUE-pd9z A rail between two sources of the top row runs along that row. | C V1 · W V2 · W V3 |
| [REQ-VUE-n3pn] | |
| [REQ-VUE-q88z] | |
| [REQ-VUE-ygs9] | |
| [REQ-VUE-7xp9] | |

## Case: see where each part of a box comes from

Looks like: [Level 2, origin shown](assets/proto-level-2-origin-shown.png) and
[Read or written](assets/proto-read-or-written.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with its blocks written, and turns on "Show origin". Each box gains
a last line: "Régulateur 5 V" reads `Name: ▲ written · Role: ▲ written · Category: ■ read · Components: ■ read · Supply: ■ read`, the
outside box "Alimentation 12 V" reads `Name: ▲ written · Connector: ■ read`. In the exchanges table, the row of `VCC`
reads "Source: ■ read (power output pin of U101)", and the row of `+12V`, declared in the text, "Source: ▲ written".
A block still marked "Proposed" shows "◇ drafted" for what the tool wrote. When the page opens, the switch is off.

| Rule | Priority |
|---|---|
| REQ-VUE-tct1 Each level has a switch "Show origin", off when the page opens. | S V1 · W V2 · W V3 |
| REQ-VUE-6sbq With the switch on, each block box gains a last line giving the origin of each of its parts: name, role, category, components and supply. | S V1 · W V2 · W V3 |
| REQ-VUE-62db With the switch on, each outside box gives the origin of its name and of its connector. | S V1 · W V2 · W V3 |
| REQ-VUE-ydww An origin is shown as a word with a pictogram of its own shape, never by colour alone: "■ read", "▲ written", "◇ drafted". | S V1 · W V2 · W V3 |
| REQ-VUE-71q4 With the switch on, the exchanges table has a column "Origin" giving the origin of the source and of the receivers of each row. | S V1 · W V2 · W V3 |
| [REQ-VUE-391a] | |
| [REQ-VUE-ab79] | |
| [REQ-VUE-ygs9] | |

## Case: what comes in, what the board makes, what goes out

Looks like: [Board purpose](assets/proto-board-purpose.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with its blocks written, among them `connector P102 in`,
`connector P101 in`, `connector P201 in`, `connector P301 in`, `connector P202 out` and `connector P302 out`. Under
the purpose of the board, on the first level, three columns explain the board in sentences, for a reader who knows no
electronics; the drawing and the exchanges table already list the signals, so the columns name none. "What comes in"
says that power comes from "Alimentation 12 V", on connector P102, then gives the role written under "Entrée 12 V",
which holds it; it says the same of "Source haute tension" on P101, and that connectors P201 and P301 come in. It
explains once what a connector is. "What it makes" explains once what a rail is, then says that VCC is made by
`U101 · 78L05` and -VAA by `U102 · ICL7660`, each followed by the role written under its block when there is one.
"What goes out" says that connectors P202 and P302 go out. When she writes `explain in "The board takes 12 V and a high
voltage, and two commands to amplify."`, that sentence replaces the assembled ones in "What comes in"; `explain makes`
and `explain out` do the same for the two other columns. The rail `+12V` is declared by "Entrée 12 V", which holds
`P102` written `in`, a power entry, so it sits under "What comes in", not "What it makes"; on the blocks level, the box
of `P102` sits above the frame, its link "12Vext · power" drawn thick, although `12Vext` itself is no power net. With no connector written, as in the fixed test set,
"What comes in" and "What goes out" say which line to add; "What it makes" still lists `VCC` and `-VAA` on
`complex_hierarchy`, `VCC` from `U3 · 7805` on `pic_programmer`, and nothing on `ecc83-pp`.

| Rule | Priority |
|---|---|
| REQ-VUE-8txh Under the purpose of the board, on the first level, "What comes in" explains in sentences, to a reader who knows no electronics, each connector written `in` or `both`: the name of its outside box and its reference, then the role written under the block that holds it; it names no signal. | M V1 · W V2 · W V3 |
| REQ-VUE-gndm "What it makes" explains in sentences each rail whose source is a pin marked as a power output, as a supply the board makes itself, with its source block and the role written under it. | M V1 · W V2 · W V3 |
| REQ-VUE-mcgv "What goes out" explains in sentences each connector written `out`, as "What comes in" does; a connector written `both` is explained only in "What comes in". | M V1 · W V2 · W V3 |
| REQ-VUE-ne0f A generic technical word the columns use, "connector" or "rail", is explained once on the level by a fixed sentence of the tool; every word proper to the project comes from the schematic or the blocks text. | W V1 · W V2 · W V3 |
| REQ-VUE-az4c A line `explain in "<text>"`, `explain makes "<text>"` or `explain out "<text>"` in the blocks text replaces the assembled sentences of its column with that text. | S V1 · W V2 · W V3 |
| REQ-VUE-hra2 Connectors of one column that carry the same signals share one line, their references in natural order. | S V1 · W V2 · W V3 |
| REQ-VUE-mcs4 An empty column says which line to write to fill it, and guesses nothing. | M V1 · W V2 · W V3 |
| REQ-VUE-3z5m A rail declared in the blocks text sits under "What comes in" when the block that declares it holds a power entry, and under "What it makes" otherwise. | S V1 · W V2 · W V3 |
| [REQ-VUE-b8ch] | |
| [REQ-VUE-645q] | |
| [REQ-VUE-0kdr] | |
| [REQ-VUE-gerw] | |
| [REQ-VUE-374g] | |
| [REQ-VUE-q88z] | |
| [REQ-VUE-180t] | |

## Case: a category read by default

Looks like: [Read or written](assets/proto-read-or-written.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes nothing. The proposed block `U101 · 78L05` shows
"Power supply" with its thick bar, its origin "■ read": the 78L05 has a pin marked as a power output. She then writes
`category signal` under that block, and that line wins. Under a block "Connecteurs" holding only `P201` and
`P202`, she writes `connector P201 in` and `connector P202 out`: the block shows "Interface". Nothing in the
schematic tells a connector apart (the fixed test set names them `CONN_1`, `CONN_2`, `DB9`), so only the written
`connector` lines count. In the fixed test set, with no blocks text, the default `power` goes to `U101 · 78L05` and
`U102 · ICL7660` on `complex_hierarchy`, to `U3 · 7805` on `pic_programmer`, and to no block on `ecc83-pp`, whose
only power output is a `PWR_FLAG`; the default `interface` goes to no block.

| Rule | Priority |
|---|---|
| REQ-VUE-s84r A block with no `category` line that holds a component with a pin marked as a power output shows the category `power`, its origin "read". | M V1 · W V2 · W V3 |
| REQ-VUE-t5pn A block with no `category` line whose components all have a `connector` line shows the category `interface`, its origin "written". | S V1 · W V2 · W V3 |
| REQ-VUE-d3n5 A `category` line replaces the category by default. | M V1 · W V2 · W V3 |
| [REQ-VUE-tjs1] | |
| [REQ-VUE-1b37] | |
| [REQ-VUE-q88z] | |
| [REQ-VUE-w64q] | |
| [REQ-VUE-6sbq] | |
| [REQ-VUE-ydww] | |

## Case: a connector with only unnamed signals

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `ecc83-pp`, a tube preamplifier. Its input connector `P1`, of value `IN`, has two pins:
one on `GND`, the other on a net with no name. She writes `connector P1 in` and `connector P2 in` under the block
that holds them; `P2` also has one pin on `GND` and one on another net with no name. On the blocks level, the box
"P1 · IN" is linked to the board by a dotted link reading the pins of its unnamed signal. On the first level, "What comes in" shows a
row for "P1 · IN" with those pins, and a second row for `P2`: each carries one unnamed signal, but they are not on the same net,
so they do not share a line.

| Rule | Priority |
|---|---|
| REQ-VUE-0j82 A row of "What comes in" or "What goes out" shows the signals of its connector as its link does, unnamed signals given by their pins. | W V1 · W V2 · W V3 |
| REQ-VUE-j8zd Two connectors carry the same signals when they carry the same names; unnamed signals are the same only when they are on the same nets. | S V1 · W V2 · W V3 |
| [REQ-VUE-8txh] | |
| [REQ-VUE-hra2] | |
| [REQ-VUE-rmez] | |
| [REQ-VUE-ya6h] | |
| [REQ-VUE-374g] | |

## Case: a connector that carries a power net among its signals

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `pic_programmer`, a PIC programmer. The socket `P2`, in the sheet `pic_sockets`,
hands the chip under programming its supply `VCC_PIC` together with `DATA-RB7`, `CLOCK-RB6` and `VPP-MCLR`. She
writes `connector P2 out` under `pic_sockets`. That block makes no rail and declares none, so `P2` is no power entry:
its box sits below the board frame, and its link, drawn thin, reads "signal" and names `VCC_PIC` among its signals.

| Rule | Priority |
|---|---|
| REQ-VUE-dpm0 The link of an outside box that is not a power entry is of kind "signal", even when it carries a power net, which it names among its signals. | S V1 · W V2 · W V3 |
| [REQ-VUE-n3pn] | |
| [REQ-VUE-6yzw] | |
| [REQ-VUE-4d8c] | |
| [REQ-VUE-5pnh] | |
| [REQ-VUE-zv4b] | |

## Case: sources of rails that do not supply each other

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype. "Entrée 12 V" (`D101`,
`P102`) declares `+12V`; `U101 · 78L05` makes `VCC` from `+12V`; `U102 · ICL7660` makes `-VAA` from `VCC`;
"Entrée haute tension" (`P101`) declares `HT` and is supplied by none of them. On the top row, each source stays to
the left of the sources it supplies, and the others follow the natural order of their smallest reference: "Entrée 12 V"
(`D101`), "Entrée haute tension" (`P101`), `U101 · 78L05`, `U102 · ICL7660`. The order does not move when she
reorders the blocks text.

| Rule | Priority |
|---|---|
| REQ-VUE-9w0k Sources of rails that do not supply each other sit on the top row in the natural order of their smallest reference. | S V1 · W V2 · W V3 |
| [REQ-VUE-efsf] | |
| [REQ-VUE-8bmc] | |
| [REQ-VUE-ygs9] | |

## Case: two outside names for one connector

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy`. Under the block that holds `P102`, the 12 V input connector, she
writes `connector P102 in`, then `outside P102 "12 V"`, and further down `outside P102 "Alim"`. The box of `P102`
reads "12 V". The second line is ignored, and a text warning gives its line number.

| Rule | Priority |
|---|---|
| REQ-VUE-n18s A second `outside` line for the same reference is ignored, with a text warning giving its line number. | S V1 · W V2 · W V3 |
| [REQ-VUE-374g] | |
| [REQ-VUE-fs5h] | |

## Case: an outside name with no direction

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy`. Under the block that holds `P101`, the high-voltage input
connector, she writes `outside P101 "HT"` and no `connector` line. `P101` has no written direction, so it gives no
outside box, and the name "HT" is shown nowhere. A text warning "Outside name ignored" names `P101`, gives the line
number and says which line to add: `connector P101 in`, `out` or `both`.

| Rule | Priority |
|---|---|
| REQ-VUE-r0at An `outside` line for a reference with no written direction is ignored, with the text warning "Outside name ignored" naming the reference, giving its line number and the `connector` line to add. | S V1 · W V2 · W V3 |
| [REQ-VUE-aqsf] | |
| [REQ-VUE-374g] | |

## Case: an unknown direction word

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes `connector P102 inward` under the block that holds
`P102`. The word `inward` is not a direction: the line is ignored, so `P102` has no written direction and gives no
outside box, and a text warning gives its line number and the allowed words, `in`, `out` and `both`.

| Rule | Priority |
|---|---|
| REQ-VUE-1mt4 A `connector` line whose direction is not `in`, `out` or `both` is ignored, with a text warning giving its line number and the allowed words. | S V1 · W V2 · W V3 |
| [REQ-VUE-w64q] | |
| [REQ-VUE-mn9p] | |
| [REQ-VUE-aqsf] | |
| [REQ-VUE-pnnh] | |

## Case: a category word with a capital letter

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes `category Power` under the block `U101 · 78L05`. The
words of the list are written in lower case: `Power` is not one of them, so the line is ignored and a text warning
gives the allowed words. The block keeps its category by default, `power`, its origin "read".

| Rule | Priority |
|---|---|
| [REQ-VUE-pnnh] | |
| [REQ-VUE-s84r] | |

## Case: one connector written in and out on two lines

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes `connector P201 in`, then further down
`connector P201 out`, under the block that holds `P201`, the piezo input of the vertical amplifier. The first line
holds: `P201` is `in`. The second is ignored, with a text warning giving its line number. To say both ways, she
writes `connector P201 both`.

| Rule | Priority |
|---|---|
| [REQ-VUE-fs5h] | |
| [REQ-VUE-mn9p] | |

## Case: an empty outside name

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes `connector P102 in` and `outside P102 ""` under the
block that holds `P102`, the 12 V input connector, of value `CONN_2`. An empty name is no name: the box reads
"P102 · CONN_2", and a text warning gives the line number of the `outside` line.

| Rule | Priority |
|---|---|
| REQ-VUE-h6wn An `outside` line with an empty name counts as no name, with a text warning giving its line number. | S V1 · W V2 · W V3 |
| [REQ-VUE-374g] | |
| [REQ-VUE-9jv5] | |

## Case: the order of the outside boxes and of the first-level lines

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and writes `connector P201 in`, `connector P202 out`,
`connector P301 in` and `connector P302 out`, the piezo inputs and outputs of the two amplifiers. Below the board
frame, the boxes come from left to right as `P201`, `P202`, `P301`, `P302`, whatever the order of the blocks text.
On the first level, "What comes in" reads "PIEZO_IN (P201, P301)" and "What goes out" "PIEZO_OUT (P202, P302)": with
several lines in one column, they come in the natural order of their smallest reference.

| Rule | Priority |
|---|---|
| REQ-VUE-7ah0 The outside boxes below the board frame and the lines of each first-level column come in the natural order of their smallest connector reference; each outside box above the frame sits over the block that holds it. | S V1 · W V2 · W V3 |
| [REQ-VUE-n3pn] | |
| [REQ-VUE-hra2] | |
| [REQ-VUE-j8zd] | |

## Case: many connectors and many signals

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `ecc83-pp` and writes `connector P1 in` to `connector P4 in` under the block that holds
them. Each gets its own outside box, with no limit on their number: `P1`, `P2` and `P3` each read the pins of one unnamed signal,
`P4` those of two. On `pic_programmer`, she writes `connector J1 both`, the DB9 serial connector: its link carries
`PC-CLOCK-OUT`, `PC-DATA-IN`, `PC-DATA-OUT`, then "+1" for `VPP_ON`; it carries no unnamed signal. The
whole list is in the details of the link.

| Rule | Priority |
|---|---|
| REQ-VUE-ebeg Each connector with a written direction gets its own outside box, with no limit on their number. | S V1 · W V2 · W V3 |
| REQ-VUE-69wm A link carries its first 3 signals: the names first, in natural order, then the unnamed signals by their pins, in the order of [REQ-VUE-ffnj]; then "+N" for the others. | S V1 · W V2 · W V3 |
| [REQ-VUE-dea6] | |
| [REQ-VUE-5pnh] | |
| [REQ-VUE-ya6h] | |

## Case: a long link label

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and goes into an amplifier, where the link between "Low-pass
filter" and "To place" carries `Vpil_0_3,3V`, `PIEZO_IN` and the pins of 1 unnamed signal, under them "signal". When the label
is longer than its link, it goes on several lines, broken between two names, never inside one: `Vpil_0_3,3V` is
never shown as "Vpil_0_3…".

| Rule | Priority |
|---|---|
| REQ-VUE-a9xa A link label never cuts a name: when it is longer than its link, it goes on several lines, broken between names. | C V1 · W V2 · W V3 |
| [REQ-VUE-69wm] | |
| [REQ-VUE-6yzw] | |

## Case: two sources that supply each other

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype, where "Entrée 12 V" declares
`+12V`, and by mistake also declares `+12V` under `U101 · 78L05`, which makes `VCC` from `+12V` (assumption: no
file of the fixed test set holds such a loop). Each of the two sources now supplies the other, so no order keeps one
to the left of the other. They sit in the natural order of their smallest reference, "Entrée 12 V" (`D101`) then
`U101 · 78L05`, and a text warning "Supply loop: Entrée 12 V, U101 · 78L05" names them.

| Rule | Priority |
|---|---|
| REQ-VUE-a4f3 Sources of rails that supply each other, directly or through other sources, sit in the natural order of their smallest reference, with a text warning "Supply loop" naming them. | W V1 · W V2 · W V3 |
| [REQ-VUE-8bmc] | |
| [REQ-VUE-9w0k] | |
| [REQ-VUE-ygs9] | |

## Case: a rail that reaches many blocks

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `pic_programmer`. On the first level, `VCC`, made by `U3 · 7805`, reaches three
blocks: `D9 · GREEN-LED`, `U2 · 74HC125` and `U4 · LT1373`. It stays one thick line from its source,
with a filled dot at each branch and an arrowhead toward each block; it is never turned into a point bearing its
name, as a signal shared by more than two blocks is.

| Rule | Priority |
|---|---|
| [REQ-VUE-q88z] | |
| [REQ-VUE-w85g] | |
| [REQ-VUE-jpn9] | |
| [REQ-VUE-4d8c] | |

## Case: the origin switch across levels

Looks like: [Level 2, origin shown](assets/proto-level-2-origin-shown.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy`, goes into `ampli_ht_vertical` and turns "Show origin" on. She
then opens "Low-pass filter" one level down: the switch is still on, and stays so when she goes back up. When she
opens the page again, or a colleague opens it on another computer, the switch is off. The position belongs to the
page while it stays open, never to the project folder.

| Rule | Priority |
|---|---|
| REQ-VUE-96td The switch "Show origin" keeps its position when the user moves to another level, and is off again each time the page opens. | C V1 · W V2 · W V3 |
| [REQ-VUE-tct1] | |
| [REQ-VUE-6sbq] | |

## Case: a crowded diagram

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens a board with 8 outside boxes and 6 blocks on its blocks level (assumption: the fixed
test set has at most 4 connectors written on one level). The diagram is drawn at its natural size: no box is hidden,
grouped or shrunk, and the text keeps its size. When it is larger than its area, the area scrolls, and the details
panel stays in place beside it.

| Rule | Priority |
|---|---|
| REQ-VUE-st00 A diagram larger than its area keeps every box and the size of its text; the area scrolls. | S V1 · W V2 · W V3 |
| [REQ-VUE-ebeg] | |

## Case: two outside boxes with the same name

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` and names both piezo inputs alike: `outside P201 "Capteur"` and
`outside P301 "Capteur"`, each with its `connector` line `in`. The two boxes read "Capteur", and their second lines
tell them apart: "On connector P201", "On connector P301". On the first level, they carry the same signal name,
`PIEZO_IN`, so "What comes in" shows one line "Capteur — PIEZO_IN — P201, P301".

| Rule | Priority |
|---|---|
| [REQ-VUE-374g] | |
| [REQ-VUE-hra2] | |
| [REQ-VUE-j8zd] | |
| [REQ-VUE-7ah0] | |

## Case: a connector line on a mounting hole

Looks like: [Legend](assets/proto-legend.png), in "Reference rendering".

An electronics engineer opens `ecc83-pp` and writes `connector P5 in`. `P5`, of value `MOUNTING_HOLE`, is a mounting
hole whose only pin reaches nothing: it is in the schematic, but it is not a component. The line is ignored, no
outside box appears, and the warning "Not a component" names `P5` and its block. A reference that names nothing at
all, such as `P99`, still gives "Not in the schematic".

| Rule | Priority |
|---|---|
| REQ-VUE-1wa6 A reference of the blocks text that names a mounting hole, a logo or a fiducial is ignored, with the warning "Not a component" naming it and its block. | S V1 · W V2 · W V3 |
| [REQ-VUE-cqcv] | |
| [REQ-VUE-we3m] | |
| [REQ-VUE-vjse] | |
| [REQ-VUE-wnq4] | |

## Case: tell power from signal by colour too

Looks like: [Functional blocks](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype, and writes `category power`
under "Régulateur 5 V". The rail `HT`, from "Entrée haute tension" to both amplifiers, is orange, and so are its
arrowheads and its branch points. The link `PIEZO_IN`, from `P201` to `ampli_ht_vertical`, is blue. The bar on the
left edge of "Régulateur 5 V" is orange. In the legend, the line "power" is an orange stroke and the line "signal" a
blue one. The link from "Alimentation 12 V" reads `12Vext` in bold, and under it, smaller, "power · in". Printed in
grey, the page reads the same: thick and thin strokes, and the words.

| Rule | Priority |
|---|---|
| REQ-VUE-hrba A power link, a rail, their arrowheads and their branch points are drawn in the power colour, orange, in addition to their thick stroke and the word "power". | S V1 · W V2 · W V3 |
| REQ-VUE-kjte A signal link and its arrowheads are drawn in the signal colour, blue, in addition to their thin stroke and the word "signal". | S V1 · W V2 · W V3 |
| REQ-VUE-a01t The bar of a "Power supply" block and each stroke of the legend take the colour of the kind they stand for. | S V1 · W V2 · W V3 |
| REQ-VUE-kb3y The label of a link shows its signal names in bold, and under them, in smaller text, its kind and its direction word. | S V1 · W V2 · W V3 |

## Case: read a box from its top left corner

Looks like: [Functional blocks](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype, and writes `category power`
under "Régulateur 5 V". Its box reads from the top left corner: first "⚡ POWER SUPPLY" in small capitals, then
"Régulateur 5 V" in bold, then its lines, and the line of its components, "U101 · 78L05", in a fixed-width font. The
outside box of `P102` reads "┄ OUTSIDE THE BOARD" in small capitals, then "Alimentation 12 V" in bold, then
"On connector P102", all left-aligned.

| Rule | Priority |
|---|---|
| REQ-VUE-1dzx The text of a block is left-aligned: its category word in small capitals with its pictogram above the name, the name in bold, then its lines, the line of its components in a fixed-width font. | S V1 · W V2 · W V3 |
| REQ-VUE-nr1s An outside box starts with "┄ Outside the board" in small capitals, then its name in bold, then "On connector <reference>" when it shows, all left-aligned. | S V1 · W V2 · W V3 |

## Case: the board frame in dashes

Looks like: [Functional blocks](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy`. The frame around the blocks of the board is dashed, like the
outside boxes it holds apart, and its title "Complex hierarchy: demo" sits centred at its top, in small capitals.

| Rule | Priority |
|---|---|
| REQ-VUE-f2nw The board frame is dashed, with its title centred at its top in small capitals. | S V1 · W V2 · W V3 |

## Case: lines at right angles

Looks like: [Functional blocks](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype. Every link goes in
horizontal and vertical segments: `12Vext` falls straight down from "Alimentation 12 V" to "Entrée 12 V", and
`PIEZO_IN` rises straight up from `P201` to `ampli_ht_vertical`. The rails `HT`, `-VAA` and `+12V` reach the
amplifiers on the row below: each one is a horizontal line between the two rows, its name in bold at its right end,
with one arrow down to each amplifier.

| Rule | Priority |
|---|---|
| REQ-VUE-mqms Links are drawn in horizontal and vertical segments only. | S V1 · W V2 · W V3 |
| REQ-VUE-8s3e A rail that reaches blocks on a lower row is one horizontal line between the two rows, its name in bold at its end, with one arrow down to each block it reaches. | S V1 · W V2 · W V3 |

## Case: only the marks that say something

Looks like: [Functional blocks](assets/proto-level-2-functional-blocks.png), in "Reference rendering".

An electronics engineer opens `complex_hierarchy` with the blocks text of the prototype. On the rail `+12V`, the
descents to the two amplifiers leave the line in its middle and keep their branch point; the rise to "Régulateur 5 V",
where the line turns at its end, has none, and `HT`, whose two descents sit at its ends, has no point at all. The
frame title reads "Complex hierarchy: demo" alone. The labels `12Vext` and "power · in" stay readable over the top
edge of the frame. The rail `VCC`, from "Régulateur 5 V" to "Alimentation négative" only, has no middle point. The
box of `ampli_ht_vertical` reads "♻️ Shared file, also used by ampli_ht_horizontal", its file name already on its
component line. The tables of exchanges are folded, their title giving their number of rows.

| Rule | Priority |
|---|---|
| REQ-VUE-pjcx A branch point is drawn only where a line leaves a rail or a link in its middle, never where the line turns at its end. | S V1 · W V2 · W V3 |
| REQ-VUE-3gsm The title of the board frame is the name of the board alone. | S V1 · W V2 · W V3 |
| REQ-VUE-bxxs A link label that crosses the board frame keeps a background that hides the frame line under it. | S V1 · W V2 · W V3 |
| REQ-VUE-15yx A rail that reaches one block only has no middle point. | S V1 · W V2 · W V3 |
| REQ-VUE-ewvc The shared file line of a block names the other blocks only, the file name being on its component line. | S V1 · W V2 · W V3 |
| REQ-VUE-n02v A table of exchanges is folded by default, its title giving its number of rows; one click opens it. | S V1 · W V2 · W V3 |

## Case: a link that passes under another block

An electronics engineer opens `pic_programmer` with no blocks text. Its eight blocks sit on one row. The link from
`U2 · 74HC125` to `J1 · DB9-FEMAL` carries `VPP_ON`, `PC-DATA-OUT`, `PC-CLOCK-OUT` and 1 more; the link from
`pic_sockets` to `U2 · 74HC125` carries `DATA-RB7`, `CLOCK-RB6` and `VPP-MCLR`. Both run along the row: the first
passes under `U4 · LT1373`, the second under `J1 · DB9-FEMAL` and `U4 · LT1373`, and their labels are half hidden by
`U4 · LT1373` and "To place". She sees each link reach its two blocks only, and reads each label in full.

| Rule | Priority |
|---|---|
| REQ-VUE-te1g A link never passes under a block other than its two ends. | S V1 · W V2 · W V3 |
| REQ-VUE-4mqp A link label is never covered, even in part, by a block. | S V1 · W V2 · W V3 |

## Case: open a netlist converted from a circuitikz drawing

An electronics engineer draws the push-pull amplifier `ecc83-pp` in circuitikz, converts it with
`forged convert ecc83-pp.tex -o ecc83-pp.net`, and opens `ecc83-pp.net` alone: no KiCad project, no schematic and
no blocks text next to it, and no KiCad installed. The netlist holds 15 components, all on the root sheet `/`, and
13 nets, of which only `GND` was named by the author. She sees blocks drafted from the connections, each with its
components, and the links between them; a file `ecc83-pp.blocks` now sits next to the netlist, and the netlist is
unchanged.

| Rule | Priority |
|---|---|
| REQ-VUE-ec0v The tool opens a KiCad netlist file (format `kicadsexpr`) on its own, with no KiCad project next to it, without KiCad being installed. | M V2 · W V3 |
| REQ-VUE-eqgn For a netlist opened on its own, the blocks text is the file named after the netlist with the extension `.blocks`, next to it; the tool drafts it at the first opening when there is none. | M V2 · W V3 |
| REQ-VUE-pv4z The tool never modifies the netlist it opens. | M V2 · W V3 |
| REQ-VUE-zqnc A netlist whose components all sit on the root sheet `/` is read as a single-sheet schematic. | M V2 · W V3 |
| [REQ-VUE-saz9] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-j9t0] | |
| [REQ-VUE-ymes] | |

## Case: read a link whose net KiCad named itself

An electronics engineer opens alone the netlist that `kicad-cli` exported from `ecc83-pp`. The grid of the first triode of `U1` (its unit A) and the resistor that feeds it
share a net the author never named; the netlist calls it `Net-(U1A-G)`, a name KiCad made up from a pin. The link
that carries it shows the net by the pins it connects, never as `Net-(U1A-G)`.

| Rule | Priority |
|---|---|
| REQ-VUE-kpnk In a netlist opened on its own, a net whose name starts with `Net-(` or `unconnected-(` is an unnamed signal; that name is never shown. | M V2 · W V3 |
| [REQ-VUE-dea6] | |
| [REQ-VUE-367c] | |
| [REQ-VUE-180t] | |

Source: the netlists `kicad-cli` 10.0.9 exports from the three V1 demos, matched net by net with the nets read from their schematics on 2026-12-22: 177 nets, 26 named by the author, 67 `Net-(…)`, 84 `unconnected-(…)`, no other name and no exception. KiCad's `eeschema/sch_pin.cpp`, `GetDefaultNetName`, tag `10.0.0`, lines 1463–1470, builds only these two made-up names.

## Case: correct the blocks of a netlist, then reopen it

An electronics engineer has opened `ecc83-pp.net` alone once; the tool drafted `ecc83-pp.blocks` next to it. In
that text she renames the block that holds the double triode `U1` to "Push-pull stage", moves the 680 nF
capacitor `C2` into it, and by mistake adds `U9`, which the netlist does not hold. She reopens the netlist: the
block reads "Push-pull stage" and holds `C2`; `U9` is ignored and pointed out as "Not in the netlist", with its
block named.

| Rule | Priority |
|---|---|
| REQ-VUE-c7rh A reference of the blocks text that names no component of the netlist opened on its own is ignored and pointed out with the warning "Not in the netlist", naming the reference and its block. | S V2 · W V3 |
| [REQ-VUE-ymes] | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-j9t0] | |

## Case: open alone the netlist of a board spread over sheets

An electronics engineer opens alone the netlist that `kicad-cli` exported from `pic_programmer`: no schematic next
to it. Of its 63 components, 56 sit on the root sheet `/` and 7 on the sheet `/pic_sockets/`. She sees a block
`pic_sockets` next to the blocks drafted from the root-sheet components, opens it to see its 7 components, and
goes back up.

| Rule | Priority |
|---|---|
| REQ-VUE-ygzz In a netlist opened on its own whose components sit on several sheets, each sheet right under the root `/` becomes a block named after the last part of its path. | M V2 · W V3 |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-vabx] | |
| [REQ-VUE-0dmc] | |
| [REQ-VUE-me43] | |

## Case: see the supplies of a netlist opened on its own

An electronics engineer opens alone the netlist that `kicad-cli` exported from `pic_programmer`. Pins typed as
power sit on `GND` (4 power inputs), `VCC` (2 power inputs, and the power output of the 7805 regulator `U3`) and
`/pic_sockets/VCC_PIC` (3 power inputs): these three nets are power nets, and `VCC` is drawn as a rail from the
block of `U3`. `VPP`, the programming voltage, touches no pin typed as power: it stays a signal until she writes
the line `power VPP` in `pic_programmer.blocks`; once she reopens the netlist, `VPP` is a power net. A line
`power VBAT`, a net the netlist does not hold, is ignored and pointed out as "Not in the netlist".
She then opens `ecc83-pp.net`, converted from a circuitikz drawing: no pin is typed and no line declares a net,
so no block is flagged "No power" and the summary says the author marked no power.

| Rule | Priority |
|---|---|
| REQ-VUE-d667 In a netlist opened on its own, a net that holds a pin typed power input or power output is a power net marked by the author, entering the block of that pin's component. | S V2 · W V3 |
| REQ-VUE-rrwq In a netlist opened on its own, the line `power <net>` in the blocks text marks that net as a power net marked by the author. | S V2 · W V3 |
| REQ-VUE-6kys In a netlist opened on its own, a net that a `supplies <net>` line of the blocks text names is a power net marked by the author. | C V2 · W V3 |
| REQ-VUE-9f2s A `power <net>` line that names no net of the netlist opened on its own is ignored and pointed out with the warning "Not in the netlist", naming the net. | C V2 · W V3 |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-jb6x] | |
| [REQ-VUE-q88z] | |
| [REQ-VUE-kr0n] | |
| [REQ-VUE-ttzp] | |
| [REQ-VUE-ygs9] | |

Source: pin types read in the netlists `kicad-cli` 10.0.9 exports from the three V1 demos, and in the netlist `forged convert` writes from `ecc83-pp.tex`, on 2026-12-22.

Dismissed: a net name with no sheet path marks a power net — a global label is exported without a sheet path too (`GLOB` and `GONLY` in a test project exported with `kicad-cli` 10, 2026-12-22); the PM chose pin types plus declarations.

## Case: reopen a netlist exported again after the schematic changed

An electronics engineer opened alone, on Monday, the netlist that `kicad-cli` exported from `pic_programmer`, and
saved its blocks text. On Tuesday the author adds a capacitor `C10` (assumption) next to the 7805 regulator `U3`
and renumbers the resistor `R21` to `R30` (a reference not taken in the demo), then exports the netlist again. She
reopens it: `C10` is marked "New" and the blocks it connects to are marked "Changed in the netlist"; `R21` stays in
its block, with the warning "Renumbered in the netlist" naming `R21` and `R30`. The same week, a colleague
converts again a circuitikz drawing where `R2` became `R5`: that netlist gives its components no identifier, so
`R2` is reported removed and `R5` new.

| Rule | Priority |
|---|---|
| REQ-VUE-q24c In a netlist opened on its own, a component is recognised from one netlist to the next by the identifier the netlist gives it; a component the netlist gives no identifier is recognised by its reference only. | S V2 · W V3 |
| REQ-VUE-sqkm In a netlist opened on its own, the marks and warnings that name the schematic name the netlist instead: "Changed in the netlist", "Renumbered in the netlist". | S V2 · W V3 |
| [REQ-VUE-a40w] | |
| [REQ-VUE-1vgf] | |
| [REQ-VUE-nf7g] | |
| [REQ-VUE-yqsr] | |

Source: read on 2026-12-22, each component of the netlist `kicad-cli` 10.0.9 exports from `pic_programmer` carries its own identifier (`C1`: `tstamps "00000000-0000-0000-0000-0000442a5056"`); the netlist `forged convert` writes from `ecc83-pp.tex` carries only the sheet's (`tstamps "/"`).

## Case: open a file that is not a netlist KiCad wrote

An electronics engineer exported the netlist of `ecc83-pp` in KiCad's XML format (`kicadxml`) instead of the
s-expression one, and opens it. The tool opens nothing: a full-page message says the file is not a KiCad netlist
in the s-expression format and gives the command that writes one,
`kicad-cli sch export netlist --format kicadsexpr`. She then opens a copy of `ecc83-pp.net` cut off halfway
through by an interrupted transfer: the full-page message says the netlist is cut off; no block is shown.

| Rule | Priority |
|---|---|
| REQ-VUE-dzs8 A file opened as a netlist on its own that is not a KiCad netlist in the s-expression format is not opened: a full-page message says so and gives the command `kicad-cli sch export netlist --format kicadsexpr`. | S V2 · W V3 |
| REQ-VUE-kw2t A netlist opened on its own that is empty or cut off is not opened, never shown in part: the full-page message says it is empty or cut off. | S V2 · W V3 |

Source: read on 2026-12-22, the netlists `kicad-cli` 10.0.9 exports and the one `forged convert` writes both start with `(export` then `(version "E")`.

## Case: open a folder that holds a KiCad project and its netlist

An electronics engineer exports `pic_programmer.net` into the folder of the demo `pic_programmer`, next to
`pic_programmer.kicad_pro` and the blocks text `pic_programmer.blocks`, in which she wrote `power VPP`. She opens
the folder: the tool opens the KiCad project, as without the netlist, and the summary says in one line that
`pic_programmer.net` was not read. She then opens the file `pic_programmer.net` itself: the netlist is opened on its
own and reads the same `pic_programmer.blocks`, so her blocks and her `power VPP` line are there.

| Rule | Priority |
|---|---|
| REQ-VUE-4a47 When an opened folder holds a KiCad project and a netlist, the tool opens the project, and the summary states in one line that the netlist, which it names, was not read. | S V2 · W V3 |
| REQ-VUE-yc5g A netlist opened on its own next to a KiCad project of the same name reads and writes the same blocks text as that project. | C V2 · W V3 |
| REQ-VUE-gxa0 In a KiCad project, the line `power <net>` in the blocks text marks that net as a power net marked by the author, as in a netlist opened on its own. | C V2 · W V3 |
| [REQ-VUE-fvax] | |
| [REQ-VUE-eqgn] | |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-rrwq] | |

## Case: open alone a netlist with a sheet inside a sheet

An electronics engineer opens alone a netlist whose components sit on `/`, on `/pic_sockets/` and on
`/pic_sockets/sub/` (assumption: none of the three demos has a sheet inside a sheet). At the root she sees the block
`pic_sockets`; she opens it and sees, inside, a block `sub` and the block "Outside sub-sheets" with the components
placed directly on `/pic_sockets/`.

| Rule | Priority |
|---|---|
| REQ-VUE-af1q In a netlist opened on its own, each sheet under another sheet becomes a block inside the block of that sheet, named after the last part of its path. | W V2 · W V3 |
| [REQ-VUE-ygzz] | |
| [REQ-VUE-gjxq] | |
| [REQ-VUE-0dmc] | |

## Case: a component of a netlist that is on no net

An electronics engineer opens alone a netlist converted from a circuitikz drawing in which a resistor `R9`
(assumption) was drawn but wired to nothing: the netlist lists `R9` among its components, and no net holds one of
its pins. The drafted blocks put `R9` in "To place"; no link reaches it.

| Rule | Priority |
|---|---|
| REQ-VUE-yxxx In the blocks the tool drafts for a netlist opened on its own, a component that no net of the netlist holds is placed in "To place". | M V2 · W V3 |
| [REQ-VUE-me43] | |
| [REQ-VUE-wb0h] | |
| [REQ-VUE-841f] | |

## Case: open alone a netlist from a read-only folder

An electronics engineer opens alone `ecc83-pp.net` from a shared folder she can only read; there is no
`ecc83-pp.blocks` next to it. The netlist is opened and its drafted blocks are shown, marked "Not saved", and the
view says the folder cannot be written.

| Rule | Priority |
|---|---|
| REQ-VUE-zp5z When the blocks text of a netlist opened on its own cannot be written next to it, the drafted blocks are shown for the duration of the opening only, marked "Not saved", and the view says why. | W V2 · W V3 |
| [REQ-VUE-x1b9] | |
| [REQ-VUE-eqgn] | |
| [REQ-VUE-pv4z] | |

## Case: two netlists with the same name in one folder

An electronics engineer keeps in one folder `ecc83-pp.net`, exported by `kicad-cli`, and `ecc83-pp.kicad_net`
(assumption), the netlist `forged convert` wrote from the circuitikz drawing of the same amplifier. She opens the
first and corrects its blocks in `ecc83-pp.blocks`, then opens the second: it reads the same `ecc83-pp.blocks`, and
her corrections are there.

| Rule | Priority |
|---|---|
| REQ-VUE-q4q3 Two netlists of the same name in one folder, whatever their extensions, read and write the same blocks text. | C V2 · W V3 |
| [REQ-VUE-eqgn] | |
| [REQ-VUE-yc5g] | |
| [REQ-VUE-c7rh] | |

## Case: the blocks text of a netlist deleted between two openings

An electronics engineer opened `ecc83-pp.net` alone on Monday, corrected its blocks and saved `ecc83-pp.blocks`. On
Tuesday a colleague deletes `ecc83-pp.blocks` by mistake. She reopens the netlist: the tool drafts the blocks
again, and the view states in one line that the blocks text saved on the last opening was not found, so the blocks
are drafted anew.

| Rule | Priority |
|---|---|
| REQ-VUE-r3xq When the blocks text of a netlist opened on its own, saved at an earlier opening, is no longer there, the tool drafts it again and the view states in one line that the saved blocks text was not found. | C V2 · W V3 |
| [REQ-VUE-eqgn] | |
| [REQ-VUE-j9t0] | |

## Case: two references swapped in a netlist converted again

An electronics engineer opened alone the netlist `forged convert` wrote from `ecc83-pp.tex`, where `R2` is 1.5K
and `R3` is 100K, and saved its blocks. In the drawing the references `R2` and `R3` are swapped, and the netlist
is converted again: that netlist gives its components no identifier, so each reference is kept, and `R2` and
`R3` are each marked "Changed in the netlist" with their former and new values.

| Rule | Priority |
|---|---|
| REQ-VUE-qenv In a netlist opened on its own that gives its components no identifier, a component whose value has changed since the user last saved the blocks text is marked "Changed in the netlist", with its former and new values. | C V2 · W V3 |
| [REQ-VUE-q24c] | |
| [REQ-VUE-sqkm] | |
| [REQ-VUE-9020] | |

Question: When a converted netlist swaps two references of the same value (`R1` and `R2`, both 1.5K), should the tool notice it from their connections, or leave it unseen?

## Case: mark as an assumption what the schematic cannot confirm

An electronics engineer has written the blocks of `complex_hierarchy`. The block "Alimentation négative" holds
`U102 · ICL7660`, a charge pump that makes the negative supply `-VAA` from `VCC`; the schematic gives no voltage for
`-VAA`. She believes it is about −5 V and writes it as a second role line, starting with `?`:

```text
block "Alimentation négative"
  U102 C105 C103
  role Makes -VAA from VCC with a charge pump
  ? role -VAA is about -5 V
```

The box reads "Makes -VAA from VCC with a charge pump -VAA is about -5 V", the second sentence followed by the mark
"? assumption" in a dashed frame. The mark is there with "Show origin" off: a colleague who opens the folder sees at
once which part nobody checked.

| Rule | Priority |
|---|---|
| REQ-VUE-3ajt In the blocks text, a line that starts with `?` followed by a space is marked as an assumption, unless it is a block line or a line of references; it applies as the same line without the mark. | M V3 |
| REQ-VUE-0kwf The part of a role that comes from a `role` line marked as an assumption is followed, in the box, by the mark "? assumption" in a dashed frame, whether "Show origin" is on or off. | M V3 |
| [REQ-VUE-mqna] | |
| [REQ-VUE-hh13] | |

## Case: an assumption next to the origins

An electronics engineer opens `complex_hierarchy`, where the role of "Alimentation négative" has one line marked as
an assumption ("-VAA is about -5 V"), and turns on "Show origin". The last line of the box reads
`Name: ▲ written · Role: ▲ written · ? assumption · Category: ■ read · Components: ■ read · Supply: ■ read`: she wrote
the role, so its origin stays "written", and the mark says that part of it is not checked. The box of
"Régulateur 5 V", which has no marked line, reads as before.

| Rule | Priority |
|---|---|
| REQ-VUE-0x36 An assumption is not an origin: with "Show origin" on, the part of a box that a marked line gives keeps the origin "▲ written", followed by "? assumption". | S V3 |
| [REQ-VUE-6sbq] | |
| [REQ-VUE-ydww] | |

## Case: an assumption in a long role, on a rail and on a direction

An electronics engineer writes three assumptions in the blocks text of `complex_hierarchy`. Under "Alimentation
négative", a role of more than 80 characters whose last line is marked (assumption: the prototype text has no role
that long). Under "Entrée haute tension", `? supplies HT`: she believes the high voltage enters there. Under
`ampli_ht_vertical`, `? connector P201 in`: she believes `P201` is an input.

The box of "Alimentation négative" cuts the role after 80 characters, "…", and still shows "? assumption"; its
details show the role whole, the mark after the assumed sentence. The rail reads "HT · power · ? assumption", on the
diagram and in its row of the exchanges table. The link from outside reads "PIEZO_IN · signal · in · ? assumption".

| Rule | Priority |
|---|---|
| REQ-VUE-3x8d When the box cuts a role that holds an assumed part, the mark "? assumption" is still shown after the "…". | S V3 |
| REQ-VUE-bd72 In the details of a block, a role shown whole carries the mark "? assumption" after each of its assumed parts. | S V3 |
| REQ-VUE-kbk7 A rail whose source comes from a `supplies` line marked as an assumption carries "? assumption" at the end of its label, on the diagram and in its row of the exchanges table. | S V3 |
| REQ-VUE-7ckd A direction is followed by "? assumption" on the link that shows it when every `connector` line that gives it is marked as an assumption. | S V3 |
| [REQ-VUE-vfpj] | |
| [REQ-VUE-ygs9] | |
| [REQ-VUE-4j1x] | |

## Case: an assumption mark where it cannot apply

An electronics engineer writes `? block "Alimentation négative"` in the blocks text of `complex_hierarchy`, then
`? U102 C105 C103`. Neither says anything she could be unsure of in one sentence: both lines apply as if the mark
were not there, and "Checks" shows "Assumption mark ignored on line 12" and "Assumption mark ignored on line 13".
A line that holds only `?` is an unreadable line. She also writes `? supplies VCC` under "Alimentation négative",
while the schematic already gives the source of `VCC`, an output pin of `U101 · 78L05`: the line is ignored with the
warning "Source already in the schematic", and nothing is marked.

| Rule | Priority |
|---|---|
| REQ-VUE-8658 A `?` mark on a block line or on a line of references is ignored, with the warning "Assumption mark ignored" and its line number; the line applies without the mark. | S V3 |
| [REQ-VUE-cjbn] | |
| [REQ-VUE-6c0s] | |
| [REQ-VUE-y6tz] | |

## Case: the schematic changes under an assumption

An electronics engineer marked as an assumption the role line "-VAA is about -5 V" of "Alimentation négative" and
saved the text. The author then replaces `C105` by a capacitor of another value. At the next opening the role is
marked "To re-read", as any role of a block whose component changed, and its second sentence still carries
"? assumption": the tool cannot know whether the change confirms it. The mark goes only when she removes the `?`
from the text, for instance after measuring −5 V on the board.

| Rule | Priority |
|---|---|
| REQ-VUE-478w The tool never adds nor removes an assumption mark: a marked line stays marked at each opening, whatever changes in the schematic, until the user removes the `?` from the blocks text. | M V3 |
| [REQ-VUE-9020] | |
| [REQ-VUE-6c0s] | |

## Case: declare a feedback signal

In `complex_hierarchy`, each amplifier sheet holds the signal `S_OUT+`, which brings a measure of the output back to
the adjustable stage (`R209`, `R210` and `RV201` in `ampli_ht_vertical`; `R309`, `R310` and `RV301` in
`ampli_ht_horizontal`). The schematic does not say it is a measure. An electronics engineer splits the amplifier
sheet into two blocks in the blocks text, "Étage de sortie" with `R209 R208` and "Amplification réglable" with
`R210 RV201` (block names are examples), and adds the line `feedback S_OUT+`.

Inside `ampli_ht_vertical`, the link between the two blocks carries only `S_OUT+`: it is drawn dashed and reads
"S_OUT+ ↩ feedback · signal". Inside `ampli_ht_horizontal`, the same line marks the `S_OUT+` of that sheet. Without
the split, `S_OUT+` stays inside the block of each amplifier, whose details read "Inner signals: S_OUT+ ↩ feedback".

She also writes `feedback 12Vext`, the signal the connector `P102` brings from outside: its link is the link of a power
entry, so it stays thick and reads "12Vext ↩ feedback · power · in".

On `pic_programmer`, one signal carries the label `VPP/MCLR` on the root sheet and the name `VPP-MCLR` on the sheet pin
of `pic_sockets`, which is the name its link shows. She writes `feedback VPP/MCLR`, the name she reads on the root
sheet: the signal is a feedback, and the link reads "VPP-MCLR ↩ feedback".

| Rule | Priority |
|---|---|
| REQ-VUE-qtn4 The line `feedback <signal>` in the blocks text declares a feedback: the signal that carries that name, whether a link shows that name or another name of the same signal. | M V3 |
| REQ-VUE-kg1c In a KiCad project, a `feedback` line marks every net that carries the name it gives. | M V3 |
| REQ-VUE-tk8p A link of signals that carries only feedback signals is drawn dashed; its kind stays "signal". The link of a power entry keeps its thick stroke and its kind "power", whatever its signals. | M V3 |
| REQ-VUE-cte4 Wherever the view gives a signal by its name (on a link, in the exchanges table, in a selected link, among the inner signals of a block), the name of a feedback signal is followed by "↩ feedback", so a feedback never rests on the stroke alone. | M V3 |
| [REQ-VUE-bf2q] | |
| [REQ-VUE-6yzw] | |
| [REQ-VUE-4d8c] | |
| [REQ-VUE-wtcj] | |
| [REQ-VUE-hzpz] | |

What [REQ-VUE-kg1c] selects in the test set, for `feedback S_OUT+`:

| File | Selected | Not in the case |
|---|---|---|
| `complex_hierarchy` | 2 nets | none |
| `ecc83-pp` | 0 | none |
| `pic_programmer` | 0 | none |

## Case: a link that carries a feedback and another signal

An electronics engineer has declared `feedback S_OUT+` in `complex_hierarchy`, and a link between two blocks of an
amplifier carries `S_OUT+` and a second signal that is not a feedback (assumption: the split played in the case
above gives no such link). The link keeps the thin plain stroke of a signal link, and reads `S_OUT+ ↩ feedback`
next to the other name: the stroke says "signals", the word says which one is a measure.

| Rule | Priority |
|---|---|
| REQ-VUE-grrx A link that carries a feedback signal and at least one signal that is not a feedback keeps the stroke of a link of signals. | C V3 |
| [REQ-VUE-cte4] | |
| [REQ-VUE-69wm] | |

## Case: a feedback line that names nothing, or names a supply

An electronics engineer writes `feedback S_OUT` in the blocks text of `complex_hierarchy`, forgetting the `+`: no
signal has that name, the line is ignored and "Checks" shows "Not in the schematic: S_OUT". She then writes
`feedback VCC`: `VCC` is a power net, drawn as a rail, and the line is ignored with "Not a signal: VCC". She
finally writes `? feedback S_OUT+`, unsure that it is a measure: the name reads "S_OUT+ ↩ feedback · ? assumption".

| Rule | Priority |
|---|---|
| REQ-VUE-8crt A `feedback` line that names no signal of the schematic is ignored and pointed out with the warning "Not in the schematic", naming it. | S V3 |
| REQ-VUE-dk4a A `feedback` line that names a power net or ground is ignored, with the warning "Not a signal", naming the net. | C V3 |
| REQ-VUE-p9dj A feedback declared by a line marked as an assumption reads "↩ feedback · ? assumption" after the name of its signal. | C V3 |
| [REQ-VUE-sqkm] | |
| [REQ-VUE-3ajt] | |

## Case: the legend of a level with an assumption or a feedback

An electronics engineer opens the inside of `ampli_ht_vertical` in `complex_hierarchy`, split into two blocks linked
by the feedback `S_OUT+`. The legend of that level shows the dashed stroke with the word "feedback". On the board
level, where the box of "Alimentation négative" carries an assumption, the legend shows the dashed frame
"? assumption" with the words "not checked"; it shows neither on a level that draws neither. In the exchanges
table, the row of the link reads "S_OUT+ ↩ feedback" under "Exchanged" and "signal" under "Kind".

| Rule | Priority |
|---|---|
| REQ-VUE-8aw1 The legend of a level shows the dashed stroke with the word "feedback" when that level draws a dashed link, and the mark "? assumption" with the words "not checked" when that level shows one. | S V3 |
| [REQ-VUE-x6z3] | |
| [REQ-VUE-ya6h] | |
| [REQ-VUE-gxx9] | |

## Case: an assumption on the first level, in the three columns

An electronics engineer has written the blocks of `complex_hierarchy`. Under "Entrée 12 V", the block of the
connector `P102`, she marks the role: `? role Takes the external 12 V on P102, D101 guards against reversed polarity`.
Under the same block, she marks `? supplies +12V`; under `ampli_ht_vertical`, `? connector P202 out`. A colleague
opens the folder on the first level. Under "What comes in", the sentence of `P102` repeats that role, followed by
"? assumption", and the line of the supply `+12V` ends with "? assumption". Under "What goes out", the line of `P202`
ends with "? assumption": it is there only because she supposed `P202` is an output. `P202` and `P302`, which share
one sentence when both lines are sure, each get a sentence of their own, and the one of `P302` carries no mark.

| Rule | Priority |
|---|---|
| REQ-VUE-bmrh A sentence of the first-level columns that repeats a role carries "? assumption" after each assumed part of that role, as the box does. | S V3 |
| REQ-VUE-r8xk A line of the first-level columns that is there through a `connector` or a `supplies` line marked as an assumption ends with "? assumption". | S V3 |
| [REQ-VUE-8txh] | |
| [REQ-VUE-mcgv] | |
| [REQ-VUE-3z5m] | |
| [REQ-VUE-0kwf] | |

## Case: an assumption deeper than the level shown

An electronics engineer splits the amplifier sheet of `complex_hierarchy` into two blocks, and marks the role of one
of them, "Amplification réglable" (block name is an example): `? role Sets the gain with RV201`. The split applies to
both amplifiers. On the blocks level, the boxes of `ampli_ht_vertical` and `ampli_ht_horizontal` each carry the
information "? assumption inside"; on the first level, the box of the board carries it too. A colleague who never
opens an amplifier still sees that something below was not checked. The box of "Régulateur 5 V", which holds no
assumption, carries nothing.

| Rule | Priority |
|---|---|
| REQ-VUE-f9wx A box carries the information "? assumption inside" when a level it opens onto, at any depth, shows an assumption. | S V3 |
| [REQ-VUE-a2t8] | |
| [REQ-VUE-0kwf] | |

## Case: a direction given by an assumed line, or by two lines

An electronics engineer writes `? connector P201 in` under `ampli_ht_vertical` of `complex_hierarchy`. On the first
level, the row of the outside box of `P201` in the exchanges table reads "in · ? assumption" under its direction,
as its link does. On another board, two connectors of one link give the same direction, one by a line she is sure
of and one by a marked line (assumption: no link of the test set has two connectors): the direction is known from
the sure line, and the link carries no mark.

| Rule | Priority |
|---|---|
| REQ-VUE-yqwt In the exchanges table of the first level, a direction that its link shows with "? assumption" is followed by "? assumption". | W V3 |
| [REQ-VUE-7ckd] | |
| [REQ-VUE-nr5f] | |
| [REQ-VUE-egqs] | |

## Case: an assumption on a name, a purpose, a category, a supply or a column text

An electronics engineer is unsure of five things she writes in the blocks text of `complex_hierarchy`, and marks
each line:

```text
? purpose Amplifies two commands to high voltage to drive two piezo actuators.
? outside P101 "Source haute tension"
? category power
? power HT
? explain out "Two high-voltage outputs, one per piezo actuator"
```

The purpose under the title of the page ends with "? assumption", at every level. The outside box of `P101` reads
"Source haute tension ? assumption". The box of "Régulateur 5 V", under which `? category power` stands, shows
"? assumption" next to its category pictogram. The rail of `HT`, a net she marked as a supply herself, reads
"HT · power · ? assumption". The column "What goes out" shows her text, followed by "? assumption".

| Rule | Priority |
|---|---|
| REQ-VUE-xpvq A purpose that comes from a `purpose` line marked as an assumption ends with "? assumption" wherever the page shows it. | S V3 |
| REQ-VUE-q7jq The name of an outside box that comes from an `outside` line marked as an assumption is followed by "? assumption". | S V3 |
| REQ-VUE-83ff The category pictogram of a block whose `category` line is marked as an assumption is followed by "? assumption" in the box. | C V3 |
| REQ-VUE-rmxn The rail of a net that a `power` line marked as an assumption marks as a power net carries "? assumption" at the end of its label. | C V3 |
| REQ-VUE-0n81 A column text that comes from an `explain` line marked as an assumption is followed by "? assumption". | C V3 |
| [REQ-VUE-3ajt] | |
| [REQ-VUE-b8ch] | |
| [REQ-VUE-az4c] | |
| [REQ-VUE-gxa0] | |
