import { describe, it } from 'node:test';

describe('V5 T15 · a sheet left out of the order', () => {
  it.todo('should order 39 parts of 68, name the 29 others under the list and keep the line of U201 in its block, when the sheet ampli_ht_vertical of complex_hierarchy is marked "Do not populate" · REQ-VUE-ypht');
  it.todo('should leave out the parts of a sheet placed inside the sheet marked "Do not populate" when that inner sheet has no mark · REQ-VUE-ypht');
  it.todo('should order 39 parts and name the 29 others with the reason "excluded from the BOM in KiCad" when the sheet ampli_ht_vertical of complex_hierarchy is excluded from the BOM · REQ-DOC-djpk');
  it.todo('should keep U201 in the parts to order when one of its units is in the excluded sheet and the other in the root sheet · REQ-DOC-0142');
  it.todo('should leave U201 out of the parts to order when its units are in two sheets, both excluded · REQ-DOC-0142');
});
