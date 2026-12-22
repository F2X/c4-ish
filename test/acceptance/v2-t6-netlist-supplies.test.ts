import { describe, it } from 'node:test';

describe('see the supplies of a netlist opened on its own', () => {
  it.todo('should ignore the line power VBAT and warn Not in the netlist: VBAT when it is written in pic_programmer.blocks and the pic_programmer netlist is opened alone · REQ-VUE-9f2s');
  it.todo('should make VPP a power net when supplies VPP is written under the block U4 · LT1373 and the pic_programmer netlist is opened alone · REQ-VUE-6kys');
  it.todo('should draw a rail VPP from U4 · LT1373 reaching U2 · 74HC125, marked Declared when Show origin is on, when supplies VPP is written under the block U4 · LT1373 and the pic_programmer netlist is opened alone · REQ-VUE-ygs9');
  it.todo('should make VCC a power net entering U2 · 74HC125 and U4 · LT1373, and /pic_sockets/VCC_PIC one entering pic_sockets, when the pic_programmer netlist is opened alone · REQ-VUE-d667');
  it.todo('should draw a rail VCC from U2 · 74HC125, the block of U3, reaching U4 · LT1373 when the pic_programmer netlist is opened alone · REQ-VUE-q88z');
  it.todo('should draw no rail /pic_sockets/VCC_PIC and keep it in the power nets of pic_sockets when the pic_programmer netlist is opened alone · REQ-VUE-kr0n');
  it.todo('should give pic_sockets the ground GND when the pic_programmer netlist is opened alone · REQ-VUE-ttzp');
  it.todo('should flag J1 · DB9-FEMAL No power and not pic_sockets when the pic_programmer netlist is opened alone · REQ-VUE-ke4h');
  it.todo('should make VPP a power net of U2 · 74HC125 and U4 · LT1373 with no rail when power VPP is written in pic_programmer.blocks and the pic_programmer netlist is reopened · REQ-VUE-rrwq');
  it.todo('should flag no block No power and state that the author marked no power when the converted ecc83-pp.net is opened alone · REQ-VUE-jb6x');
});
