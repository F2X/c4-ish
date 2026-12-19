import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { boardLevelOf, columnsOf } from '../support/placed-outside.ts';

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  '  outside P102 "Alimentation 12 V"',
  'block "Régulateur 5 V"',
  '  U101 C102',
  'block "Alimentation négative"',
  '  U102 C105 C103',
  'block "Entrée haute tension"',
  '  P101 C101',
  '  supplies HT',
  '  connector P101 in',
  '  outside P101 "Source haute tension"',
  'block "ampli_ht_vertical"',
  '  connector P201 in',
  '  connector P202 out',
  'block "ampli_ht_horizontal"',
  '  connector P301 in',
  '  connector P302 out',
  '',
].join('\n');

const prototype = () => editedBoard('complex_hierarchy', () => TEXT_P);
const sensor = () => editedBoard('complex_hierarchy', () => TEXT_P.replace('  connector P201 in\n', '  connector P201 in\n  outside P201 "Capteur"\n').replace('  connector P301 in\n', '  connector P301 in\n  outside P301 "Capteur"\n'));
const mentions = (row: string | undefined, ...parts: string[]) => assert.ok(row !== undefined && parts.every((part) => row.includes(part)), `${row} lacks ${parts.join(', ')}`);

async function ecc83Inputs() {
  const folder = await copyFixture('ecc83');
  return openProject(folder, 'ecc83-pp', 'block "Ampli"\n  U1 C1 C2 R1\nblock "Entrée"\n  P1 P2\n  connector P1 in\n  connector P2 in\n');
}

describe('read grouped columns', () => {
  it('should put the declared rail +12V under "What comes in", not "What it makes", since "Entrée 12 V" holds P102 written `in`, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-3z5m', async () => {
    const columns = await columnsOf(await prototype());

    mentions(columns['What comes in']!.rows.find((row) => row.startsWith('+12V')), '+12V', 'Entrée 12 V');
    assert.ok(columns['What it makes']!.rows.every((row) => !row.includes('+12V')));
  });

  it('should list HT once in "What comes in", on the row of P101 that carries it, and keep "+12V — Entrée 12 V", when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-3z5m', async () => {
    const columns = await columnsOf(await prototype());

    const rows = columns['What comes in']!.rows;
    assert.deepEqual(rows.filter((row) => /\bHT\b/.test(row)), ['Source haute tension — HT (P101)']);
    assert.ok(rows.includes('+12V — Entrée 12 V'));
  });

  it('should put the declared rail VPP under "What it makes" with `U4 · LT1373` when `supplies VPP` is written under it, a block with no power entry, in pic_programmer · REQ-VUE-3z5m', async () => {
    const columns = await columnsOf(await editedBoard('pic_programmer', under('block "U4 · LT1373" proposed', 'supplies VPP')));

    mentions(columns['What it makes']!.rows.find((row) => row.startsWith('VPP')), 'VPP', 'U4 · LT1373');
    assert.ok(columns['What comes in']!.rows.every((row) => !row.includes('VPP')));
  });

  it('should share one line for connectors carrying the same signals, "PIEZO_IN (P201, P301)" and "PIEZO_OUT (P202, P302)", references in natural order, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-hra2', async () => {
    const columns = await columnsOf(await prototype());

    const piezoIn = columns['What comes in']!.rows.filter((row) => row.includes('PIEZO_IN'));
    const piezoOut = columns['What goes out']!.rows.filter((row) => row.includes('PIEZO_OUT'));
    assert.equal(piezoIn.length, 1);
    mentions(piezoIn[0], 'PIEZO_IN (P201, P301)');
    assert.equal(piezoOut.length, 1);
    mentions(piezoOut[0], 'PIEZO_OUT (P202, P302)');
  });

  it('should share the one line "Capteur — PIEZO_IN (P201, P301)" when `outside P201 "Capteur"` and `outside P301 "Capteur"` are written in complex_hierarchy · REQ-VUE-hra2', async () => {
    const rows = (await columnsOf(await sensor()))['What comes in']!.rows.filter((row) => row.includes('PIEZO_IN'));

    assert.equal(rows.length, 1);
    mentions(rows[0], 'Capteur', 'PIEZO_IN', 'P201, P301');
  });

  it('should give two rows, "P1 · IN — P1.2 – R4.1 – U1.2 (P1)" and one for P2 reading "C2.1 – P2.1 – R3.1", since their unnamed signals are on different nets, when `connector P1 in` and `connector P2 in` are written in ecc83-pp · REQ-VUE-j8zd', async () => {
    const rows = (await columnsOf(await ecc83Inputs()))['What comes in']!.rows;

    assert.equal(rows.length, 2);
    mentions(rows.find((row) => row.includes('(P1)')), 'P1 · IN', 'P1.2 – R4.1 – U1.2');
    mentions(rows.find((row) => row.includes('(P2)')), 'C2.1 – P2.1 – R3.1');
  });

  it('should show "P1.2 – R4.1 – U1.2" on the row of P1 · IN as its link does when `connector P1 in` is written in ecc83-pp · REQ-VUE-0j82', async () => {
    const level = await boardLevelOf(await ecc83Inputs());
    const row = (await columnsOf(await ecc83Inputs()))['What comes in']!.rows.find((candidate) => candidate.includes('(P1)'));

    mentions(row, 'P1 · IN', 'P1.2 – R4.1 – U1.2');
    assert.ok(level.links.some((link) => link.outside === 'P1' && link.text.includes('P1.2 – R4.1 – U1.2')));
  });
});
