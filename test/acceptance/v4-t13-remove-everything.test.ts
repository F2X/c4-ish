import { describe, it } from 'node:test';

describe('V4 T13 remove everything', () => {
  it.todo('should bring PC-DATA-OUT and DATA-RB7 back to 0 with the word "deduced" when "Remove all" is clicked inside pic_sockets after PC-DATA-OUT is set to 1 on the board and DATA-RB7 to 0 inside pic_sockets in pic_programmer · REQ-SIM-6j6s');
  it.todo('should show "unknown" on CTRL-D3, TDI-DIN-D0, TD0-PROG-D4 and CLK-D1, keep PWR_3,3-5V at 1 with the word "supply" and keep "Simulate" on when "Remove all" is clicked after the five are set and a power line for PWR_3,3-5V is added to the blocks text in sonde xilinx · REQ-SIM-6j6s');
  it.todo('should end the playback and show no step when "Remove all" is clicked at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-6j6s');
  it.todo('should disable "Play" when "Remove all" is clicked after PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-6j6s');
  it.todo('should disable "Remove all" when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-6j6s');
});
