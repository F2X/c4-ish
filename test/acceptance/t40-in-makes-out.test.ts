import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { columnsOf } from '../support/placed-outside.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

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

const J1_BLOCK = 'block "J1 · DB9-FEMAL" proposed';
const withJ1Both = () => editedBoard('pic_programmer', under(J1_BLOCK, 'connector J1 both'));
const rowOf = (rows: readonly string[], reference: string) => rows.find((row) => row.includes(`(${reference}`));
const mentions = (row: string | undefined, ...parts: string[]) => assert.ok(row !== undefined && parts.every((part) => row.includes(part)), `${row} lacks ${parts.join(', ')}`);

describe('read what comes in, what the board makes, what goes out', () => {
  it('should list in "What comes in" each connector written `in` or `both` with the name of its outside box, its signals and its reference, 12Vext (P102), HT (P101) and PIEZO_IN (P201, P301), when `outside P102 "Alimentation 12 V"` and `outside P101 "Source haute tension"` are written with the blocks text of the prototype in complex_hierarchy · REQ-VUE-8txh', async () => {
    const { 'What comes in': comesIn } = await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P));

    mentions(rowOf(comesIn!.rows, 'P102'), 'Alimentation 12 V', '12Vext');
    mentions(rowOf(comesIn!.rows, 'P101'), 'Source haute tension', 'HT');
    const rest = comesIn!.rows.filter((row) => !row.includes('(P102') && !row.includes('(P101')).join('\n');
    mentions(rest, 'PIEZO_IN', 'P201', 'P301');
    assert.ok(!rest.includes('PIEZO_OUT'));
  });

  it('should say in each empty column which line to write, "What comes in" and "What goes out" naming `connector <reference> in`, `out` or `both`, and guess nothing, "What it makes" still listing VCC, when pic_programmer is opened with no blocks text · REQ-VUE-mcs4', async () => {
    const columns = await columnsOf(await openProject(fixture('pic_programmer')));

    for (const title of ['What comes in', 'What goes out']) {
      assert.deepEqual(columns[title]!.rows, []);
      mentions(columns[title]!.emptyNotice, '`connector <reference> in`', '`connector <reference> out`', '`connector <reference> both`');
    }
    mentions(columns['What it makes']!.rows.join('\n'), 'VCC');
  });

  it('should list in "What it makes" VCC with `U101 · 78L05` and -VAA with `U102 · ICL7660` on complex_hierarchy and VCC with `U3 · 7805` on pic_programmer, no declared rail among them, when no blocks text is written · REQ-VUE-gndm', async () => {
    const complex = (await columnsOf(await openProject(fixture('complex_hierarchy'))))['What it makes']!.rows;
    const pic = (await columnsOf(await openProject(fixture('pic_programmer'))))['What it makes']!.rows;
    const declared = (await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P)))['What it makes']!.rows;

    assert.equal(complex.length, 2);
    mentions(complex.find((row) => row.includes('VCC')), 'U101 · 78L05');
    mentions(complex.find((row) => row.includes('-VAA')), 'U102 · ICL7660');
    assert.equal(pic.length, 1);
    mentions(pic[0], 'VCC', 'U3 · 7805');
    assert.equal(declared.length, 2);
    assert.ok(declared.every((row) => !row.includes('+12V') && !row.includes('HT')));
  });

  it('should list nothing in "What it makes" when ecc83-pp is opened, whose only power output is a PWR_FLAG · REQ-VUE-gndm', async () => {
    const columns = await columnsOf(await openProject(fixture('ecc83'), 'ecc83-pp'));

    assert.deepEqual(columns['What it makes']!.rows, []);
  });

  it('should list in "What goes out" PIEZO_OUT (P202, P302) when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-mcgv', async () => {
    const goesOut = (await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P)))['What goes out']!.rows.join('\n');

    mentions(goesOut, 'PIEZO_OUT', 'P202', 'P302');
    assert.ok(!goesOut.includes('PIEZO_IN') && !goesOut.includes('P102'));
  });

  it('should list J1 · DB9-FEMAL in "What comes in" with PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT and +1, and no unnamed signal, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-8txh', async () => {
    const comesIn = (await columnsOf(await withJ1Both()))['What comes in']!.rows;

    mentions(rowOf(comesIn, 'J1'), 'J1 · DB9-FEMAL', 'PC-CLOCK-OUT', 'PC-DATA-IN', 'PC-DATA-OUT', '+1');
    assert.ok(!comesIn.join('\n').includes('unnamed'));
  });

  it('should list J1 · DB9-FEMAL in "What goes out" with PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT and +1, and no unnamed signal, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-mcgv', async () => {
    const goesOut = (await columnsOf(await withJ1Both()))['What goes out']!.rows;

    mentions(rowOf(goesOut, 'J1'), 'J1 · DB9-FEMAL', 'PC-CLOCK-OUT', 'PC-DATA-IN', 'PC-DATA-OUT', '+1');
    assert.ok(!goesOut.join('\n').includes('unnamed'));
  });
});
