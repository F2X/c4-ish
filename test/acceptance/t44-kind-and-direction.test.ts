import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { pageScript, staticPage, viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { linkAt } from '../support/placed-links.ts';
import { boardLevelOf } from '../support/placed-outside.ts';

const PIC_PROGRAMMER = join(import.meta.dirname, '..', 'fixtures', 'pic_programmer');
const U2 = 'U2 · 74HC125';
const J1 = 'J1 · DB9-FEMAL';

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  'block "Régulateur 5 V"',
  '  U101 C102',
  'block "Alimentation négative"',
  '  U102 C105 C103',
  'block "Entrée haute tension"',
  '  P101 C101',
  '  supplies HT',
  '  connector P101 in',
  'block "ampli_ht_vertical"',
  '  connector P201 in',
  '  connector P202 out',
  'block "ampli_ht_horizontal"',
  '  connector P301 in',
  '  connector P302 out',
  '',
].join('\n');

const prototype = () => editedBoard('complex_hierarchy', () => TEXT_P);

describe('read the kind and the direction everywhere', () => {
  it('should give the exchanges table a column "Kind" reading "power" on the row of VCC and "signal" on the rows pic_sockets — U2 · 74HC125 and U2 · 74HC125 — J1 · DB9-FEMAL, when pic_programmer is opened · REQ-VUE-gxx9', async () => {
    const view = await viewOf(await openProject(PIC_PROGRAMMER));

    const level = view.levels.find((candidate) => candidate.path.at(-1) === 'pic_programmer')!;
    const kindOf = (between: string) => level.exchanges.find((row) => row.between === between)?.kind;

    assert.equal(level.exchanges.find((row) => row.exchanged === 'VCC · power')?.kind, 'power');
    assert.equal(kindOf(`pic_sockets — ${U2}`), 'signal');
    assert.equal(kindOf(`${U2} — ${J1}`), 'signal');
    assert.match(await pageScript(), /element\('th', 'Kind'\)/);
  });

  it('should give the first-level table one row per outside box with from, to, signal and direction, 12Vext and `in` for P102, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-nr5f', async () => {
    const level = await boardLevelOf(await prototype());

    const rows = level.outsideExchanges;
    const row = rows.find((candidate) => candidate.reference === 'P102')!;

    assert.equal(rows.length, level.outside.length);
    assert.deepEqual([row.from, row.to, row.signal, row.direction, row.kind], [level.outside.find((box) => box.reference === 'P102')!.name, level.blocks[0]!.name, '12Vext', 'in', 'power']);
    assert.match(await pageScript(), /element\('th', 'Direction'\)/);
  });

  it('should read the direction word after the kind, "PIEZO_IN · signal · in" for P201, and no direction word for the link of J1 · DB9-FEMAL with no `connector` line, when complex_hierarchy and pic_programmer are opened · REQ-VUE-4j1x', async () => {
    const level = await boardLevelOf(await prototype());
    const blocksLevel = (await viewOf(await prototype())).levels.find((candidate) => candidate.path.length === 1)!;
    const link = await linkAt(await openProject(PIC_PROGRAMMER), 'pic_programmer', U2, J1);

    assert.equal(level.links.find((candidate) => candidate.outside === 'P201')?.text, 'PIEZO_IN · signal · in');
    assert.equal(blocksLevel.links.find((candidate) => candidate.outside === 'P201')?.text, 'PIEZO_IN · signal · in');
    assert.equal(blocksLevel.links.find((candidate) => candidate.outside === 'P102')?.text, '12Vext · power · in');
    assert.ok(link.text.endsWith(' · signal'), link.text);
  });

  it('should draw an arrowhead toward each of ampli_ht_vertical, ampli_ht_horizontal and Régulateur 5 V on the declared rail +12V when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-w85g', async () => {
    const level = (await viewOf(await prototype())).levels.find((candidate) => candidate.path.length === 1)!;

    const rail = level.supplies.find((candidate) => candidate.net === '+12V')!;

    assert.deepEqual([...rail.arrowheads].sort(), ['Régulateur 5 V', 'ampli_ht_horizontal', 'ampli_ht_vertical']);
    assert.match(await pageScript(), /rail\.arrowheads\.includes\(line\.block\)/);
  });

  it('should draw dotted the link of P1 · IN, reading "P1.2 – R4.1 – U1.2", when `connector P1 in` is written in ecc83-pp · REQ-VUE-rmez', async () => {
    const board = await openProject(await copyFixture('ecc83'), 'ecc83-pp', 'block "Ampli"\n  U1 C1 C2 R1\nblock "Entrée"\n  P1\n  connector P1 in\n');
    const view = await viewOf(board);

    const link = view.levels.find((candidate) => candidate.path.length === 1)!.links.find((candidate) => candidate.outside === 'P1')!;
    const named = await linkAt(await openProject(PIC_PROGRAMMER), 'pic_programmer', U2, J1);

    assert.equal(link.text, 'P1.2 – R4.1 – U1.2 · signal · in');
    assert.equal(link.isDotted, true);
    assert.equal(named.isDotted, false);
    assert.match(await staticPage({ 'ecc83-pp': view }), /\.link-line\.is-dotted\s*\{[^}]*stroke-dasharray/);
  });
});
