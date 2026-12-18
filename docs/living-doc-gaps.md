# Living doc compared with the samples' own documentation

As of 2026-12-15, at commit `bffd891`. The view of each KiCad demo of the test set is compared with what
its author documented: title block, notes and frames of the schematic, sheet pins, net names, and the
texts printed on the board (silkscreen, title of the `.kicad_pcb`). The demos have no README: in the
KiCad repository their folders hold only KiCad files.

Nothing is fixed here. Each gap has its cause and a proposed fix, for the PM to choose from.

## What matches

Reference: the netlist that `kicad-cli` 10.0.8 exports, read independently of our reader.

| Project | Components | Nets with the same pins | Board file against schematic |
|---|---|---|---|
| `pic_programmer` | ✅ 57, plus 6 mounting holes left out as specified | ✅ 111 of 111 | ✅ same nets and values |
| `complex_hierarchy` | ✅ 68 | ✅ 53 of 53 | ✅ same nets and values |
| `ecc83-pp` | ✅ 11, plus 4 mounting holes left out | ✅ 13 of 13 | ✅ same nets and values |
| `ecc83-pp_v2` | ✅ 11, plus 4 mounting holes left out | ✅ 13 of 13 | ✅ same nets and values |

KiCad's own check (ERC) reports no wiring problem on the four projects, and neither do we. Titles and
schematic notes are shown word for word. The gaps are in what the view says, not in what it reads, and
none of them breaks an accepted rule.

## The gaps

| # | Severity | Project | The author's documentation says | The living doc says | Fixable today in the blocks text |
|---|---|---|---|---|---|
| L1 | ⚠️ Important | `pic_programmer`, `complex_hierarchy` | Where each supply comes from: `VPP` from the converter `U4`, `VCC_PIC` from `Q3` or the jumper `JP1`, `+12V` from `P102`, `HT` from `P101` | These 4 supplies, of 7, have no arrow; they are only listed under "Unknown source". At the top level, `VCC_PIC` is one of the 4 pins of the sheet `pic_sockets` and is not drawn | ✅ Yes, `supplies` |
| L2 | ⚠️ Important | `complex_hierarchy` | The amplifier has an input `PIEZO_IN` and an output `PIEZO_OUT` | Neither name appears anywhere: 5 of the 5 net labels of the project are never shown | ❌ No |
| L3 | ⚠️ Important | `ecc83` | The supply arrives on the connector `P3`, named `POWER`, and is marked with a `PWR_FLAG` | "The author marked no power net other than ground"; the net is not under "Unknown source" either | ❌ No: `Supply not found in this block` |
| L4 | ⚠️ Important | `complex_hierarchy` | The regulator `U101` (78L05) makes the 5 V | The 5 V comes from "Ungrouped" | ✅ Yes |
| L5 | ⚠️ Important | `pic_programmer` | Distinct functions: input buffers, `VPP` switch, `VCC_PIC` switch, a framed "VPP (13V) power" | `U2 · 74HC125` holds 26 components: the buffers, the `VPP` switch and part of the `VCC_PIC` switch. The rest of that switch is in `D12 · YELLOW-LED` and "Ungrouped"; `C3`, inside the author's frame, is in "Ungrouped" | ✅ Yes |
| L6 | ⚠️ Important | `ecc83` | `IN`, `OUT`, `POWER`, and a separate heater circuit on `P4` | One block `U1 · ECC83`, with no link | ✅ Yes, except the supply (L3) |
| L7 | ⚠️ Important | `pic_programmer` | The root sheet is the programmer itself | 50 of the 57 components are in "Outside sub-sheets". A `role` written for that block is ignored without a warning | ❌ No |
| L8 | 🪶 Minor | `pic_programmer` | `RTS`, `TXD`, `CTS`, `DTR` are each written on one wire | 4 notes listed on the block `J1`, without saying which signal each one names | ❌ No |
| L9 | 🪶 Minor | `pic_programmer`, `complex_hierarchy` | Printed on the board: `PWR ON` (`D9`), `VPP ON` (`D8`), `I2C PROM` (`U1`); board title "Actionneur_piezo" (piezo actuator) | None of it: `D9 · GREEN-LED`, `U1 · 24Cxx`, "Complex hierarchy: demo" | ✅ Partly, by name and `role` |

## Diagnosis and proposed fix

| # | Cause | Where | Rule today | Proposed fix |
|---|---|---|---|---|
| L1 | An arrow needs a pin typed "power output". The symbol of `U4` has none, and a transistor, a jumper or a connector never has | `src/language/board.ts:444` (`#supplies`), `:479` (`unknownSources`) | [REQ-VUE-kr0n], [REQ-VUE-m08q], followed | Under "Unknown source", name the blocks and the connectors on the net, with the `supplies` line ready to copy. Do not guess the source |
| L2 | Net names appear only on links between two blocks. A sub-sheet with no sub-sheet does not open, so its inner names have no place | `src/language/board.ts:222` (`linksBetween`) | [REQ-VUE-g46d], [REQ-VUE-43pv], followed; no rule on inner names | New case: list in the block's panel the named signals that stay inside it, those on a connector first |
| L3 | The "Unknown source" list, the check and `supplies` all go by a net's name, and this net has none | `src/language/board.ts:178` (`powerName`), `:470`, `:479` | [REQ-VUE-jb6x], [REQ-VUE-m08q] ("a named power net"), followed | New case: a `PWR_FLAG` on an unnamed net is shown by its pin, for example "supply on P3 pin 1", and the sentence of the check says so. Never invent a name ([REQ-VUE-180t]) |
| L4 | The draft leaves out any component wired only to supplies, even the one that produces a supply. The 7805 of `pic_programmer` escapes it only because its input net has no name | `src/language/board.ts:542` | [REQ-VUE-ysd7], followed | A component with a "power output" pin gets its own proposed block. To reword in the rule |
| L5 | Two causes. A block forms around each component with 4 pins or more, so transistors join the nearest chip. Supplies do not group, which cuts the `VCC_PIC` switch in three | `src/language/board.ts:145` (`ANCHOR_PINS`), `:488` (`#aroundAnchors`), `:520` | [REQ-VUE-dhm0], [REQ-VUE-ke63] | Correct the sample in the blocks text. The author's frames could guide the draft: new case, only one frame with a title in the test set |
| L6 | Same cause as L5: one component has 4 pins or more, so one block | `src/language/board.ts:490` | [REQ-VUE-dhm0] | Correct the sample in the blocks text |
| L7 | The block has a technical name by rule, and a block the tool creates takes no role | `src/language/board.ts` (`groupsOfText`, `#sheetBlock`) | [REQ-VUE-vabx], [REQ-VUE-2v14] | Accept a `role` on "Outside sub-sheets"; at the very least, warn that it is ignored |
| L8 | A note is placed on the nearest component, never on a wire | `src/language/notes.ts` | [REQ-VUE-0tmj], followed | Leave as is for V1. Later: attach a note to the signal whose wire it sits on |
| L9 | The board file is not read | No reader for `.kicad_pcb` | Out of V1: the board layout is in the `Projection:` line | Leave for later; a `role` line carries the meaning meanwhile |

## Contradictions inside the demos' own documentation

The tool is not the cause, and the fixtures are never edited. The view shows only the schematic's side.

| Subject | Schematic | Board |
|---|---|---|
| Input voltage of `pic_programmer` | "8 to 15V" | "+8/12V" |
| Version of `pic_programmer` | Revision 2, and 3 on `pic_sockets` (the view points out this one) | "V03" |
| Yellow LED `D12` | On the net `VCC_PIC`, the supply of the chip being programmed | "VCC ON", while `VCC` is another net, the one `D9` shows |
| Title of `complex_hierarchy` | "Complex hierarchy: demo" | "Actionneur_piezo" |

## Corrected blocks texts, tried on copies

With these three texts, `VCC_PIC`, `VPP`, `+12V` and `HT` get their arrows, "Unknown source" is empty, and
no warning is raised. They are a reading of the schematics, to be checked by the PM; they are not in the
fixtures.

```text
# c4-ish blocks · pic_programmer
block "Serial port"
  J1 R2 R4 R6
  role RS-232 to the PC
block "Level buffers"
  U2 R1 D2 D3 R3 D4 D5 R5 D6 D7 R12 R13
block "VPP switch"
  R8 Q1 R11 R7 Q2 R9 D8 R17 R18 C9
block "VCC_PIC switch"
  Q3 R19 R20 D11 JP1 R21 D12
  supplies VCC_PIC
block "5 V supply"
  P1 D1 C2 U3 C1 R14 D9
block "VPP converter"
  L1 C5 R15 R16 U4 C4 R10 D10 RV1 C3
  supplies VPP
```

```text
# c4-ish blocks · complex_hierarchy
block "12 V input"
  P102 D101 C104
  supplies +12V
block "High voltage input"
  P101 C101
  supplies HT
block "5 V supply"
  U101 C102
block "Negative supply"
  U102 C105 C103
```

```text
# c4-ish blocks · ecc83-pp
block "Audio input"
  P1 R4
block "Valve stage"
  U1 R1 R2
block "Audio output"
  P2 C2 R3
block "Supply"
  P3 C1
block "Heater"
  P4
```

## Gaps against the validated prototype

As of 2026-12-18, at commit `95200ab`, after slices T1 to T38. The PM validated the design prototype
`~/artefacts/c4-ish-proto.html` as the target look. `complex_hierarchy` was rendered on a copy with a
blocks text written like the prototype (names, roles, categories, purpose, `connector P102 in` and
`connector P101 in`), so that what stays different is what the tool cannot show, not what nobody wrote.

| # | The prototype shows | The page shows, with the written text | Rule today | Proposed |
|---|---|---|---|---|
| P1 | A first level "the board and its outside": the 12 V supply, the high voltage source and the two piezo actuators are dashed boxes outside the board | No level shows the outside: `connector P102 in` gives no box, the root shows the sheet blocks and "Outside sub-sheets" | None | New case |
| P2 | The four supply blocks on the same level as the two amplifiers | They stay one level down, inside "Outside sub-sheets" | [REQ-VUE-vabx], followed | New case: written blocks of the root sheet sit next to the sheet blocks |
| P3 | One shape per category: thick bar and ⚡ for power, a wave for signal, a triangle for a power stage, rounded corners for an interface | Every box has the same shape; the category is one line, pictogram and word | [REQ-VUE-pnnh] gives the line only | New case |
| P4 | Typed links: power thick, signal thin, feedback dashed, a dot at each connection | Every link has the same stroke | None | New case |
| P5 | Top to bottom: the sources at the top, what they feed below | Left to right | None | New case |
| P6 | A switch shows the origin of each piece of information in the boxes: read, written, assumption | The origin is shown only in a block's details (T34), and "assumption" does not exist | [REQ-VUE-391a], details only | New case |
| P7 | "What the board does": what comes in, what it makes, what goes out, under the purpose | The purpose sentence alone | None | New case |
| P8 | Names of the inside: `PIEZO_IN`, `PIEZO_OUT` on the amplifier's level | Not shown (L2) | [REQ-VUE-g46d] | Already L2 |

The captures of the prototype are in `specs/assets/`, listed under "Reference rendering" in `specs/vue.md`.

How it went unseen: every slice was checked against its rules, and no rule carries the prototype's visual
grammar. The demos showed what their `Demo:` line asked, on pages with no written text, so the distance to
the prototype was never measured before the end of the plan.

## Not covered

- The components' datasheets were not read: the roles of `U4` and `U102` come from the author's notes and wiring.
- No KiCad page describing these demos was found in one web search.
- The links between LEDs and board texts are deduced from the distance on the board, the nearest LED each time.
