import { describe, it } from 'node:test';

describe('a feedback line that names a supply, is assumed, or shares its link', () => {
  it.todo('should show "Not a signal: GND" in "Checks" when the blocks text of complex_hierarchy holds feedback GND · REQ-VUE-dk4a');

  it.todo('should read "S_OUT+ ↩ feedback · ? assumption" in the row of the link under "Exchanged" inside ampli_ht_vertical when the amplifier sheet of complex_hierarchy is split and the blocks text holds ? feedback S_OUT+ · REQ-VUE-p9dj');

  it.todo('should show "Not a signal: VCC" in "Checks" and draw no dashed link when the blocks text of complex_hierarchy holds feedback VCC · REQ-VUE-dk4a');

  it.todo('should read "S_OUT+ ↩ feedback · ? assumption" on the link between "Étage de sortie" and "Amplification réglable" inside ampli_ht_vertical when the amplifier sheet of complex_hierarchy is split and the blocks text holds ? feedback S_OUT+ · REQ-VUE-p9dj');

  it.todo('should keep the thin plain stroke of a link of signals, reading "S_OUT+ ↩ feedback" next to the other name, when a link between two blocks of an amplifier of complex_hierarchy carries S_OUT+ and a second signal that is not a feedback and the blocks text holds feedback S_OUT+ · REQ-VUE-grrx');
});
