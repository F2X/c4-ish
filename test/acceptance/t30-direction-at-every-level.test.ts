import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture, renumber } from '../support/kicad-edit.ts';
import { linkAt } from '../support/placed-links.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';

const U2 = 'U2 · 74HC125';
const J1 = 'J1 · DB9-FEMAL';
const REGULATOR = 'block "U101 · 78L05" proposed';

describe('T30 · see a direction at every level', () => {
  it('should draw the root link of pic_sockets and "Outside sub-sheets" with an arrowhead toward "Outside sub-sheets" when `connector U2 out` is written under U2 · 74HC125, whose pin U2.12 is on that link · REQ-VUE-s01v', async () => {
    const board = await editedBoard('pic_programmer', under(`block "${U2}" proposed`, 'connector U2 out'));

    const link = await linkAt(board, 'pic_programmer', 'pic_sockets', 'Outside sub-sheets');

    assert.deepEqual(link.arrowheads, ['Outside sub-sheets']);
  });

  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with no arrowhead and warn "Directions disagree" when `connector U2 in` and `connector J1 in` are both written · REQ-VUE-egqs', async () => {
    const board = await editedBoard('pic_programmer', (text) => under(`block "${J1}" proposed`, 'connector J1 in')(under(`block "${U2}" proposed`, 'connector U2 in')(text)));

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(link.arrowheads, []);
    assert.deepEqual(board.textWarnings, [`Directions disagree: "${U2}" — "${J1}" (U2 in, J1 in)`]);
  });

  it('should keep the arrowhead leaving J1 · DB9-FEMAL when J1 is renumbered J9 in a copy of pic_programmer whose blocks text says `connector J1 in` · REQ-VUE-wnq4', async () => {
    const folder = await copyFixture('pic_programmer');
    await startProject(folder);
    const blocks = join(folder, 'pic_programmer.blocks');
    await writeFile(blocks, under(`block "${J1}" proposed`, 'connector J1 in')(await readFile(blocks, 'utf8')));
    await startProject(folder);
    await renumber(folder, 'pic_programmer.kicad_sch', { J1: 'J9' });

    const board = await startProject(folder);

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);
    assert.deepEqual(link.arrowheads, [U2]);
    assert.ok(board.textWarnings.some((warning) => warning.startsWith('Renumbered in the schematic: J1 is now J9')), board.textWarnings.join(' | '));
  });

  it('should warn \'Not in the schematic: P999 on "U101 · 78L05"\' when `connector P999 in` is written under U101 · 78L05 in complex_hierarchy · REQ-VUE-wnq4', async () => {
    const board = await editedBoard('complex_hierarchy', under(REGULATOR, 'connector P999 in'));

    assert.deepEqual(board.textWarnings, ['Not in the schematic: P999 on "U101 · 78L05"']);
  });

  it('should ignore `connector P102 in` written under U101 · 78L05, which does not hold P102, with a warning naming both · REQ-VUE-55eb', async () => {
    const board = await editedBoard('complex_hierarchy', under(REGULATOR, 'connector P102 in'));

    assert.deepEqual(board.textWarnings, ['Connector not in its block: P102 on "U101 · 78L05", ignored']);
  });
});
