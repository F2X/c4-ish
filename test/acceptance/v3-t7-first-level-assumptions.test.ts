import { describe, it } from 'node:test';

describe('an assumption in the three columns of the first level', () => {
  it.todo('should read ""P202 · CONN_2" goes out on connector P202. ? assumption" under "What goes out", and a sentence of P302 of its own with no mark, when the blocks text of complex_hierarchy holds ? connector P202 out and connector P302 out · REQ-VUE-r8xk');

  it.todo('should read "+12V comes in through Entrée 12 V. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds ? supplies +12V under "Entrée 12 V" · REQ-VUE-r8xk');

  it.todo('should read "Entrée 12 V: takes the external 12 V on P102, D101 guards against reversed polarity. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds that role on one line marked as an assumption · REQ-VUE-bmrh');

  it.todo('should show "? assumption" after "takes the external 12 V on P102" and none at the end of the sentence of "Entrée 12 V" under "What comes in" when its role in complex_hierarchy has two lines and only the first is marked as an assumption · REQ-VUE-bmrh');

  it.todo('should read "Power comes from "Alimentation 12 V", on connector P102. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds ? connector P102 in · REQ-VUE-r8xk');

  it.todo('should read "Connectors P202 and P302 go out. ? assumption" under "What goes out" when the blocks text of complex_hierarchy holds ? connector P202 out and ? connector P302 out · REQ-VUE-r8xk');

  it.todo('should show no "? assumption" in the sentence "Entrée haute tension: takes the high voltage HT on P101 for the output stages." when only the role of "Entrée 12 V" is marked as an assumption in complex_hierarchy · REQ-VUE-bmrh');
});
