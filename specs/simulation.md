# Simulation

Intent: As an electronics engineer, I want to set the state of the inputs of a digital board and see the 0s and 1s travel between its blocks, so that I understand what the board does without building it or opening KiCad.
Projection: simulating analog boards too, with their voltages and currents; then, once analog is there, time: clocks, delays and waveforms.
MVP intent (V4): An engineer opens `sonde xilinx` or `pic_programmer`, sets inputs to 0 or 1 and sees in the view the state of each signal between the blocks; a signal the tool cannot deduce is shown as unknown. Analog behaviour, clocks and delays, chips with a memory or a program, and checking expected results are left out.
