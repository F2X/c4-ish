import { describe, it } from 'node:test';

describe('V4 T12 where a state comes from', () => {
  it.todo('should name R2 and VCC, and not R14, in the details of TD0-DONE, at 1 with the word "deduced", when TD0-PROG-D4 is set to 1 in sonde xilinx · REQ-SIM-j3wy');
  it.todo('should name the state set to 0 and the 1 of U2.11 in the details of PC-DATA-IN, in conflict, when PC-DATA-OUT is set to 1 and PC-DATA-IN to 0 in pic_programmer · REQ-SIM-73hp');
  it.todo('should name R4 and GND in the details of PC-DATA-OUT, at 0 with the word "deduced", when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-j3wy');
  it.todo('should name no resistor in the details of TD0-DONE, at 0 with the word "deduced", when TD0-PROG-D4 is set to 0 in sonde xilinx · REQ-SIM-j3wy');
  it.todo('should name no resistor in the details of DATA-RB7, at 1 with the word "deduced", when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-j3wy');
  it.todo('should show "unknown" on a signal that one resistor links to VCC and another to GND when nothing drives it on a test schematic · REQ-SIM-ntwn');
});
