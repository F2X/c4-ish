import { describe, it } from 'node:test';

describe('V4 T8 conflict', () => {
  it.todo('should show "conflict" on PC-DATA-IN and keep PC-DATA-OUT at 1 when PC-DATA-OUT is set to 1 and PC-DATA-IN to 0 in pic_programmer · REQ-SIM-xhdb');
  it.todo('should end on "Step 3 of 3: PC-DATA-IN · conflict" when PC-DATA-IN is set to 0, then PC-DATA-OUT to 1, and the path is played in pic_programmer · REQ-SIM-xhdb');
  it.todo('should show "conflict" on PC-DATA-IN when it is the only signal set, to 1, against the 0 that U2 outputs in pic_programmer · REQ-SIM-xhdb');
  it.todo('should keep DATA-RB7 at 0 with the word "set", without a conflict, when PC-DATA-OUT is set to 1 and DATA-RB7 to 0 on the other side of R12 in pic_programmer · REQ-SIM-xhdb');
  it.todo('should show 1 with the word "set" on PC-DATA-IN, without a conflict, when PC-DATA-OUT and PC-DATA-IN are both set to 1 in pic_programmer · REQ-SIM-xhdb');
  it.todo('should show "conflict" on a signal when two outputs of U1 wired together output 1 and 0 on a test schematic · REQ-SIM-xhdb');
  it.todo('should show "unknown", not "conflict", on a signal behind a resistor when the signal on the other side of the resistor is in conflict on a test schematic · REQ-SIM-xhdb');
});
