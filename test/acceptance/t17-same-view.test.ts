import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject, startProject } from '../../src/command/project-folder.ts';
import { serveProject } from '../../src/command/server.ts';
import { type View, staticPage, viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { addCopyOf, copyFixture } from '../support/kicad-edit.ts';
import { type Position, type SheetDraft, writeProject } from '../support/kicad-schematic.ts';

const SHEET = 'pic_programmer.kicad_sch';
const cli = join(import.meta.dirname, '..', '..', 'src', 'command', 'cli.ts');
const runCommand = (folder: string) => spawnSync(process.execPath, [cli, folder], { encoding: 'utf8', timeout: 10_000 });

async function editBlocks(folder: string, project: string, edit: (text: string) => string): Promise<void> {
  const file = join(folder, `${project}.blocks`);
  const text = await readFile(file, 'utf8');
  const edited = edit(text);
  assert.notEqual(edited, text);
  await writeFile(file, edited);
}

const blocksOf = (board: Board) =>
  (board.proposal?.blocks ?? []).map((block) => ({ name: block.name, isProposed: block.isProposed, references: block.components.map((component) => component.reference) }));

function resistorsOnOneSignal(references: readonly string[]): SheetDraft {
  return {
    components: references.map((reference, position) => ({ reference, at: [10 * position, 3.81] })),
    wires: references.slice(1).map((_, position) => [10 * position, 0, 10 * (position + 1), 0] as const),
    noConnects: references.map((_, position): Position => [10 * position, 7.62]),
  };
}

describe('T17 · find the same view again', () => {
  it('should draft the same blocks when pic_programmer, which has no blocks text, is opened twice unchanged · REQ-VUE-35yv', async () => {
    const first = await startProject(await copyFixture('pic_programmer'));
    const second = await startProject(await copyFixture('pic_programmer'));

    assert.equal(blocksOf(first).length, 7);
    assert.deepEqual(blocksOf(second), blocksOf(first));
  });

  it('should place the blocks in the same spot when pic_programmer is opened twice unchanged · REQ-VUE-7xp9', async () => {
    const folder = await copyFixture('pic_programmer');

    const first = await viewOf(await startProject(folder));
    const second = await viewOf(await startProject(folder));

    assert.deepEqual(second.levels, first.levels);
  });

  it('should save the blocks as pic_programmer.blocks next to the KiCad files when pic_programmer is opened for the first time · REQ-VUE-fvax', async () => {
    const folder = await copyFixture('pic_programmer');

    await startProject(folder);

    const entries = await readdir(folder);
    assert.ok(entries.includes('pic_programmer.kicad_pro'));
    assert.ok(entries.includes('pic_programmer.blocks'));
  });

  it('should show the block "Power" to a colleague when they open a copy of the folder where the user named it · REQ-VUE-ygd3', async () => {
    const folder = await copyFixture('pic_programmer');
    await startProject(folder);
    await editBlocks(folder, 'pic_programmer', (text) => text.replace('block "U4 · LT1373" proposed', 'block "Power"'));
    const mine = await startProject(folder);
    const colleagueFolder = await mkdtemp(join(tmpdir(), 'c4-ish-colleague-'));
    await cp(folder, colleagueFolder, { recursive: true });

    const theirs = await startProject(colleagueFolder);

    assert.ok(blocksOf(theirs).some((block) => block.name === 'Power'));
    assert.deepEqual(blocksOf(theirs), blocksOf(mine));
  });

  it('should leave the blocks of ecc83-pp_v2 unchanged when the user changes the blocks of ecc83-pp in the same folder · REQ-VUE-5s82', async () => {
    const folder = await copyFixture('ecc83');
    await startProject(folder, 'ecc83-pp');
    const before = await startProject(folder, 'ecc83-pp_v2');
    const textBefore = await readFile(join(folder, 'ecc83-pp_v2.blocks'), 'utf8');

    await editBlocks(folder, 'ecc83-pp', (text) => text.replace('block "U1 · ECC83" proposed', 'block "Amplifier"'));
    const edited = await startProject(folder, 'ecc83-pp');
    const after = await startProject(folder, 'ecc83-pp_v2');

    assert.deepEqual(blocksOf(edited).map((block) => block.name), ['Amplifier']);
    assert.deepEqual(blocksOf(after), blocksOf(before));
    assert.equal(await readFile(join(folder, 'ecc83-pp_v2.blocks'), 'utf8'), textBefore);
  });

  it('should keep both blocks "Proposed" when the user moves R14 from D9 · GREEN-LED to U4 · LT1373 in the text · REQ-VUE-j70k', async () => {
    const folder = await copyFixture('pic_programmer');
    await startProject(folder);
    await editBlocks(folder, 'pic_programmer', (text) => text.replace('  R14 D9', '  D9').replace('block "U4 · LT1373" proposed', 'block "U4 · LT1373" proposed\n  R14'));

    const blocks = blocksOf(await startProject(folder));

    const source = blocks.find((block) => block.name === 'D9 · GREEN-LED');
    const target = blocks.find((block) => block.name === 'U4 · LT1373');
    assert.deepEqual([source?.references, source?.isProposed], [['D9'], true]);
    assert.deepEqual([target?.references.includes('R14'), target?.isProposed], [true, true]);
  });

  it('should show the new name and keep the link to J1 · DB9-FEMAL when the user renames U2 · 74HC125 to "Level shifter" in the text · REQ-VUE-zthj', async () => {
    const folder = await copyFixture('pic_programmer');
    const before = await startProject(folder);
    await editBlocks(folder, 'pic_programmer', (text) => text.replace('block "U2 · 74HC125" proposed', 'block "Level shifter" proposed'));

    const after = await startProject(folder);

    const linksBefore = before.proposal!.links.map((link) => ({ blocks: [...link.blocks].sort(), signals: link.signals }));
    const linksAfter = after.proposal!.links.map((link) => ({ blocks: [...link.blocks].sort(), signals: link.signals }));
    assert.deepEqual(linksBefore.map((link) => link.blocks), [['J1 · DB9-FEMAL', 'U2 · 74HC125']]);
    assert.deepEqual(linksAfter, [{ ...linksBefore[0]!, blocks: ['J1 · DB9-FEMAL', 'Level shifter'] }]);
  });

  it('should mark nothing "New" nor "Changed in the schematic" when R22 is added to pic_programmer before the user ever saved the blocks text · REQ-VUE-yqsr', async () => {
    const folder = await copyFixture('pic_programmer');
    await startProject(folder);
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    const board = await startProject(folder);

    const blocks = board.proposal!.blocks;
    assert.ok(blocks.some((block) => block.components.some((component) => component.reference === 'R22')));
    assert.deepEqual(blocks.filter((block) => block.changedIn !== undefined).map((block) => block.name), []);
    assert.deepEqual(blocks.flatMap((block) => block.components).filter((component) => component.isNew), []);
  });

  it('should send the new block name to the open view when the blocks text of ecc83-pp is saved · REQ-VUE-nyj8', { timeout: 10_000 }, async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);
    const servedNames = async () => ((await (await fetch(`${server.url}api/view`)).json()) as View).board.root.blocks.map((block) => block.name);
    const before = await servedNames();
    const events = (await fetch(`${server.url}api/events`)).body!.pipeThrough(new TextDecoderStream()).getReader();
    let names = before;

    try {
      await editBlocks(folder, 'ecc83-pp', (text) => text.replace('block "U1 · ECC83" proposed', 'block "Amplifier"'));
      while (!names.includes('Amplifier')) {
        const { value, done } = await events.read();
        if (done) break;
        if (value.includes('event: changed')) names = await servedNames();
      }
    } finally {
      await server.close();
    }

    assert.deepEqual(before, ['U1 · ECC83']);
    assert.deepEqual(names, ['Amplifier']);
  });

  it('should name the blocks after C5, then R2 when C5, R2 and R10 tie on the number of pins, then R2 and R10 alone · REQ-VUE-b1kp', async () => {
    const three = await openProject(await writeProject('board', resistorsOnOneSignal(['R10', 'R2', 'C5'])));
    const two = await openProject(await writeProject('board', resistorsOnOneSignal(['R10', 'R2'])));

    const names = [three, two].map((board) => board.root.blocks.map((block) => block.name));

    assert.deepEqual(names, [['C5 · R'], ['R2 · R']]);
  });

  it('should name the block after R15 when R15 and R16 share its highest pin count · REQ-VUE-gakw', async () => {
    const board = await openProject(await writeProject('board', resistorsOnOneSignal(['R16', 'R15'])));

    const names = board.root.blocks.map((block) => block.name);

    assert.deepEqual(names, ['R15 · R']);
  });

  it('should show no "To place" block when every component of ecc83-pp is in a proposed block · REQ-VUE-841f', async () => {
    const view = await viewOf(await startProject(await copyFixture('ecc83'), 'ecc83-pp'));

    const names = view.levels.filter((level) => level.path.length > 0).flatMap((level) => level.blocks).map((block) => block.name);

    assert.deepEqual(names, ['U1 · ECC83']);
  });

  it('should leave the mounting holes P5 to P8 out of the view when ecc83-pp is opened · REQ-VUE-t608', async () => {
    const folder = await copyFixture('ecc83');
    const holes = ['P5', 'P6', 'P7', 'P8'];
    const schematic = await readFile(join(folder, 'ecc83-pp.kicad_sch'), 'utf8');

    const view = await viewOf(await startProject(folder, 'ecc83-pp'));

    assert.ok(holes.every((hole) => schematic.includes(`(property "Reference" "${hole}"`)));
    assert.deepEqual(holes.filter((hole) => new RegExp(`\\b${hole}\\b`).test(JSON.stringify({ levels: view.levels, root: view.board.root }))), []);
  });

  it('should leave U4 · LT1373 without any flag when it receives VPP, which no block of pic_programmer produces · REQ-VUE-37mg', async () => {
    const board = await startProject(await copyFixture('pic_programmer'));

    const block = board.proposal!.blocks.find((candidate) => candidate.name === 'U4 · LT1373');

    assert.ok(board.unknownSources.some((source) => source.net === 'VPP'));
    assert.ok(block?.powerNets.includes('VPP'));
    assert.deepEqual(block?.flags, []);
  });

  it('should name ecc83-pp in the served view and in the exported page when ecc83-pp is the project opened · REQ-VUE-ztdt', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);
    const served = (await (await fetch(`${server.url}api/view`)).json()) as View;
    await server.close();

    const page = await staticPage({ 'ecc83-pp': await viewOf(await openProject(folder, 'ecc83-pp')) });

    const exported = JSON.parse(page.match(/id="c4-ish-views">(.*?)<\/script>/s)![1]!) as Record<string, View>;
    assert.deepEqual(served.board.root.path, ['ecc83-pp']);
    assert.deepEqual(exported['ecc83-pp']?.board.root.path, ['ecc83-pp']);
  });

  it('should list ecc83-pp and ecc83-pp_v2 and ask to name one when the ecc83 folder is opened without a project · REQ-VUE-gjkk', async () => {
    const run = runCommand(await copyFixture('ecc83'));

    assert.equal(run.status, 1);
    assert.match(run.stderr, /holds 2 projects: ecc83-pp, ecc83-pp_v2\. Name one/);
  });

  it('should pick neither project when ecc83-pp_v2 is more recent than ecc83-pp and the ecc83 folder is opened without a project · REQ-VUE-kse7', async () => {
    const folder = await copyFixture('ecc83');
    for (const [project, day] of [['ecc83-pp', '2026-01-01'], ['ecc83-pp_v2', '2026-06-01']] as const) {
      for (const extension of ['kicad_pro', 'kicad_sch']) await utimes(join(folder, `${project}.${extension}`), new Date(day), new Date(day));
    }

    const run = runCommand(folder);

    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
  });

  it('should open and write nothing when the user does not run the command again after the list of the two ecc83 projects · REQ-VUE-qjb2', async () => {
    const folder = await copyFixture('ecc83');
    const before = await readdir(folder);

    const run = runCommand(folder);

    assert.equal(run.stdout, '');
    assert.deepEqual(await readdir(folder), before);
  });
});
