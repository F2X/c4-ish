import { describe, it } from 'node:test';

describe('V4 T9 keep or remove the set states', () => {
  it.todo('should keep TDI-DIN-D0 at 1 with the word "set" when R7 is removed from the schematic after TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-80yr');
  it.todo('should show PWR_3,3-5V at 1 with the word "supply" and no button, then "unknown", when a power line for it is added to the blocks text, then removed, after it is set to 0 in sonde xilinx · REQ-SIM-80yr');
  it.todo('should show "unknown" on PROG, then on TD0-PROG-D4, when TD0-PROG-D4, set to 0, is renamed PROG in the schematic, then back, in sonde xilinx · REQ-SIM-80yr');
  it.todo('should bring DATA-RB7 and PC-DATA-IN to 1 with the word "deduced" when "Remove" is clicked on DATA-RB7, set to 0, while PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-5t8h');
  it.todo('should show "unknown" on TDI-DIN-D0 and no longer show its "Remove" button when "Remove" is clicked after TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-5t8h');
  it.todo('should start at "Step 1 of 5: TD0-PROG-D4 · unknown" when "Play" is clicked after the state set to 0 on TD0-PROG-D4 is removed in sonde xilinx · REQ-SIM-qx4m');
  it.todo('should keep the scroll position of the drawing when the link between J1 and U1 is clicked after the drawing is scrolled to the right in sonde xilinx · REQ-SIM-gz4h');
  it.todo('should keep the scroll position of the drawing when the blocks text changes after the drawing is scrolled to the right in sonde xilinx · REQ-SIM-gz4h');
  it.todo('should keep CTRL-D3, TDI-DIN-D0, TD0-PROG-D4 and CLK-D1 as they were set when a role is added to the block of J1 in the blocks text of sonde xilinx · REQ-SIM-80yr');
  it.todo('should give J1.3 in GND, at 0 with the word "ground" and no button, when the label CLK-D1, set to 1, is replaced by GND in the schematic of sonde xilinx · REQ-SIM-80yr');
  it.todo('should show nothing set when sonde xilinx is opened in a second page after CTRL-D3 and TDI-DIN-D0 are set in the first · REQ-SIM-4gky');
  it.todo('should keep "Simulate" on when pic_sockets is opened, then left with "Up", in pic_programmer · REQ-SIM-h9kb');
  it.todo('should keep "Simulate" on when the blocks text of sonde xilinx changes · REQ-SIM-h9kb');
});
