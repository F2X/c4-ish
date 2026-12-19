import { describe, it } from 'node:test';

describe('tell a rail from a signal by its stroke', () => {
  it.todo('should read the kind word on each rail and link, "VCC · power" for the rail of pic_programmer and the word "signal" on the link of U2 · 74HC125 and J1 · DB9-FEMAL, when pic_programmer is opened · REQ-VUE-6yzw');
  it.todo('should read "12Vext · power" on the link of P102, a power entry although 12Vext is no power net, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-6yzw');
  it.todo('should draw the rail VCC from U3 · 7805 thick and the links pic_sockets — U2 · 74HC125 and U2 · 74HC125 — J1 · DB9-FEMAL thin when pic_programmer is opened · REQ-VUE-4d8c');
  it.todo('should draw the link of the power entry P102 thick when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-4d8c');
  it.todo('should mark with a filled dot each branch of the rail VCC reaching D9 · GREEN-LED, U2 · 74HC125, U4 · LT1373 and Ungrouped, when pic_programmer is opened · REQ-VUE-jpn9');
});
