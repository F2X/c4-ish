import { describe, it } from 'node:test';

describe('V5 T16 · an area left out of the order', () => {
  it.todo('should order 66 parts of 68, name D201 and D301 under the list and keep their line in their block, when an area marked "Do not populate" is drawn around D201 in the amplifier sheet of complex_hierarchy · REQ-VUE-61ha');
  it.todo('should leave out only C104 and D101 when an area marked "Do not populate" is drawn around them and the frame of a sub-sheet · REQ-VUE-61ha');
  it.todo('should order 66 parts and name D201 and D301 with the reason "excluded from the BOM in KiCad" when the area around D201 is excluded from the BOM · REQ-DOC-ge7m');
  it.todo('should leave D201 out of the parts to order when the area only cuts its edge · REQ-DOC-rjvj');
  it.todo('should keep D201 in the parts to order when the area only touches its value text · REQ-DOC-rjvj');
  it.todo('should keep U201 in the parts to order when one of its two parts is in the area, and leave U201 and U301 out when both are · REQ-DOC-h8sg');
});
