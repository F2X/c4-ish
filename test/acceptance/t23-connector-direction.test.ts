import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import { linkAt } from '../support/placed-links.ts';

const PIC_PROGRAMMER = join(import.meta.dirname, '..', 'fixtures', 'pic_programmer');
const U2 = 'U2 · 74HC125';
const J1 = 'J1 · DB9-FEMAL';

async function withLine(block: string, line: string): Promise<Board> {
  const draft = draftBlocksText(await openProject(PIC_PROGRAMMER));
  const header = `block "${block}" proposed\n`;
  assert.ok(draft.includes(header), `${block} is not in the draft`);
  return openProject(PIC_PROGRAMMER, undefined, draft.replace(header, `${header}  ${line}\n`));
}

describe('T23 · see which way a connector carries its signals', () => {
  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with an arrowhead leaving J1 when `connector J1 in` is written under J1 · DB9-FEMAL in pic_programmer · REQ-VUE-vfbx', async () => {
    const board = await withLine(J1, 'connector J1 in');

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(link.arrowheads, [U2]);
  });

  it('should draw the root link of pic_sockets and "Outside sub-sheets" with an arrowhead leaving "Outside sub-sheets" when `connector J1 in` is written under J1 · DB9-FEMAL · REQ-VUE-vfbx', async () => {
    const board = await withLine(J1, 'connector J1 in');

    const link = await linkAt(board, 'pic_programmer', 'pic_sockets', 'Outside sub-sheets');

    assert.deepEqual(link.arrowheads, ['pic_sockets']);
  });

  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with an arrowhead toward J1 when `connector J1 out` is written under J1 · DB9-FEMAL · REQ-VUE-vfbx', async () => {
    const board = await withLine(J1, 'connector J1 out');

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(link.arrowheads, [J1]);
  });

  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with no arrowhead when no connector line is written · REQ-VUE-vfbx', async () => {
    const board = await openProject(PIC_PROGRAMMER, undefined, draftBlocksText(await openProject(PIC_PROGRAMMER)));

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(link.arrowheads, []);
  });

  it('should accept `connector U2 out` under U2 · 74HC125, which is not a connector, with no warning and an arrowhead toward U2 · REQ-VUE-w64q', async () => {
    const board = await withLine(U2, 'connector U2 out');

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(board.textWarnings, []);
    assert.deepEqual(link.arrowheads, [U2]);
  });
});
