import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { type Board, type Level, openBlock } from '../../src/language/board.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import { type Position, type SheetDraft, writeProject } from '../support/kicad-schematic.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

interface ClusterDraft {
  readonly integratedCircuit?: { readonly reference: string; readonly value: string };
  readonly resistors: number;
}

const segments = (points: readonly Position[]) =>
  points.slice(1).map((point, index): [number, number, number, number] => [points[index]![0], points[index]![1], point[0], point[1]]);

function clusterSheet(clusters: readonly ClusterDraft[], firstResistor = 1): SheetDraft {
  let resistor = firstResistor;
  const components: { reference: string; at: Position; symbol?: 'IC'; value?: string }[] = [];
  const wires: [number, number, number, number][] = [];
  const noConnects: Position[] = [];
  clusters.forEach((cluster, index) => {
    const y = 30 * index;
    const references = [
      ...(cluster.integratedCircuit ? [{ ...cluster.integratedCircuit, symbol: 'IC' as const }] : []),
      ...Array.from({ length: cluster.resistors }, () => ({ reference: `R${resistor++}` })),
    ];
    references.forEach((component, position) => {
      components.push({ ...component, at: [10 * position, y + 3.81] });
      if (!('symbol' in component)) noConnects.push([10 * position, y + 7.62]);
    });
    wires.push(...segments(references.map((_, position): Position => [10 * position, y])));
  });
  return { components, wires, noConnects };
}

const fourFunctions = clusterSheet([
  { integratedCircuit: { reference: 'U1', value: 'ATmega328P' }, resistors: 7 },
  { integratedCircuit: { reference: 'U2', value: 'LM358' }, resistors: 7 },
  { integratedCircuit: { reference: 'U3', value: 'NE555' }, resistors: 6 },
  { integratedCircuit: { reference: 'U4', value: '74HC00' }, resistors: 6 },
]);

function groundedSheet(): SheetDraft {
  const components: { reference: string; at: Position; symbol?: 'Q'; value?: string }[] = [];
  const wires: [number, number, number, number][] = [];
  const noConnects: Position[] = [];
  const powers: { name: string; at: Position }[] = [];
  const chain = (name: string | undefined, points: readonly Position[]) => {
    wires.push(...segments(points));
    if (name) powers.push({ name, at: points[0]! });
  };
  const columns = Array.from({ length: 8 }, (_, position) => 10 * position);
  for (const cluster of [0, 1, 2]) {
    const y = 40 * cluster;
    columns.forEach((x, position) => components.push({ reference: `Q${8 * cluster + position + 1}`, symbol: 'Q', value: 'BC547', at: [x, y + 3.81] }));
    chain(undefined, columns.map((x): Position => [x, y]));
    chain('GND', columns.map((x): Position => [x, y + 7.62]));
    if (cluster < 2) chain('3V3', columns.map((x): Position => [x + 5.08, y + 3.81]));
    else noConnects.push(...columns.map((x): Position => [x + 5.08, y + 3.81]));
  }
  const powerOnly = columns.slice(0, 6);
  powerOnly.forEach((x, position) => components.push({ reference: `R${position + 1}`, at: [x, 153.81] }));
  chain('3V3', powerOnly.map((x): Position => [x, 150]));
  chain('GND', powerOnly.map((x): Position => [x, 157.62]));
  return { components, wires, noConnects, powers };
}

const referencesOf = (level: Level, name: string) =>
  level.blocks.find((block) => block.name === name)?.components.map((component) => component.reference) ?? [];

const ungroupedLines = async (board: Board) =>
  (await viewOf(board)).levels.flatMap((level) => level.blocks).find((block) => block.name === 'Ungrouped')?.lines.map((line) => line.text) ?? [];

describe('receive a proposed grouping', () => {
  it("should show blocks, one per function of the board when a single-sheet board of 300 components with no group is opened · REQ-VUE-dhm0", async () => {
    const functions = Array.from({ length: 5 }, (_, index) => ({ integratedCircuit: { reference: `U${index + 1}`, value: 'MCU' }, resistors: 59 }));

    const board = await openProject(await writeProject('board', clusterSheet(functions)));

    assert.deepEqual(board.root.blocks.map((block) => block.components.length), [60, 60, 60, 60, 60]);
    assert.deepEqual(board.root.blocks.map((block) => referencesOf(board.root, block.name).filter((reference) => reference.startsWith('U'))), [['U1'], ['U2'], ['U3'], ['U4'], ['U5']]);
  });
  it("should give the serial connector J1 · DB9-FEMAL its own block, linked to U2 · 74HC125 by PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT and VPP_ON, on the root level of pic_programmer, which has no blocks text · REQ-VUE-dhm0", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const link = board.root.links.find((candidate) => candidate.blocks.includes('J1 · DB9-FEMAL'));

    assert.ok(referencesOf(board.root, 'J1 · DB9-FEMAL').includes('J1'));
    assert.ok(!referencesOf(board.root, 'U2 · 74HC125').includes('J1'));
    assert.deepEqual([...(link?.blocks ?? [])].sort(), ['J1 · DB9-FEMAL', 'U2 · 74HC125']);
    assert.deepEqual([...(link?.signals ?? [])].sort(), ['PC-CLOCK-OUT', 'PC-DATA-IN', 'PC-DATA-OUT', 'VPP_ON']);
  });
  it("should draft blocks from the connections, for the user to correct in the blocks text when a single-sheet board of 300 components with no group is opened · REQ-VUE-saz9", async () => {
    const functions = Array.from({ length: 5 }, (_, index) => ({ integratedCircuit: { reference: `U${index + 1}`, value: 'MCU' }, resistors: 59 }));
    const folder = await writeProject('board', clusterSheet(functions));
    const board = await openProject(folder);

    const text = draftBlocksText(board);
    const reopened = await openProject(folder, undefined, text);

    assert.ok(board.root.blocks.every((block) => block.isProposed));
    assert.deepEqual(text.split('\n').filter((line) => line.startsWith('block ')), ['block "U1 · MCU" proposed', 'block "U2 · MCU" proposed', 'block "U3 · MCU" proposed', 'block "U4 · MCU" proposed', 'block "U5 · MCU" proposed']);
    assert.deepEqual(reopened.root.blocks.map((block) => [block.name, block.components.length]), board.root.blocks.map((block) => [block.name, block.components.length]));
  });
  it("should name each block after the reference and value of its component with the most pins when the tool proposes 4 blocks on a single-sheet board of 30 components with no group · REQ-VUE-x8qv", async () => {
    const board = await openProject(await writeProject('board', fourFunctions));

    const names = board.root.blocks.map((block) => block.name);

    assert.equal(board.root.blocks.flatMap((block) => block.components).length, 30);
    assert.deepEqual(names, ['U1 · ATmega328P', 'U2 · LM358', 'U3 · NE555', 'U4 · 74HC00']);
  });
  it("should take neither power nets nor ground into account when the tool proposes a grouping on a sheet of 30 components that all touch ground and mostly 3.3 V · REQ-VUE-vzy6", async () => {
    const board = await openProject(await writeProject('board', groundedSheet()));

    const proposed = board.root.blocks.filter((block) => block.name !== 'Ungrouped');

    assert.equal(board.root.blocks.flatMap((block) => block.components).length, 30);
    assert.deepEqual(proposed.map((block) => [block.name, block.components.length]), [['Q1 · BC547', 8], ['Q9 · BC547', 8], ['Q17 · BC547', 8]]);
  });
  it("should place each component connected only to power nets or ground in \"Ungrouped\" when the tool proposes a grouping on a sheet of 30 components that all touch ground · REQ-VUE-296b", async () => {
    const board = await openProject(await writeProject('board', groundedSheet()));

    const ungrouped = referencesOf(board.root, 'Ungrouped');

    assert.deepEqual(ungrouped, ['R1', 'R2', 'R3', 'R4', 'R5', 'R6']);
  });
  it("should gather those components under \"Power only (n)\" in \"Ungrouped\" and let the user move them when the proposal of a sheet of 30 components that all touch ground is shown · REQ-VUE-ysd7", async () => {
    const folder = await writeProject('board', groundedSheet());
    const first = await openProject(folder);
    const lines = draftBlocksText(first).split('\n');
    lines.splice(lines.indexOf('block "Q1 · BC547" proposed') + 1, 0, '  R1');
    const moved = lines.map((line) => (line.trim().startsWith('R1 ') ? line.replace('R1 ', '') : line)).join('\n');

    const reopened = await openProject(folder, undefined, moved);

    assert.ok((await ungroupedLines(first)).includes('Power only (6)'));
    assert.ok(referencesOf(reopened.root, 'Q1 · BC547').includes('R1'));
    assert.ok((await ungroupedLines(reopened)).includes('Power only (5)'));
  });
  it("should draw \"Power only (3)\" on the \"Ungrouped\" block on the root level of pic_programmer, where C1, C3 and JP1 touch only power nets or ground · REQ-VUE-ysd7", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const lines = await ungroupedLines(board);

    assert.deepEqual(referencesOf(board.proposal!, 'Ungrouped'), ['C1', 'C3', 'JP1']);
    assert.ok(lines.includes('Power only (3)'));
    assert.ok(lines.includes('Proposed'));
    assert.equal(lines.some((line) => /^\d+ components?$/.test(line)), false);
  });
  it("should draw no \"Power only\" line when the \"Ungrouped\" block of pic_programmer holds only R14, which is on a signal · REQ-VUE-ysd7", async () => {
    const others = (await openProject(fixture('pic_programmer'))).proposal!.blocks.flatMap((block) => block.components).map((component) => component.reference).filter((reference) => reference !== 'R14');
    const board = await openProject(fixture('pic_programmer'), undefined, `block "Rest"\n  ${others.join(' ')}\n`);

    const lines = await ungroupedLines(board);

    assert.deepEqual(referencesOf(board.proposal!, 'Ungrouped'), ['R14']);
    assert.deepEqual(lines.filter((line) => line.startsWith('Power only')), []);
  });
  it("should keep the three units of U1 in the same block when the tool proposes a grouping by connections for ecc83, whose U1 has three units on the single sheet · REQ-VUE-296e", async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    const holders = board.root.blocks.filter((block) => block.components.some((component) => component.reference === 'U1'));

    assert.deepEqual(holders.map((block) => [block.name, block.isProposed]), [['U1 · ECC83', true]]);
  });
  it("should make VCC and GND enter the block when a proposed block of pic_programmer holds D9 and R14, with pins on VCC and GND and the power symbols drawn elsewhere · REQ-VUE-wcq0", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const block = board.root.blocks.find((candidate) => ['D9', 'R14'].every((reference) => candidate.components.some((component) => component.reference === reference)));

    assert.equal(block?.isProposed, true);
    assert.ok(block.powerNets.includes('VCC'));
    assert.ok(block.powerNets.includes('GND'));
  });
  it("should propose no grouping and show the component list when the user opens pic_sockets of pic_programmer, a sheet block with neither sub-sheet nor group · REQ-VUE-43pv", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const sockets = openBlock(board.root, 'pic_sockets');

    assert.deepEqual(sockets.blocks, []);
    assert.equal(board.root.blocks.find((block) => block.name === 'pic_sockets')?.components.length, 7);
  });
  it("should show on the root level, next to its 3 sub-sheet blocks, the proposed blocks of the 40 components placed on a root sheet, marked \"Proposed\" · REQ-VUE-ke63", async () => {
    const placed = clusterSheet([
      { integratedCircuit: { reference: 'U1', value: 'MCU' }, resistors: 19 },
      { integratedCircuit: { reference: 'U2', value: 'LDO' }, resistors: 19 },
    ], 100);
    const sheet = (name: string, reference: string) => ({ name, content: { components: [{ reference, at: [0, 3.81] as Position }], noConnects: [[0, 0], [0, 7.62]] as Position[] } });
    const board = await openProject(await writeProject('board', { ...placed, sheets: [sheet('Power', 'R1'), sheet('Radio', 'R2'), sheet('Sensor', 'R3')] }));

    const proposed = board.root.blocks.filter((block) => block.isProposed);

    assert.deepEqual(board.root.blocks.filter((block) => !block.isProposed).map((block) => block.name), ['Power', 'Radio', 'Sensor']);
    assert.deepEqual(proposed.map((block) => block.name), ['U1 · MCU', 'U2 · LDO']);
    assert.equal(proposed.reduce((total, block) => total + block.components.length, 0), 40);
  });
  it("should show U1 · ECC83 marked \"Proposed\" and drop the mark once the user removes it from the text when ecc83-pp is opened for the first time · REQ-VUE-j9t0", async () => {
    const folder = fixture('ecc83');
    const first = await openProject(folder, 'ecc83-pp');
    const text = draftBlocksText(first);

    const reopened = await openProject(folder, 'ecc83-pp', text.replace('block "U1 · ECC83" proposed', 'block "U1 · ECC83"'));

    assert.deepEqual(first.root.blocks.map((block) => [block.name, block.isProposed]), [['U1 · ECC83', true]]);
    assert.ok(text.split('\n').includes('block "U1 · ECC83" proposed'));
    assert.deepEqual(reopened.root.blocks.map((block) => [block.name, block.isProposed]), [['U1 · ECC83', false]]);
  });
  it("should invent no signal name when the tool proposes 4 blocks on a single-sheet board of 30 components with no group · REQ-VUE-180t", async () => {
    const board = await openProject(await writeProject('board', { ...fourFunctions, labels: [{ name: 'CLK', at: [0, 0] }] }));

    const shownNames = board.root.links.flatMap((link) => [...link.signals, ...link.selection.flatMap((signal) => [...(signal.name ? [signal.name] : []), ...signal.otherNames])]);

    assert.equal(board.root.blocks.length, 4);
    assert.deepEqual(shownNames.filter((name) => name !== 'CLK'), []);
    assert.ok(board.root.blocks.every((block) => !block.name.includes('CLK')));
  });
  it('should put U101 alone in the proposed block "U101 · 78L05", out of "Ungrouped", on the root level of complex_hierarchy, where U101 has a pin marked as a power output · REQ-VUE-296b', async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const shown = (await viewOf(board)).levels.find((level) => level.path.at(-1) === 'complex_hierarchy')?.blocks.map((block) => block.name) ?? [];

    assert.ok(shown.includes('U101 · 78L05'));
    assert.deepEqual(referencesOf(board.proposal!, 'U101 · 78L05'), ['U101']);
    assert.ok(!referencesOf(board.proposal!, 'Ungrouped').includes('U101'));
  });
  it('should draw "Power only (5)" on "Ungrouped", which holds C101, C102, C103, C104 and P101, on the root level of complex_hierarchy, whose regulator U101 has its own block · REQ-VUE-ysd7', async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const lines = await ungroupedLines(board);

    assert.deepEqual([...referencesOf(board.proposal!, 'Ungrouped')].sort(), ['C101', 'C102', 'C103', 'C104', 'P101']);
    assert.ok(lines.includes('Power only (5)'));
  });

  it('should show the proposed blocks D101 · 1N4007, U101 · 78L05, U102 · ICL7660 and "Ungrouped" next to ampli_ht_vertical and ampli_ht_horizontal on the root level when complex_hierarchy is opened with no blocks text · REQ-VUE-ke63', async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const shown = (await viewOf(board)).levels.find((level) => level.path.length === 1)?.blocks.map((block) => block.name);

    assert.deepEqual(shown, ['ampli_ht_vertical', 'ampli_ht_horizontal', 'D101 · 1N4007', 'U102 · ICL7660', 'U101 · 78L05', 'Ungrouped']);
    assert.deepEqual(board.root.blocks.filter((block) => block.isProposed).map((block) => block.name), ['D101 · 1N4007', 'U102 · ICL7660', 'U101 · 78L05', 'Ungrouped']);
  });
});
