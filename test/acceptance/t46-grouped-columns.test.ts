import { describe, it } from 'node:test';

describe('read grouped columns', () => {
  it.todo('should put the declared rail +12V under "What comes in", not "What it makes", since "Entrée 12 V" holds P102 written `in`, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-3z5m');
  it.todo('should put the declared rail VPP under "What it makes" with `U4 · LT1373` when `supplies VPP` is written under it, a block with no power entry, in pic_programmer · REQ-VUE-3z5m');
  it.todo('should share one line for connectors carrying the same signals, "PIEZO_IN (P201, P301)" and "PIEZO_OUT (P202, P302)", references in natural order, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-hra2');
  it.todo('should share the one line "Capteur — PIEZO_IN — P201, P301" when `outside P201 "Capteur"` and `outside P301 "Capteur"` are written in complex_hierarchy · REQ-VUE-hra2');
  it.todo('should give two rows, "P1 · IN — 1 unnamed — P1" and one for P2, since their unnamed signals are on different nets, when `connector P1 in` and `connector P2 in` are written in ecc83-pp · REQ-VUE-j8zd');
  it.todo('should show "1 unnamed" on the row of P1 · IN as its link does when `connector P1 in` is written in ecc83-pp · REQ-VUE-0j82');
});
