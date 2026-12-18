import { describe, it } from 'node:test';

describe('T18 · find where a supply comes from', () => {
  it.todo('should list under "Unknown source" for +12V the blocks ampli_ht_vertical (U201), ampli_ht_horizontal (U301), D101 · 1N4007 (D101), U101 · 78L05 (U101) and "Ungrouped" (C104), with the line `supplies +12V`, when complex_hierarchy is opened · REQ-VUE-3pya');
  it.todo('should list under "Unknown source" for VCC_PIC the blocks pic_sockets (C6 C7 P2 P3 U1 U5 U6), U2 · 74HC125 (Q3), D12 · YELLOW-LED (R21) and "Ungrouped" (JP1), with the line `supplies VCC_PIC`, when pic_programmer is opened · REQ-VUE-3pya');
  it.todo('should list under "Unknown source" "Unnamed power net: C1 pin 1, P3 pin 1, U1 pin 6" when ecc83-pp, whose PWR_FLAG sits on a net with no name, is opened · REQ-VUE-zjms');
  it.todo('should say "No power: not checked, the marked power net has no name" in the summary when ecc83-pp, whose PWR_FLAG sits on a net with no name, is opened · REQ-VUE-zjms');
});
