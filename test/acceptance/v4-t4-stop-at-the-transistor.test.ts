import { describe, it } from 'node:test';

describe('a simulation that a part the tool does not simulate stops', () => {
  it.todo('should read "unknown" on VPP/MCLR when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc');

  it.todo('should read "unknown" on the signal between R9 and D8, one resistor after Q2, when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc');

  it.todo('should read "unknown" on the signal between R15 and the potentiometer RV1 when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-nwnc');

  it.todo('should read 1 with the word "deduced" on the signal between R8 and Q1 when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc');

  it.todo('should read 1 with the word "set" on VPP/MCLR when it is set to 1 in pic_programmer · REQ-SIM-nwnc');

  it.todo('should read 1 with the word "supply" on VCC, although it touches Q3, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-nwnc');
});
