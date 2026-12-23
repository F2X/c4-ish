import { describe, it } from 'node:test';

describe('a link that carries only feedback signals', () => {
  it.todo('should draw dashed the link between "Étage de sortie" and "Amplification réglable" inside ampli_ht_vertical, of kind "signal" and reading "S_OUT+ ↩ feedback · signal", when the amplifier sheet of complex_hierarchy is split into these two blocks and the blocks text holds feedback S_OUT+ · REQ-VUE-tk8p');

  it.todo('should keep the thick stroke and the kind "power" on the link that P102 brings from outside, not dashed, when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-tk8p');

  it.todo('should draw dashed the link between the two blocks inside ampli_ht_horizontal too when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT+ · REQ-VUE-tk8p');

  it.todo('should keep the thin plain stroke of a link of signals between the two blocks inside ampli_ht_vertical when the amplifier sheet is split and the blocks text holds no feedback line · REQ-VUE-tk8p');
});
