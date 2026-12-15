import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { addCopyOf, copyFixture, renumber } from '../support/kicad-edit.ts';

const SHEET = 'pic_programmer.kicad_sch';
const blocksFile = (folder: string) => join(folder, 'pic_programmer.blocks');

function withoutReference(text: string, reference: string): string {
  return text
    .split('\n')
    .map((line) => (line.startsWith('  ') ? `  ${line.trim().split(/\s+/).filter((token) => token !== reference).join(' ')}` : line))
    .join('\n');
}

function moveInText(text: string, reference: string, blockLine: string): string {
  const lines = withoutReference(text, reference).split('\n');
  lines.splice(lines.indexOf(blockLine) + 1, 0, `  ${reference}`);
  return lines.join('\n');
}

async function correctedPicProgrammer(edit: (text: string) => string): Promise<{ folder: string; text: string }> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const text = edit(await readFile(blocksFile(folder), 'utf8'));
  await writeFile(blocksFile(folder), text);
  return { folder, text };
}

const referencesIn = (blocks: readonly { name: string; components: readonly { reference: string }[] }[] | undefined, name: string) =>
  blocks?.find((block) => block.name === name)?.components.map((component) => component.reference) ?? [];

describe('correct the blocks in the text', () => {
  it("should write the drafted blocks as text in the project folder, each marked \"Proposed\" when ecc83-pp is opened for the first time with no blocks text · REQ-VUE-rr3p", async () => {
    const folder = await copyFixture('ecc83');

    await startProject(folder, 'ecc83-pp');

    const text = await readFile(join(folder, 'ecc83-pp.blocks'), 'utf8');
    assert.deepEqual(text.split('\n').filter((line) => line.startsWith('block ')), ['block "U1 · ECC83" proposed']);
  });
  it("should leave the blocks text unchanged when the author adds R22 to pic_programmer and the project is reopened · REQ-VUE-rr3p", async () => {
    const { folder, text } = await correctedPicProgrammer((draft) => draft);
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    await startProject(folder);

    assert.equal(await readFile(blocksFile(folder), 'utf8'), text);
  });
  it("should leave R14 in the blocks text when the author renumbers R14 to R23 in pic_programmer and the project is reopened · REQ-VUE-rr3p", async () => {
    const { folder, text } = await correctedPicProgrammer((draft) => draft);
    await renumber(folder, SHEET, { R14: 'R23' });

    await startProject(folder);

    const reread = await readFile(blocksFile(folder), 'utf8');
    assert.equal(reread, text);
    assert.match(reread, /\bR14\b/);
  });
  it("should leave the blocks text unchanged when the author swaps the numbers of R14 (in Power) and R20 (in Sensor) and the project is reopened · REQ-VUE-rr3p", async () => {
    const { folder, text } = await correctedPicProgrammer((draft) => `${withoutReference(withoutReference(draft, 'R14'), 'R20')}block "Power"\n  R14\nblock "Sensor"\n  R20\n`);
    await renumber(folder, SHEET, { R14: 'R20', R20: 'R14' });

    await startProject(folder);

    assert.equal(await readFile(blocksFile(folder), 'utf8'), text);
  });
  it("should find the correction again when the user moved R14 of pic_programmer to another block in the text, saved and reopened · REQ-VUE-ymes", async () => {
    const { folder } = await correctedPicProgrammer((draft) => moveInText(draft, 'R14', 'block "U4 · LT1373" proposed'));

    await startProject(folder);
    const reopened = await startProject(folder);

    assert.ok(referencesIn(reopened.proposal?.blocks, 'U4 · LT1373').includes('R14'));
  });
  it("should show R14 in its new block when the user moved R14 of pic_programmer to another block in the text, saved and reopened · REQ-VUE-df84", async () => {
    const { folder } = await correctedPicProgrammer((draft) => moveInText(draft, 'R14', 'block "U4 · LT1373" proposed'));

    const board = await startProject(folder);

    assert.ok(referencesIn(board.proposal?.blocks, 'U4 · LT1373').includes('R14'));
    assert.deepEqual(referencesIn(board.proposal?.blocks, 'D9 · GREEN-LED'), ['D9']);
  });
  it("should show R22 in \"Ungrouped\" and not add it to the text when the author added R22 to pic_programmer, the text does not name it and the project is reopened · REQ-VUE-w3a8", async () => {
    const { folder, text } = await correctedPicProgrammer((draft) => moveInText(draft, 'R14', 'block "U4 · LT1373" proposed'));
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    const board = await startProject(folder);

    assert.ok(referencesIn(board.proposal?.blocks, 'Ungrouped').includes('R22'));
    assert.equal(await readFile(blocksFile(folder), 'utf8'), text);
    assert.doesNotMatch(text, /\bR22\b/);
  });
  it("should ignore both edits with the warning \"Sheet block\" when the text of pic_programmer moves R14 into pic_sockets and renames it Sockets · REQ-VUE-9k6v", async () => {
    const { folder } = await correctedPicProgrammer((draft) => `${withoutReference(draft, 'R14')}block "Sockets"\n  C6 C7 P2 P3 U1 U5 U6 R14\n`);

    const board = await startProject(folder);

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');
    assert.equal(board.root.blocks.some((block) => block.name === 'Sockets'), false);
    assert.deepEqual(sockets?.components.map((component) => component.reference).sort(), ['C6', 'C7', 'P2', 'P3', 'U1', 'U5', 'U6']);
    assert.deepEqual(board.textWarnings, ['Sheet block: follows the schematic (block "Sockets" of the text ignored)']);
  });
});
