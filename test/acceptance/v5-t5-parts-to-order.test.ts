import { describe, it } from 'node:test';

describe('V5 T5 · the parts to order', () => {
  it.todo('should give 36 lines for 56 parts, with R1 to R7 on one line of quantity 7, when the file of pic_programmer is made · REQ-DOC-chdn');
  it.todo('should give R8 and RV1, both of value 1K, two lines with their two footprints, when the file of pic_programmer is made · REQ-DOC-chdn');
  it.todo('should read "Not to order: JP1, P101 to P106 (excluded from the BOM in KiCad)" under the list, with no line for them, when the file of pic_programmer is made · REQ-DOC-5g1v');
  it.todo('should name R1 under the list with the reason "Do not populate" when R1 is marked so in the schematic of pic_programmer · REQ-DOC-5g1v');
  it.todo('should copy C4 as "0", R10 as "5,1K" and C1 as "100µF" when the file of pic_programmer is made · REQ-DOC-wgqf');
  it.todo('should keep "2.2K" and "2,2K" on two lines when R9 is rewritten "2,2K" in the schematic of pic_programmer · REQ-DOC-wgqf');
  it.todo('should hold the cover, the checks, the two levels, the lists by block, then the parts to order, when the file of pic_programmer is made · REQ-DOC-k9v7');
  it.todo('should give each level right before its own sub-levels when the file of complex_hierarchy is made with ampli_ht split · REQ-DOC-k9v7');
  it.todo('should read "not to order: excluded from the BOM in KiCad" on the line of JP1, in the list of "VCC_PIC switch", when the file of pic_programmer is made · REQ-DOC-3281');
});
