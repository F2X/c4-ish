import { describe, it } from 'node:test';

describe('a line of the blocks text that cannot apply', () => {
  it.todo('should show "Not in the netlist: S_OUT" in "Checks" when the netlist ecc83-pp.net is opened on its own and its blocks text holds feedback S_OUT · REQ-VUE-8crt');

  it.todo('should show "Assumption mark ignored on line 12" in "Checks" when line 12 of the blocks text of complex_hierarchy is ? block "Alimentation négative" · REQ-VUE-8658');

  it.todo('should draw the box of "Alimentation négative" with its role and no "? assumption" when line 12 of the blocks text of complex_hierarchy is ? block "Alimentation négative" · REQ-VUE-8658');

  it.todo('should show "Assumption mark ignored on line 13" in "Checks" and keep U102 in the box of "Alimentation négative" when line 13 of the blocks text of complex_hierarchy is ? U102 C105 C103 · REQ-VUE-8658');

  it.todo('should show "Not in the schematic: S_OUT" in "Checks" when the blocks text of complex_hierarchy holds feedback S_OUT · REQ-VUE-8crt');

  it.todo('should show no "↩ feedback" inside ampli_ht_vertical, the link of S_OUT+ staying plain, when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT · REQ-VUE-8crt');
});
