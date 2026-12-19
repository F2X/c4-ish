import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PlacedLevel } from '../../src/command/layout.ts';
import { openProject } from '../../src/command/project-folder.ts';
import { pageScript, viewOf } from '../../src/command/static-page.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { boardLevelOf, outsideOf } from '../support/placed-outside.ts';

const COMPLEX_HIERARCHY = join(import.meta.dirname, '..', 'fixtures', 'complex_hierarchy');

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  'block "Régulateur 5 V"',
  '  role Abaisse le +12V en 5 V stable (VCC).',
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

const NAMED_OUTSIDE = TEXT_P.replace('  connector P102 in\n', '  connector P102 in\n  outside P102 "Alimentation 12 V"\n');

const prototype = (text = TEXT_P) => editedBoard('complex_hierarchy', () => text);
const blocksLevelOf = (levels: readonly PlacedLevel[]) => levels.find((candidate) => candidate.path.length === 1)!;

describe('see where each part of a box comes from', () => {
  it('should give each box the last line of origins `Name: ▲ written · Role: ▲ written · Category: ■ read · Components: ■ read · Supply: ■ read` for "Régulateur 5 V" with a written role, when "Show origin" is on in complex_hierarchy · REQ-VUE-6sbq', async () => {
    const level = blocksLevelOf((await viewOf(await prototype())).levels);

    const box = level.blocks.find((candidate) => candidate.name === 'Régulateur 5 V')!;
    const drawn = level.withOrigin!.blocks.find((candidate) => candidate.name === 'Régulateur 5 V')!;

    assert.equal(box.originLine, 'Name: ▲ written · Role: ▲ written · Category: ■ read · Components: ■ read · Supply: ■ read');
    assert.equal(drawn.lines.filter((line) => line.kind === 'origin').map((line) => line.text).join(' · '), box.originLine);
    assert.equal(drawn.lines.at(-1)!.kind, 'origin');
    assert.equal(box.lines.some((line) => line.kind === 'origin'), false);
    assert.ok(drawn.height > box.height);
    for (const other of level.blocks) assert.ok(other.originLine !== undefined && other.originLine.startsWith('Name: '), other.name);
    assert.match(await pageScript(), /showsOrigin && placed\.withOrigin/);
  });

  it('should add to the exchanges table a column "Origin" reading "Source: ■ read (power output pin of U101)" on the row of VCC and "Source: ▲ written" on the row of the declared +12V, when "Show origin" is on in complex_hierarchy · REQ-VUE-71q4', async () => {
    const level = blocksLevelOf((await viewOf(await prototype())).levels);

    const rowOf = (exchanged: string) => level.exchanges.find((row) => row.exchanged.startsWith(exchanged))!;

    assert.ok(rowOf('VCC').origin.startsWith('Source: ■ read (power output pin of U101)'), rowOf('VCC').origin);
    assert.ok(rowOf('+12V').origin.startsWith('Source: ▲ written'), rowOf('+12V').origin);
    assert.match(rowOf('+12V').origin, /Receivers: ■ read/);
    const script = await pageScript();
    assert.match(script, /showsOrigin\) head\.append\(element\('th', 'Origin'\)\)/);
    assert.match(script, /row\.origin/);
  });

  it('should show a switch "Show origin" on each level, off when the page opens, in complex_hierarchy · REQ-VUE-tct1', async () => {
    const levels = (await viewOf(await prototype(NAMED_OUTSIDE))).levels;

    const script = await pageScript();

    assert.match(script, /let showsOrigin = false/);
    assert.match(script, /'Show origin'/);
    assert.equal(script.match(/originSwitch\(\)/g)?.length, 3);
    assert.ok(levels.length >= 2);
    for (const level of levels) assert.ok(level.withOrigin !== undefined, level.path.join('/'));
  });

  it('should give the outside box "Alimentation 12 V" the origins `Name: ▲ written · Connector: ■ read` when `outside P102 "Alimentation 12 V"` is written and "Show origin" is on in complex_hierarchy · REQ-VUE-62db', async () => {
    const board = await prototype(NAMED_OUTSIDE);
    const view = await viewOf(board);

    const onBoard = outsideOf(await boardLevelOf(board), 'P102');
    const onBlocks = outsideOf(blocksLevelOf(view.levels), 'P102');
    const unnamed = outsideOf(blocksLevelOf((await viewOf(await prototype())).levels), 'P102');
    const drawn = outsideOf(view.levels.find((candidate) => candidate.path.length === 0)!.withOrigin!, 'P102');

    assert.equal(onBoard.name, 'Alimentation 12 V');
    assert.equal(onBoard.originLine, 'Name: ▲ written · Connector: ■ read');
    assert.equal(onBlocks.originLine, 'Name: ▲ written · Connector: ■ read');
    assert.equal(unnamed.originLine, 'Name: ■ read · Connector: ■ read');
    assert.equal(drawn.lines.filter((line) => line.kind === 'origin').map((line) => line.text).join(' · '), onBoard.originLine);
  });

  it('should show origins as words with pictograms, "■ read", "▲ written" and "◇ drafted", the proposed block D101 · 1N4007 showing "◇ drafted" for what the tool wrote, when "Show origin" is on in complex_hierarchy · REQ-VUE-ydww', async () => {
    const level = blocksLevelOf((await viewOf(await openProject(COMPLEX_HIERARCHY))).levels);

    const proposed = level.blocks.find((candidate) => candidate.name === 'D101 · 1N4007')!;
    const sheet = level.blocks.find((candidate) => candidate.name === 'ampli_ht_vertical')!;
    const written = blocksLevelOf((await viewOf(await prototype())).levels).blocks.find((candidate) => candidate.name === 'Entrée 12 V')!;

    assert.match(proposed.originLine!, /^Name: ◇ drafted · .*Components: ◇ drafted/);
    assert.match(sheet.originLine!, /^Name: ■ read · Components: ■ read/);
    assert.match(written.originLine!, /^Name: ▲ written · Components: ■ read · Supply: ▲ written$/);
  });
});
