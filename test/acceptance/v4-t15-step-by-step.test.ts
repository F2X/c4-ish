import { describe, it } from 'node:test';

describe('V4 T15 step forward and backward', () => {
  it.todo('should ask the browser to bring the link between J1 and U1 into view when the playback reaches step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-p5sh');
  it.todo('should stay one second on step 2, then show step 3, when "Play" is clicked while the playback is paused at step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk');
  it.todo('should show "Backward" disabled at step 1 and "Forward" disabled at step 5, which stays shown, when the playback is paused at each end of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk');
  it.todo('should go back to step 2 and still show it five seconds later, with the four signals after it unknown, when "Backward" is clicked at step 3 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk');
  it.todo('should go to step 4 and still show it five seconds later, with only DONE-SELECT* unknown, when "Forward" is clicked at step 3 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk');
  it.todo('should show "Forward" and "Backward" disabled when no playback runs, after TD0-PROG-D4 is set to 0 in sonde xilinx and after VPP_ON is set to 1 in pic_programmer · REQ-SIM-magk');
  it.todo('should show the six signals at 0 and no step marked or written when "Stop" is clicked while the playback is paused at step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-h5yx');
  it.todo('should end the playback and show the six signals at 1 when TD0-PROG-D4 is set to 1 while the playback is paused at step 2 of its path in sonde xilinx · REQ-SIM-ej4k');
});
