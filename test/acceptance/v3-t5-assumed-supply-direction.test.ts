import { describe, it } from 'node:test';

describe('a supply or a direction given by a line marked as an assumption', () => {
  it.todo('should read "HT · power · Declared · ? assumption" on the rail HT, the mark staying at the end of the label, when "Show origin" is on and the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7');

  it.todo('should carry no "? assumption" on a link whose two connectors give the same direction when one connector line is not marked and the other is marked as an assumption · REQ-VUE-7ckd');

  it.todo('should read "HT · power · ? assumption" on the rail HT of the diagram when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7');

  it.todo('should end the row of HT in the exchanges table with "? assumption" when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7');

  it.todo('should read "PIEZO_IN · signal · in · ? assumption" on the link from outside of ampli_ht_vertical when the blocks text of complex_hierarchy holds ? connector P201 in · REQ-VUE-7ckd');

  it.todo('should read "+12V · power", with no mark, on the rail +12V whose supplies line is not marked when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7');
});
