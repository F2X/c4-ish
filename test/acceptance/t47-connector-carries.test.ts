import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { placedBlockOf, placedLevels } from '../support/placed-boxes.ts';
import { boardLevelOf } from '../support/placed-outside.ts';

const boardOf = async (fixture: string, name: string, text: string) => openProject(await copyFixture(fixture), name, text);

const PIC_PROGRAMMER_J1 = 'block "J1 · DB9-FEMAL"\n  J1 R2 R4 R6\n  connector J1 both\n';
const PIC_PROGRAMMER_P2 = 'block "pic_sockets"\n  connector P2 out\n';
const FOUR_CONNECTORS = 'block "Ampli"\n  U1 C1 C2 R1\nblock "Entrée"\n  P1 P2 P3 P4\n  connector P1 in\n  connector P2 in\n  connector P3 in\n  connector P4 in\n';

describe('read what each connector carries', () => {
  it('should show the category `interface`, origin written, on the block "Connecteurs" holding only P201 and P202, when `connector P201 in` and `connector P202 out` are written in complex_hierarchy · REQ-VUE-t5pn', async () => {
    const board = await boardOf('complex_hierarchy', 'complex_hierarchy', 'block "Connecteurs"\n  P201 P202\n  connector P201 in\n  connector P202 out\n');

    const levels = await placedLevels(board);
    const box = placedBlockOf(levels, 'Connecteurs');

    assert.deepEqual(box.category, { name: 'interface', origin: 'written' });
    assert.deepEqual(box.lines.find((line) => line.kind === 'category'), { text: 'Interface', kind: 'category', pictogram: 'plug' });
    assert.equal(box.shape.corners, 'rounded');
    assert.equal(levels.flatMap((level) => level.blocks).find((block) => block.name === 'Ungrouped' && block.category?.name === 'interface'), undefined);
  });

  it('should draw four outside boxes, P1 reading "P1.2 – R4.1 – U1.2", P2 "C2.1 – P2.1 – R3.1", P3 "C1.1 – P3.1 – U1.6" and P4 "P4.1 – U1.9, P4.2 – U1.4 – U1.5", with no limit on their number, when `connector P1 in` to `connector P4 in` are written in ecc83-pp · REQ-VUE-ebeg', async () => {
    const level = await boardLevelOf(await boardOf('ecc83', 'ecc83-pp', FOUR_CONNECTORS));

    const textOf = (reference: string) => level.links.find((link) => link.outside === reference)?.text;

    assert.deepEqual(level.outside.map((box) => box.reference), ['P1', 'P2', 'P3', 'P4']);
    assert.deepEqual(['P1', 'P2', 'P3', 'P4'].map(textOf), ['P1.2 – R4.1 – U1.2 · signal · in', 'C2.1 – P2.1 – R3.1 · signal · in', 'C1.1 – P3.1 – U1.6 · signal · in', 'P4.1 – U1.9, P4.2 – U1.4 – U1.5 · signal · in']);
    assert.equal(new Set(level.outside.map((box) => `${box.x},${box.y}`)).size, 4);
  });

  it('should read "PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT +1" on the link of J1 · DB9-FEMAL, with no unnamed signal and the whole list in the details of the link, when `connector J1 both` is written in pic_programmer · REQ-VUE-69wm', async () => {
    const board = await boardOf('pic_programmer', 'pic_programmer', PIC_PROGRAMMER_J1);

    const level = await boardLevelOf(board);
    const link = level.links.find((candidate) => candidate.outside === 'J1');
    const box = board.outsideBoxes.find((candidate) => candidate.reference === 'J1');

    assert.equal(link?.text, 'PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT +1 · signal · both');
    assert.doesNotMatch(link?.text ?? '', /unnamed/);
    assert.equal(box?.unnamedSignals, 0);
    assert.deepEqual(box?.selection.map((signal) => signal.name).sort(), ['PC-CLOCK-OUT', 'PC-DATA-IN', 'PC-DATA-OUT', 'VPP_ON']);
  });

  it('should draw the box of P2 below the board frame with a thin link reading "signal" and naming CLOCK-RB6, DATA-RB7, VCC_PIC and +1 when `connector P2 out` is written under pic_sockets in pic_programmer · REQ-VUE-dpm0', async () => {
    const board = await boardOf('pic_programmer', 'pic_programmer', PIC_PROGRAMMER_P2);

    const level = (await viewOf(board)).levels.find((candidate) => candidate.path.join() === 'pic_programmer')!;
    const box = level.outside.find((candidate) => candidate.reference === 'P2')!;
    const link = level.links.find((candidate) => candidate.outside === 'P2')!;
    const frame = level.frame!;

    assert.ok(box.y - box.height / 2 > frame.y + frame.height / 2);
    assert.deepEqual([link.kind, link.stroke], ['signal', 'thin']);
    assert.equal(link.text, 'CLOCK-RB6, DATA-RB7, VCC_PIC +1 · signal · out');
    assert.ok(board.outsideBoxes.find((candidate) => candidate.reference === 'P2')!.signals.includes('VCC_PIC'));
  });
});
