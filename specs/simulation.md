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
| REQ-SIM-cnpn In the view, the engineer can set to 0 or to 1 any signal the author named, except a supply or the ground. | |
| REQ-SIM-3ms0 A signal shows its state, 0 or 1, with a word that says whether it was set or deduced. | |
| REQ-SIM-pq1x A state that was set, or that comes out of a logic chip, goes unchanged through a two-pin resistor to a signal that nothing else drives. | |
| REQ-SIM-vrtb When the engineer changes an input, the deduced states update at once, with nothing to launch. | |
