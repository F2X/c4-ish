import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openNetlist, startNetlist } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { detailLinesOf } from '../../src/command/detail-lines.ts';
import { draftBlocksText, TO_PLACE } from '../../src/language/blocks-text.ts';

const NETLIST = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const CLI = fileURLToPath(new URL('../../src/command/cli.ts', import.meta.url));
const ECC83_PP_REFERENCES = ['C1', 'C2', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'R1', 'R2', 'R3', 'R4', 'U1'];

async function netlistAlone(text?: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, 'ecc83-pp.net');
  if (text === undefined) await cp(NETLIST, path);
  else await writeFile(path, text);
  return path;
}

const withUnwiredR9 = (text: string) =>
  text.replace('\t(components\n', '\t(components\n\t\t(comp\n\t\t\t(ref "R9")\n\t\t\t(value "10K")\n\t\t\t(sheetpath\n\t\t\t\t(names "/")\n\t\t\t\t(tstamps "/")\n\t\t\t)\n\t\t)\n');

describe('open a converted netlist alone and see its blocks', () => {
  it('should place R9 in "To place" with no link reaching it when a copy of the converted ecc83-pp.net holds R9 on no net · REQ-VUE-yxxx', async () => {
    const path = await netlistAlone(withUnwiredR9(await readFile(NETLIST, 'utf8')));

    const board = await openNetlist(path);

    const toPlace = board.root.blocks.find((block) => block.name === TO_PLACE);
    assert.ok(toPlace?.components.some((component) => component.reference === 'R9'));
    assert.deepEqual(board.root.links.filter((link) => link.blocks.includes(TO_PLACE)), []);
  });
  it('should draft blocks from the connections when the converted ecc83-pp.net is opened alone with no blocks text · REQ-VUE-saz9', async () => {
    const path = await netlistAlone();

    const board = await openNetlist(path);

    const text = draftBlocksText(board);
    const reopened = await openNetlist(path, text);
    assert.ok(board.root.blocks.length > 1);
    assert.ok(board.root.blocks.every((block) => block.isProposed));
    assert.ok(text.split('\n').some((line) => /^block ".+" proposed$/.test(line)));
    assert.deepEqual(reopened.root.blocks.map((block) => [block.name, block.components.length]), board.root.blocks.map((block) => [block.name, block.components.length]));
  });
  it('should put each of the 15 components in exactly one block when the converted ecc83-pp.net is opened alone · REQ-VUE-me43', async () => {
    const path = await netlistAlone();

    const board = await openNetlist(path);

    const shown = board.root.blocks.flatMap((block) => block.components.map((component) => component.reference));
    assert.equal(new Set(shown).size, shown.length);
    assert.deepEqual(shown.sort(), [...ECC83_PP_REFERENCES].sort());
  });
  it('should list the components of the block holding U1 when it is selected, their number in its details and not in its box, when the converted ecc83-pp.net is opened alone · REQ-VUE-rcm5', async () => {
    const path = await netlistAlone();
    const board = await openNetlist(path);
    const block = board.root.blocks.find((candidate) => candidate.components.some((component) => component.reference === 'U1'))!;

    const details = detailLinesOf(block, false).filter((line) => line.kind === 'component').map((line) => line.text);

    assert.deepEqual(details, block.components.map((component) => `${component.reference} · ${component.value}`));
    const box = (await viewOf(board)).levels.find((level) => level.path.length === 1)?.blocks.find((candidate) => candidate.name === block.name)?.lines.map((line) => line.text) ?? [];
    assert.ok(box.length > 0);
    assert.equal(box.some((line) => /^\d+ components?$/.test(line)), false);
  });
  it('should open the netlist and write ecc83-pp.html with its blocks when c4-ish ecc83-pp.net --static ecc83-pp.html runs in a folder with no project, no schematic and no KiCad · REQ-VUE-ec0v', async () => {
    const path = await netlistAlone();
    const page = join(path, '..', 'ecc83-pp.html');

    const run = spawnSync(process.execPath, [CLI, path, '--static', page], { encoding: 'utf8', env: { ...process.env, PATH: '' } });

    assert.equal(run.status, 0, run.stderr);
    const html = await readFile(page, 'utf8');
    assert.match(html, /U1 · ECC83/);
    assert.deepEqual((await readdir(join(path, '..'))).filter((file) => /\.kicad_(pro|sch)$/.test(file)), []);
  });
  it('should read it as a single-sheet schematic, one level and no sheet block, when all 15 components of the converted ecc83-pp.net sit on the root sheet / · REQ-VUE-zqnc', async () => {
    const path = await netlistAlone();

    const board = await openNetlist(path);

    const levels = (await viewOf(board)).levels;
    assert.deepEqual(levels.filter((level) => level.path.length > 0).map((level) => level.path), [['ecc83-pp']]);
    assert.deepEqual(board.root.blocks.filter((block) => block.inside !== undefined), []);
    assert.equal(board.componentCount, 15);
  });
  it('should draft ecc83-pp.blocks next to the netlist when the converted ecc83-pp.net is opened for the first time with no blocks text · REQ-VUE-eqgn', async () => {
    const path = await netlistAlone();

    const board = await startNetlist(path);

    const drafted = await readFile(join(path, '..', 'ecc83-pp.blocks'), 'utf8');
    assert.equal(drafted, draftBlocksText(board));
  });
  it('should leave ecc83-pp.net byte for byte unchanged when it is opened · REQ-VUE-pv4z', async () => {
    const path = await netlistAlone();
    const before = await readFile(path);

    await startNetlist(path);
    await startNetlist(path);

    assert.deepEqual(await readFile(path), before);
  });
});
