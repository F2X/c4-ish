import { describe, it } from 'node:test';

describe('V5 T13 · the change marks', () => {
  it.todo('should print "New" and "Changed in the schematic" on the drawing, and list them as "Warning" on the checks page, when R22 was added to pic_programmer since the text was saved · REQ-DOC-cceb');
  it.todo('should print "To re-read" on the block and list it as "Warning" when R16 went from 62K to 68K since the text was saved · REQ-DOC-cceb');
  it.todo('should print "Renumbered in the schematic" on the block and list it as "Warning" when one of its components was renumbered since the text was saved · REQ-DOC-cceb');
  it.todo('should print and list no change mark when nothing changed in pic_programmer since the text was saved · REQ-DOC-cceb');
});
