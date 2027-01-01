# Plan: V4

Spec: specs/simulation.md
Demo review: a slice ends when its demo can be played in the product itself, not only in tests. Stop there and show it to the PM; the next slice starts after their reply.
Tests: each test reads what the user gets (the screen, the file, the command's output), never a function that only tests call.

## T1 · A 1 goes through a chip

Demo: On `pic_programmer`, with "Simulate" on and `PC-DATA-OUT` set to 1, `DATA-RB7` reads 1 with the word "deduced".
Depends on: none
Delivers: [REQ-SIM-cnpn], [REQ-SIM-3ms0], [REQ-SIM-pq1x], [REQ-SIM-vrtb], [REQ-SIM-z592], [REQ-SIM-6amv], [REQ-SIM-sd7q], [REQ-SIM-5s26], [REQ-SIM-ffkk], [REQ-SIM-96cb], [REQ-SIM-26zs]

## T2 · The pull resistor

Demo: On `pic_programmer`, `PC-DATA-OUT` reads 0 as soon as "Simulate" is on, because `R4` pulls it, and 1 once the engineer sets it to 1.
Depends on: T1
Delivers: [REQ-SIM-kkkb], [REQ-SIM-hgwf]

## T3 · A gate that may be cut off

Demo: On `sonde xilinx`, `TD0-DONE` reads "unknown" until `TD0-PROG-D4` is set.
Depends on: T2
Delivers: [REQ-SIM-pket]

## T4 · The stop at the transistor

Demo: On `pic_programmer`, with `VPP_ON` set to 1, the 1 stops at `Q1` and the signals after it read "unknown".
Depends on: T2
Delivers: [REQ-SIM-nwnc]

## T5 · Set and read everywhere

Demo: On `sonde xilinx`, with `TDI-DIN-D0` set to 1 in the details of the block J1, the link between J1 and U1 reads `R7.1 – U1.5` at 1.
Depends on: T1
Delivers: [REQ-SIM-ypq5], [REQ-SIM-xet7], [REQ-SIM-z0gc], [REQ-SIM-y0wy]

## T6 · Not driven

Demo: On `sonde xilinx`, with `CTRL-D3` set to 1, `TDI-DIN` reads "not driven" and its details name the output that is cut off and `CTRL-D3`.
Depends on: T3
Delivers: [REQ-SIM-528f], [REQ-SIM-xbwb]

## T14 · Replay a path

Demo: On `sonde xilinx`, with `TD0-PROG-D4` set to 0, "Play" moves the 0 forward in 5 steps up to `DONE-SELECT*`.
Depends on: T5
Delivers: [REQ-SIM-qx4m], [REQ-SIM-gaje], [REQ-SIM-h5yx], [REQ-SIM-bbpg], [REQ-SIM-ej4k]

## T15 · Step forward and backward

Demo: At step 3 of the path of `TD0-PROG-D4`, "Backward" goes back to step 2 and the playback stays paused.
Depends on: T14
Delivers: [REQ-SIM-magk], [REQ-SIM-p5sh]

## T7 · Why a signal is unknown

Demo: On `pic_programmer`, the details of a signal that is unknown because of `Q1` name `Q1`.
Depends on: T4
Delivers: [REQ-SIM-q6tz], [REQ-SIM-z6qy]

## T8 · Conflict

Demo: On `pic_programmer`, with `PC-DATA-OUT` set to 1 and `PC-DATA-IN` set to 0, `PC-DATA-IN` reads "conflict".
Depends on: T1
Delivers: [REQ-SIM-xhdb]

## T9 · Keep or remove the set states

Demo: On `sonde xilinx`, the states that were set are still there after a change to the blocks text, and the engineer can remove one of them.
Depends on: T5
Delivers: [REQ-SIM-5t8h], [REQ-SIM-4gky], [REQ-SIM-80yr], [REQ-SIM-h9kb], [REQ-SIM-gz4h]

## T10 · The page sent to a colleague

Demo: In the page of `pic_programmer` written with `--static`, with "Simulate" on and `PC-DATA-OUT` set to 1, `DATA-RB7` reads 1.
Depends on: T1
Delivers: [REQ-SIM-vdh7]

## T11 · The line that says how a chip behaves

Demo: On a copy of `sonde xilinx` where `U1` has the value `SN74LS125AN`, a line that says `U1` behaves like a `74LS125` makes the simulation go through it, and a wrong line gives a warning.
Depends on: T3
Delivers: [REQ-SIM-sanb], [REQ-SIM-72f1], [REQ-SIM-2by4], [REQ-SIM-nhnq], [REQ-SIM-fyp3], [REQ-SIM-afk9], [REQ-SIM-p134]

## T12 · Where a state comes from

Demo: The details of a signal name the resistor that pulls it, or the two sources that put it in conflict.
Depends on: T8
Delivers: [REQ-SIM-j3wy], [REQ-SIM-73hp], [REQ-SIM-ntwn]

## T13 · Remove everything

Demo: One action removes all the states that were set, and "Simulate" stays on.
Depends on: T9
Delivers: [REQ-SIM-6j6s]
