import { describe, it } from 'node:test';

describe('V4 T11 the line that says how a chip behaves', () => {
  it.todo('should say "U1 · behaves like 74LS125 (written in the blocks text)" and "U2 · behaves like 74LS125 (known by the tool)" in the details of their blocks when the blocks text holds "chip U1 74LS125" in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-72f1');
  it.todo('should say "Not simulated: U1" in the details of its block when no line says how U1 behaves in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-2by4');
  it.todo('should warn "Unknown chip "74LS999" on line 2 for U2, ignored (allowed: 74LS125, 74HC125)" when line 2 of the blocks text is "chip U2 74LS999" in pic_programmer · REQ-SIM-fyp3');
  it.todo('should warn "Pins do not match: U5 and 74LS125" when the blocks text holds "chip U5 74LS125" in pic_programmer · REQ-SIM-afk9');
  it.todo('should warn "Second chip line on line 4 for U2, ignored" and still bring DATA-RB7 to 1 from PC-DATA-OUT when the blocks text starts with the lines U9 74LS125, U2 74LS999, U5 74LS125 and U2 74LS125 in pic_programmer · REQ-SIM-p134');
  it.todo('should warn "Not in the schematic: U9" and open the board when the blocks text holds "chip U9 74LS125" in pic_programmer · REQ-SIM-nhnq');
  it.todo('should bring TDI-DIN to 1 when CTRL-D3 is set to 0, TDI-DIN-D0 to 1 and the blocks text holds "chip U1 74LS125" in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-sanb');
  it.todo('should say "U2 · behaves like 74LS125 (written in the blocks text)" when the blocks text holds "chip U2 74LS125" in pic_programmer, where U2 has the value 74HC125 · REQ-SIM-sanb');
  it.todo('should still simulate the chip and not warn that it is missing when U1, named by "chip U1 74LS125", is renumbered U7 in the schematic of sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-nhnq');
});
