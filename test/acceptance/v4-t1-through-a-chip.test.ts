import { describe, it } from 'node:test';

describe('a simulation that goes through a logic chip', () => {
  it.todo('should read "unknown" on the rail VCC_PIC when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-sd7q');
  it.todo('should read 1 with the word "supply" on the rail VCC when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-sd7q');
  it.todo('should read "unknown" on TDI-DIN when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-ffkk');
  it.todo('should read 0 on PC-DATA-IN when DATA-RB7 is set to 0 in pic_programmer · REQ-SIM-ffkk');
  it.todo('should keep DATA-RB7 at "unknown" when PC-DATA-OUT is set to 1 in a copy of pic_programmer where U2 has the value 74HC125N · REQ-SIM-z592');
  it.todo('should read on DATA-RB7 the state set on PC-DATA-OUT when U2 has the value 74hc125, in lower case, in a copy of pic_programmer · REQ-SIM-z592');
  it.todo('should read on DATA-RB7 the state set on PC-DATA-OUT when U2 has the value 74LS125 in a copy of pic_programmer · REQ-SIM-26zs');
  it.todo('should show no state when pic_programmer opens, then the states once "Simulate" is turned on · REQ-SIM-6amv');
  it.todo('should read 1 on PC-DATA-OUT when the engineer sets it to 1 in pic_programmer · REQ-SIM-cnpn');
  it.todo('should say "set" on PC-DATA-OUT and "deduced" on DATA-RB7 when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-3ms0');
  it.todo('should read 0 on DATA-RB7, through R3 and R12, when PC-DATA-OUT is set to 0 in pic_programmer · REQ-SIM-pq1x');
  it.todo('should bring DATA-RB7 to 0 with no other action when PC-DATA-OUT goes from 1 to 0 in pic_programmer · REQ-SIM-vrtb');
  it.todo('should read "unknown", never 0, on R7.1 – U1.5 when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-5s26');
  it.todo('should read 1 on DATA-RB7 although D4 and D5 touch the path when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-96cb');
});
