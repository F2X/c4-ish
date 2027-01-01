import { describe, it } from 'node:test';

describe('V5 T8 · text too small', () => {
  it.todo('should give, before the file is made, the size in points of the smallest text on A4, say it is small, and give its size on A3, when pic_programmer is opened · REQ-DOC-1bt8');
  it.todo('should advise larger blocks when the smallest text is under 6 points on A3 too · REQ-DOC-1bt8');
  it.todo('should still make the file on A4 when the text is small and the user keeps A4 · REQ-DOC-1bt8');
  it.todo('should give no advice when the smallest text of the board is 6 points or more on the chosen paper · REQ-DOC-1bt8');
  it.todo('should name pic_programmer as the level that holds the smallest text of the whole file, before it is made, when pic_programmer is opened · REQ-DOC-0z87');
  it.todo('should give the size again for A3 when the paper of the whole file goes from A4 to A3 · REQ-DOC-0z87');
});
