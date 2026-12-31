import { describe, it } from 'node:test';

describe('a simulation set and read everywhere in the view', () => {
  it.todo('should read "R7.1 – U1.5 · 1 (deduced)" on the link between J1 and U1 when TDI-DIN-D0 is set to 1 in the details of the block J1 of sonde xilinx · REQ-SIM-ypq5');

  it.todo('should read VCC at 1 with the word "supply" and GND at 0 with the word "ground" in the details of the block U2, and "VCC_PIC · unknown" in the tooltip of pic_sockets, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-ypq5');

  it.todo('should give no button to VCC and GND in the details of the block U2 when "Simulate" is on in pic_programmer · REQ-SIM-cnpn');

  it.todo('should read "VCC_PIC · power · 1 (set)" on the rail VCC_PIC when it is set to 1 in the details of a block of pic_programmer · REQ-SIM-xet7');

  it.todo('should read 1 with the word "set" on TDI-DIN-D0 when its button 1 is pressed in the details of the block J1 of sonde xilinx · REQ-SIM-xet7');

  it.todo('should read "R7.1 – U1.5 · 1 (deduced)" in the row of J1 and U1 of the exchanges table when TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-ypq5');

  it.todo('should read "unknown" on VCC_SENSE-ERROR* in the details of the block J1 when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-ypq5');

  it.todo('should read 1 then 0 with the word "deduced" on TDI-DIN when CTRL-D3 is set to 0 and TDI-DIN-D0 to 1 then to 0 in sonde xilinx · REQ-SIM-pq1x');

  it.todo('should read 1 with the word "deduced" on DATA-RB7 between the two blocks of pic_sockets when PC-DATA-OUT is set to 1 on the board of pic_programmer · REQ-SIM-z0gc');

  it.todo('should read 0 with the word "set" on DATA-RB7 and 0 with the word "deduced" on PC-DATA-IN when DATA-RB7 is set to 0 inside pic_sockets, with PC-DATA-OUT at 1 on the board of pic_programmer · REQ-SIM-z0gc');

  it.todo('should list the 6 inner signals of the block J1 in the side panel when J1 is clicked, with "Simulate" on in sonde xilinx · REQ-SIM-y0wy');
});
