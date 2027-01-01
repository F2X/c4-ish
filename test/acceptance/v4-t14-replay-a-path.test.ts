import { describe, it } from 'node:test';

describe('replay the path of a state', () => {
  it.todo('should show step 1 at once, with TD0-PROG-D4 at 0 and the five other signals of its path back to unknown, when "Play" is clicked after TD0-PROG-D4 is set to 0 in sonde xilinx · REQ-SIM-qx4m');

  it.todo('should end by itself, with no step marked or written and the six signals at 0, when one second has passed after step 5 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-qx4m');

  it.todo('should mark the link between U2 and J1 and read "Step 3 of 3: PC-DATA-IN · 1 (deduced)" when the playback of PC-DATA-OUT set to 1 reaches step 3 in pic_programmer · REQ-SIM-bbpg');

  it.todo('should mark both signals and read "Step 4 of 5: R4.1 – U2.3 · 0 (deduced), TD0-DONE · 0 (deduced)" when the playback of TD0-PROG-D4 set to 0 reaches step 4 in sonde xilinx · REQ-SIM-bbpg');

  it.todo('should show "Play" and "Stop" disabled when "Simulate" has just been turned on, and when VPP_ON is then set to 1, in pic_programmer · REQ-SIM-qx4m');

  it.todo('should bring the signals to 0 one step per second, TD0-PROG-D4, R6.1 – U1.1, the output of U1, TD0-DONE with R4.1 – U2.3, then DONE-SELECT*, when the path of TD0-PROG-D4 set to 0 is played in sonde xilinx · REQ-SIM-qx4m');

  it.todo('should start from the states at 0 and move the 1 forward when TD0-PROG-D4 is set to 0, then to 1, then "Play" is clicked in sonde xilinx · REQ-SIM-qx4m');

  it.todo('should take three steps, PC-DATA-OUT, DATA-RB7 and PC-DATA-IN, when the path of PC-DATA-OUT set to 1 is played in pic_programmer · REQ-SIM-gaje');

  it.todo('should show the six signals at 0 and no step marked or written when "Stop" is clicked at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-h5yx');

  it.todo('should mark the block J1 at step 1, then the link between J1 and U1 at step 2, when the path of TD0-PROG-D4 is played in sonde xilinx · REQ-SIM-bbpg');

  it.todo('should end the playback and show the six signals at 1 when TD0-PROG-D4 is set to 1 at step 2 of its path in sonde xilinx · REQ-SIM-ej4k');

  it.todo('should end the playback and show DATA-RB7 at 1 when pic_sockets, split into two blocks, is opened at step 1 of the path of PC-DATA-OUT in pic_programmer · REQ-SIM-ej4k');

  it.todo('should end the playback and show the six signals at 0 when a line is added to the blocks text at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-ej4k');

  it.todo('should end the playback and show the six signals at 0 when "Simulate" is turned off at step 2 of the path of TD0-PROG-D4, then on again, in sonde xilinx · REQ-SIM-ej4k');
});
