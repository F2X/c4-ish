import { describe, it } from 'node:test';

describe('V5 T12 · changed since', () => {
  it.todo('should read "Changed since the file of" with the date of the first file, then "revision still 0.1", when only the footprint of C2 changed in ecc83-pp · REQ-DOC-jx94');
  it.todo('should say so when only pins 1 and 2 of P4 are swapped in ecc83-pp · REQ-DOC-jx94');
  it.todo('should say so when only the value of P5 went from MOUNTING_HOLE to CONN_1 in ecc83-pp · REQ-DOC-jx94');
  it.todo('should say so when a component was removed from ecc83-pp · REQ-DOC-jx94');
  it.todo('should say nothing when R1 only moved on the drawing of ecc83-pp · REQ-DOC-jx94');
  it.todo('should say nothing on the first file made at a revision, and on the first one after the revision changed · REQ-DOC-jx94');
  it.todo('should compare complex_hierarchy, which has no revision, with the first file made without one · REQ-DOC-jx94');
  it.todo('should keep the Tuesday file as the reference when only the CSV was saved on Monday · REQ-DOC-k0b0');
  it.todo('should keep no reference when the user answers that the PDF was not saved · REQ-DOC-k0b0');
});
