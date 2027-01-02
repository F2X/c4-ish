# Simulation

Intent: As an electronics engineer, I want to set the state of the inputs of a digital board and see the 0s and 1s travel between its blocks, so that I understand what the board does without building it or opening KiCad.
Projection: simulating analog boards too, with their voltages and currents; then, once analog is there, time: clocks, delays and waveforms.
MVP intent (V4): An engineer opens `sonde xilinx` or `pic_programmer`, sets inputs to 0 or 1 and sees in the view the state of each signal between the blocks; a signal the tool cannot deduce is shown as unknown. Analog behaviour, clocks and delays, chips with a memory or a program, and checking expected results are left out.

## Case: follow a 1 across a board

An electronics engineer opens `sonde xilinx`, which links the parallel port of a PC (`J1`) to a
Xilinx board (`J2`). She wants to know how a bit sent by the PC reaches the other side. She sets
`CTRL-D3` to 0, which turns on gate B of `U1`, then `TDI-DIN-D0` to 1. The 1 goes through `R7`, the
gate and `R11`, and reaches `TDI-DIN`. She sets `TDI-DIN-D0` back to 0, and `TDI-DIN` goes to 0.

| Rule | Priority |
|---|---|
| REQ-SIM-cnpn In the view, the engineer can set to 0 or to 1 any signal the author named, except the ground and a supply that [REQ-SIM-sd7q] holds at 1. | M V4 |
| REQ-SIM-3ms0 A signal shows its state, 0 or 1, with a word that says whether it was set, was deduced, or comes from a supply or from the ground. | M V4 |
| REQ-SIM-pq1x A state that was set, or that comes out of a logic chip, goes unchanged through a two-pin resistor to a signal that nothing else drives. | M V4 |
| REQ-SIM-vrtb When the engineer changes an input, the deduced states update at once, with nothing to launch. | M V4 |

## Case: simulate a chip whose function the schematic does not say

An electronics engineer opens `sonde xilinx` and sets `TDI-DIN-D0` to 1. What comes out of `U1`
depends on its function, and the schematic only gives its value, `74LS125`, and its pins: its
description and its datasheet are empty.

| Rule | Priority |
|---|---|
| REQ-SIM-z592 The tool knows the function of a fixed list of common logic chips, and recognises a chip when its value in the schematic is exactly a name of the list, in upper or lower case. | M V4 |
| REQ-SIM-sanb In the blocks text, a line `chip U1 74LS125`, written anywhere, says that `U1` behaves like a `74LS125`, a chip of the list; that line wins over the value. | C V4 |
| REQ-SIM-72f1 The details of a block say which function is used for each simulated chip, and whether the tool knows it or the engineer wrote it. | C V4 |

Source: a gate of a `74LS125` or a `74HC125` copies its input to its output when its enable is 0, and is cut off when its enable is 1 (enable, input, output: 1, 2, 3 · 4, 5, 6 · 10, 9, 8 · 13, 12, 11; ground 7, supply 14) — Texas Instruments SN74LS125A, SDLS044A, and SN74HC125, SCLS104F, read on 2026-12-31.

## Case: open a board before any input is set

An electronics engineer opens `pic_programmer`. She first wants to see its blocks, then to start a
simulation. She has set no input yet. The four enable pins of `U2` are wired to ground, so its gates
are on before she does anything.

| Rule | Priority |
|---|---|
| REQ-SIM-6amv The view opens with no state shown; a switch "Simulate" shows them. | M V4 |
| REQ-SIM-sd7q Without being set, the ground counts as 0, and a supply marked by a KiCad power symbol or by a `power` line of the blocks text counts as 1, except when its name says that it is negative, at 0 V or a neutral (`-12V`, `V-`, `VNEG`, `VSS`, `VEE`, `0V`, `NEUT`): it stays unknown until the engineer sets it; a name that starts with `VCC` or `VDD` is not enough. | M V4 |
| REQ-SIM-5s26 A signal that is neither set nor deduced shows the word "unknown", never a 0 by default, except those of [REQ-SIM-q6tz] and those that are not driven ([REQ-SIM-528f]). | M V4 |
| REQ-SIM-5t8h The engineer removes the state set on a signal with a button "Remove", shown next to the buttons 0 and 1 while a state is set; the signal becomes deduced or unknown again. | S V4 |

## Case: cut off the gates that drive a signal

On `sonde xilinx`, an electronics engineer has `TDI-DIN-D0` at 1 and sees that 1 reach `TDI-DIN`.
She sets `CTRL-D3` to 1, which cuts off three gates of `U1` at once. The probe lets go of `TDI-DIN`,
`TCK-CCLK` and `TMS-PROG`: the Xilinx board can then drive these wires itself.

| Rule | Priority |
|---|---|
| REQ-SIM-528f When every logic output that reaches a signal, directly or through a resistor, is cut off and no resistor pulls it, the signal shows "not driven" instead of "unknown". | S V4 |
| REQ-SIM-xbwb The details of a signal that is not driven name the output that is cut off and the signal that cuts it off. | S V4 |
| REQ-SIM-ffkk The output of a chip is deduced as soon as its known inputs are enough; otherwise it is unknown. | M V4 |

## Case: read a signal that a resistor pulls

On `sonde xilinx`, the input of gate A of `U1` is wired to ground, so the gate can only output a 0,
and `R2` links its output to `VCC`. An electronics engineer sets `TD0-PROG-D4` to 0: the gate is on
and `TD0-DONE` is 0. She sets it to 1: the gate is cut off, `R2` pulls, and `TD0-DONE` is 1.
`TD0-DONE` also goes to a connector, but nothing counts as plugged in there: the board is simulated
alone, and she sets a signal herself to play what is outside.

| Rule | Priority |
|---|---|
| REQ-SIM-kkkb A signal that nothing drives takes the state of the supply or the ground that resistors link it to. | M V4 |
| REQ-SIM-hgwf A state that was set, or that comes out of a chip, wins over a resistor that pulls the signal. | M V4 |
| REQ-SIM-j3wy The details of a pulled signal name the resistor and what it pulls toward. | C V4 |

## Case: follow a signal up to a transistor

On `pic_programmer`, an electronics engineer sets `VPP_ON` to 1. The gate of `U2` outputs a 1, which
reaches the transistor `Q1`. On the real board, `Q1` then `Q2` send the programming voltage to
`VPP/MCLR`; the tool does not simulate transistors, so it stops there. To go on, she sets `VPP/MCLR`
to 1 herself.

| Rule | Priority |
|---|---|
| REQ-SIM-nwnc A part the tool does not simulate (transistor, regulator, inductor, potentiometer, jumper, or a chip that is not in the list) stops the simulation: the signal it touches is unknown, even pulled by a resistor, unless a state that was set or that comes out of a chip reaches it. The ground and the supplies of [REQ-SIM-sd7q] keep their state. | M V4 |
| REQ-SIM-q6tz An unnamed signal that touches no simulated chip never shows "unknown": as long as its state is not known, it shows none. | S V4 |
| REQ-SIM-z6qy The details of an unknown signal name every part that stops the simulation, on the signal itself or reached through resistors, if there is one. | S V4 |

## Case: follow a signal up to a chip whose program is unknown

On `pic_programmer`, an electronics engineer sets `PC-DATA-OUT` to 1: the PC sends a bit to the PIC
`U5`. The 1 goes through `U2` and `R12` to `DATA-RB7`, then through another gate of `U2` back to the
PC on `PC-DATA-IN`. What the PIC answers depends on its program, which is not in the schematic: it
counts as silent, and she sets `DATA-RB7` herself to play its answer.

| Rule | Priority |
|---|---|
| REQ-SIM-2by4 During a simulation, the details of a block list the chips it holds that are not simulated, a chip being any component whose reference starts with `U`. | C V4 |

## Case: set a signal against what a chip outputs

On `pic_programmer`, `PC-DATA-OUT` is at 1, so `U2` outputs a 1 toward the PIC and toward the PC. An
electronics engineer sets `DATA-RB7` to 0 to play the PIC: `R12` stands between `U2` and that signal,
so her 0 holds. She removes it, then sets `PC-DATA-IN` to 0: that signal is wired straight to `U2`,
which outputs a 1 again, and the two disagree.

| Rule | Priority |
|---|---|
| REQ-SIM-xhdb A signal that directly receives two opposite states shows "conflict" in place of 0 or 1. | S V4 |
| REQ-SIM-73hp The details of a signal in conflict name the two sources and their states. | C V4 |

## Case: change or reopen a board during a simulation

On `sonde xilinx`, an electronics engineer has set `CTRL-D3` to 0 and `TDI-DIN-D0` to 1. With the
page still open, she adds a line to the blocks text: the view updates and her inputs stay set. She
closes the page and opens the board again the next day: nothing is set. A colleague who opens the
same board never sees her inputs.

| Rule | Priority |
|---|---|
| REQ-SIM-4gky The states that were set last as long as the page stays open; each page has its own, and a page that is opened or reloaded has none. | S V4 |
| REQ-SIM-80yr When the view updates after a change to the blocks text or the schematic, the states that were set are kept, except those of signals that no longer exist or that have become a supply or the ground. | S V4 |

## Case: set an input that sits inside a block

On `sonde xilinx`, `TDI-DIN-D0` runs from `J1` to `R7`, two components of the same block, so no link
carries it. An electronics engineer opens the details of the block J1, finds the signal among its
inner signals and sets it to 1 there. On the drawing, the link between J1 and U1 then reads
`R7.1 – U1.5` at 1, deduced.

| Rule | Priority |
|---|---|
| REQ-SIM-ypq5 During a simulation, the state of a signal follows its name, or its pins when it has no name, wherever the view gives that signal: on a link, in a selected link, in the exchanges table, on a rail, among the inner signals or the supplies of a block. | M V4 |
| REQ-SIM-xet7 The engineer sets a named signal with two buttons, 0 and 1, next to its name, in the details that give it, those of a link or those of a block. | M V4 |
| REQ-SIM-y0wy During a simulation, a click on a block, or the Enter key on it, shows its inner signals and its supplies in the side panel and closes its tooltip; a block that opens onto other blocks still opens. | M V4 |

## Case: write a wrong line about a chip

In the blocks text of `pic_programmer`, an electronics engineer writes four wrong lines: `U9`, which
is not on the board, behaves like a `74LS125`; `U2` behaves like a `74LS999`, which the tool does not
know; `U5`, a PIC with 18 pins, behaves like a `74LS125`; and a second line about `U2`. The board
opens anyway, each wrong line is ignored and pointed out, and `U2` keeps the function its value gives.

| Rule | Priority |
|---|---|
| REQ-SIM-nhnq A line that says how a chip behaves is ignored when it names no component of the schematic, and none renumbered since, with the warning "Not in the schematic" naming the reference. | C V4 |
| REQ-SIM-fyp3 A line that says a chip behaves like a chip that is not in the list is ignored, with a text warning that gives its line number and the chips of the list. | C V4 |
| REQ-SIM-afk9 A line that says how a chip behaves is ignored when that chip does not have the same pin numbers as the chip of the list, supply pins aside, with the warning "Pins do not match" naming both. | C V4 |
| REQ-SIM-p134 A second line that says how the same chip behaves is ignored, even when the first one is wrong, with a text warning giving its line number. | C V4 |

## Case: follow a signal from one level to another

An electronics engineer has split the sub-sheet `pic_sockets` of `pic_programmer` into two blocks. She
sets `PC-DATA-OUT` to 1 on the board, then opens `pic_sockets`: `DATA-RB7` is at 1 there too, on the
link between its two blocks. She sets it to 0 there to play the answer of the PIC, then goes back up:
the board shows it at 0 as well, and `PC-DATA-IN` follows.

| Rule | Priority |
|---|---|
| REQ-SIM-z0gc A signal has one state on the whole board, whatever the level where it is read or set and whatever its name at that level. | M V4 |
| REQ-SIM-h9kb The switch "Simulate" stays as the engineer left it when she changes level or when the view updates. | S V4 |

## Case: simulate in a page received from a colleague

An electronics engineer writes the view of `pic_programmer` to a file with `--static` and sends it to
a colleague who has neither c4-ish nor KiCad. The colleague opens the file, turns "Simulate" on, sets
`PC-DATA-OUT` to 1 and sees `DATA-RB7` go to 1. The page opens with nothing set: she tells the
colleague which inputs to set.

| Rule | Priority |
|---|---|
| REQ-SIM-vdh7 The simulation works the same way in the page written with `--static`. | S V4 |

## Case: read a signal named like a supply

On `pic_programmer`, `VCC_PIC` is the supply of the PIC, switched by the transistor `Q3`. The view
draws it as a rail because of its name, but nothing says it is on. An electronics engineer turns
"Simulate" on: the rail reads `VCC_PIC` unknown, and she sets it to 1 herself. On `sonde xilinx`,
`VCC_SENSE-ERROR*` is a signal sent back to the PC, and is unknown too.

| Rule | Priority |
|---|---|
| [REQ-SIM-sd7q] | |
| [REQ-SIM-cnpn] | |
| [REQ-SIM-ypq5] | |
| [REQ-VUE-qned] | |

## Case: read a board where nothing is set

An electronics engineer opens each board and turns "Simulate" on, without setting anything. On
`pic_programmer`, `VCC` is at 1 although it touches the transistor `Q3`; once she sets `PC-DATA-OUT`
to 1, `DATA-RB7` goes to 1 although the diodes `D4` and `D5` touch the path. On `sonde xilinx`,
`TD0-DONE` is unknown: `R2` pulls it to `VCC`, but nobody knows yet whether gate A of `U1` is cut off.

| Rule | Priority |
|---|---|
| REQ-SIM-96cb A diode, an LED, a capacitor or a connector does not stop the simulation and passes no state. | M V4 |
| REQ-SIM-pket As long as the tool cannot tell whether an output is cut off, the signal it reaches is unknown, even pulled by a resistor, unless a state was set on it. | M V4 |
| [REQ-SIM-nwnc] | |
| [REQ-SIM-5s26] | |

## Case: open a board whose chip has another name

An electronics engineer opens a board of her own, where the chip `U1` has the value `SN74LS125AN`.
The tool does not recognise it, and the details of its block say that `U1` is not simulated. She
writes in the blocks text that `U1` behaves like a `74LS125`, and the simulation goes through it.

| Rule | Priority |
|---|---|
| REQ-SIM-26zs In V4, the list of known chips holds the `74LS125` and the `74HC125`. | M V4 |
| [REQ-SIM-z592] | |
| [REQ-SIM-sanb] | |
| [REQ-SIM-2by4] | |

## Case: read a supply, and a signal pulled both ways

An electronics engineer turns "Simulate" on: `VCC` reads 1 with the word "supply", `GND` reads 0 with
the word "ground". On a board of her own, one resistor links a signal to `VCC`, another links it to
the ground, and nothing drives it: the real voltage is in between, which is analog, so the signal is
unknown.

| Rule | Priority |
|---|---|
| REQ-SIM-ntwn A signal that resistors pull both toward a supply and toward the ground is unknown, when nothing drives it. | C V4 |
| [REQ-SIM-3ms0] | |

## Case: start over, and update the board during a simulation

On `sonde xilinx`, an electronics engineer has set five signals, `PWR_3,3-5V` to 0 among them. She
writes in the blocks text that `PWR_3,3-5V` is a supply: the view updates, "Simulate" stays on, and
that signal is at 1, as a supply. She then removes all her inputs at once to try another setting.

| Rule | Priority |
|---|---|
| REQ-SIM-6j6s A button "Remove all" in the header, shown during a simulation and disabled while nothing is set, removes all the states that were set, at every level, and leaves the switch "Simulate" as it is. | C V4 |
| [REQ-SIM-h9kb] | |
| [REQ-SIM-80yr] | |

## Case: replay the path of a state

On `sonde xilinx`, an electronics engineer sets `TD0-PROG-D4` to 0. Six signals change at
once, and she cannot see in which order. She clicks "Play": the view goes back to the states it had
before, then the 0 moves on, from `TD0-PROG-D4` to the input of `U1`, to its output, to `TD0-DONE`
and the input of `U2` together, then to `DONE-SELECT*`. On `pic_programmer`, `PC-DATA-OUT` set to 1
takes three steps, `PC-DATA-OUT`, `DATA-RB7` and `PC-DATA-IN`: the two other signals it changes have
no name and sit inside the block of `U2`, where the view does not give them. `VPP_ON` set to 1 has
nothing to replay, since its whole path stays inside that block.

| Rule | Priority |
|---|---|
| REQ-SIM-qx4m "Play" replays the last change of an input, from the states before it, one step per second, in the order in which the state travels; signals reached at the same time make one step, and the playback buttons are disabled when no other signal of the level shown changes. | S V4 |
| REQ-SIM-gaje A step of the playback is a signal that the level shown gives, on the drawing or among the inner signals of a block; a signal it does not give is skipped. | S V4 |
| REQ-SIM-magk "Forward" and "Backward" move the playback by one step and pause it; "Play" resumes it. | C V4 |
| REQ-SIM-h5yx "Stop" ends the playback and shows all the states again. | S V4 |
| REQ-SIM-bbpg The current step of the playback is marked on the drawing, on the block when the signal is an inner one, and written in words with its number, the number of steps and the name of the signal. | S V4 |
| REQ-SIM-ej4k A change of an input, a change of level, an update of the view or turning "Simulate" off ends the playback, and the states then show all at once. | S V4 |
| REQ-SIM-p5sh At each step of the playback, the drawing brings the current step into view, without the engineer scrolling. | S V4 |
| REQ-SIM-gz4h When the same level is drawn again, after a click, a change of a state or an update of the view, the drawing keeps its scroll position, unless a step of the playback moves it. | S V4 |
| [REQ-SIM-vrtb] | |
