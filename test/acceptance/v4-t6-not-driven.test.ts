import { describe, it } from 'node:test';

describe('a signal that nothing drives any more', () => {
  it.todo('should read "not driven: U1.6 cut off by CTRL-D3" on TDI-DIN, and name U1.8 on TCK-CCLK and U1.11 on TMS-PROG, when CTRL-D3 is set to 1 in sonde xilinx · REQ-SIM-xbwb');
  it.todo('should read "not driven" on TDI-DIN, TCK-CCLK and TMS-PROG when TDI-DIN-D0 and CTRL-D3 are set to 1 in sonde xilinx · REQ-SIM-528f');
  it.todo('should read "not driven" on the signal between U1.6 and R11.2 when CTRL-D3 is set to 1 in sonde xilinx, with R11, R12 and R13 in a block of their own · REQ-SIM-528f');
  it.todo('should read 1 with the word "set" on TDI-DIN and "not driven" on TCK-CCLK when CTRL-D3 and TDI-DIN are set to 1 in sonde xilinx · REQ-SIM-528f');
});
