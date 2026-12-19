import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { goUp, openBlock, pathLabel } from '../../src/language/board.ts';

const fixture = (folder: string) => fileURLToPath(new URL(`../fixtures/${folder}`, import.meta.url));

async function fingerprints(folder: string): Promise<Map<string, string>> {
  const files = await readdir(folder, { recursive: true, withFileTypes: true });
  const entries = await Promise.all(
    files
      .filter((file) => file.isFile())
      .map(async (file) => {
        const path = join(file.parentPath, file.name);
        return [path.slice(folder.length + 1), createHash('sha256').update(await readFile(path)).digest('hex')] as const;
      }),
  );
  return new Map(entries);
}

const PIC_PROGRAMMER_MOUNTING_HOLES = ['P101', 'P102', 'P103', 'P104', 'P105', 'P106'];

async function referencesInFiles(folder: string, fileNames: string[]): Promise<string[]> {
  const sources = await Promise.all(fileNames.map((fileName) => readFile(`${fixture(folder)}/${fileName}`, 'utf8')));
  return [...new Set(sources.flatMap((source) => [...source.matchAll(/\(reference "([^"]+)"\)/g)].map((match) => match[1]!)))];
}

describe('open a project and see its sheet blocks', () => {
  it("should show the blocks of each project of the fixed test set when it is opened on a machine without KiCad · REQ-VUE-0jvk", async () => {
    const projects = [['complex_hierarchy', 'complex_hierarchy'], ['ecc83', 'ecc83-pp'], ['ecc83', 'ecc83-pp_v2'], ['pic_programmer', 'pic_programmer']] as const;

    const boards = await Promise.all(projects.map(([folder, name]) => openProject(fixture(folder), name)));

    for (const board of boards) assert.ok(board.root.blocks.some((block) => block.components.length > 0), board.name);
    const sourceFiles = (await readdir(new URL('../../src', import.meta.url), { recursive: true })).filter((file) => file.endsWith('.ts'));
    const sources = await Promise.all(sourceFiles.map((file) => readFile(new URL(`../../src/${file}`, import.meta.url), 'utf8')));
    assert.deepEqual(sources.filter((source) => /child_process|kicad-cli/.test(source)), []);
  });
  it("should read the schematic when it was saved by KiCad 10 (complex_hierarchy, format 20260306) · REQ-VUE-0cx8", async () => {
    const folder = fixture('complex_hierarchy');

    const board = await openProject(folder);

    assert.equal(board.format, 20260306);
    assert.deepEqual(board.marks, []);
    assert.ok(board.root.blocks.length > 0);
  });
  it("should read the schematic like a KiCad 10 one, with no mark, when it was saved by KiCad 9 (ecc83, format 20250114) · REQ-VUE-anfm", async () => {
    const folder = fixture('ecc83');

    const board = await openProject(folder, 'ecc83-pp');

    assert.equal(board.format, 20250114);
    assert.deepEqual(board.marks, []);
  });
  it("should read the schematic and mark it \"Development version\" when it was saved by a development build that KiCad 10 opens (pic_programmer, format 20260101) · REQ-VUE-anfm", async () => {
    const folder = fixture('pic_programmer');

    const board = await openProject(folder);

    assert.equal(board.format, 20260101);
    assert.deepEqual(board.marks, ['Development version']);
  });
  it("should name the top level ecc83-pp then ecc83-pp_v2 when the two projects of ecc83, both titled \"ECC Push-Pull\", are opened one after the other · REQ-VUE-41ey", async () => {
    const folder = fixture('ecc83');

    const names = [(await openProject(folder, 'ecc83-pp')).name, (await openProject(folder, 'ecc83-pp_v2')).name];

    assert.deepEqual(names, ['ecc83-pp', 'ecc83-pp_v2']);
  });
  it("should show a block named pic_sockets when pic_programmer, whose root sheet has the sub-sheet pic_sockets, is opened · REQ-VUE-d8dv", async () => {
    const folder = fixture('pic_programmer');

    const board = await openProject(folder);

    assert.ok(board.root.blocks.some((block) => block.name === 'pic_sockets'));
  });
  it("should show R14 in a block of the root level, next to pic_sockets, and no block \"Outside sub-sheets\" when pic_programmer, where R14 sits on the root sheet, is opened · REQ-VUE-vabx", async () => {
    const folder = fixture('pic_programmer');

    const board = await openProject(folder);

    const holder = board.root.blocks.find((block) => block.components.some((component) => component.reference === 'R14'));
    assert.equal(holder?.name, 'D9 · GREEN-LED');
    assert.ok(board.root.blocks.some((block) => block.name === 'pic_sockets'));
    assert.ok(!board.root.blocks.some((block) => block.name === 'Outside sub-sheets'));
  });
  it("should show the path pic_programmer › pic_sockets then return to the top level when the block pic_sockets is opened and the user goes back up one level · REQ-VUE-0dmc", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const sockets = openBlock(board.root, 'pic_sockets');
    const back = goUp(board, sockets);

    assert.equal(pathLabel(sockets), 'pic_programmer › pic_sockets');
    assert.equal(back, board.root);
    assert.equal(pathLabel(back), 'pic_programmer');
  });
  it("should list its 7 components and show 7 in its details, not in its box, when the block pic_sockets of pic_programmer is selected · REQ-VUE-rcm5", async () => {
    const folder = fixture('pic_programmer');

    const board = await openProject(folder);

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');
    assert.equal(sockets?.components.length, 7);
    assert.deepEqual(sockets.components.map((component) => component.reference).sort(), ['C6', 'C7', 'P2', 'P3', 'U1', 'U5', 'U6']);
    const box = (await viewOf(board)).levels.find((level) => level.path.length === 1)?.blocks.find((block) => block.name === 'pic_sockets')?.lines.map((line) => line.text) ?? [];
    assert.equal(box.some((line) => /^\d+ components?$/.test(line)), false);
  });
  it("should show each component of the schematic in exactly one block when pic_programmer is opened · REQ-VUE-me43", async () => {
    const folder = fixture('pic_programmer');
    const inFiles = await referencesInFiles('pic_programmer', ['pic_programmer.kicad_sch', 'pic_sockets.kicad_sch']);

    const board = await openProject(folder);

    const shown = board.root.blocks.flatMap((block) => block.components.map((component) => component.reference));
    assert.equal(new Set(shown).size, shown.length);
    assert.deepEqual(shown.sort(), inFiles.filter((reference) => !reference.startsWith('#') && !PIC_PROGRAMMER_MOUNTING_HOLES.includes(reference)).sort());
  });
  it("should neither count nor list the PWR_FLAG symbols when pic_programmer, which has PWR_FLAG on GND and on VPP, is opened · REQ-VUE-w5w7", async () => {
    const folder = fixture('pic_programmer');
    const flags = (await referencesInFiles('pic_programmer', ['pic_programmer.kicad_sch', 'pic_sockets.kicad_sch'])).filter((reference) => reference.startsWith('#FLG'));

    const board = await openProject(folder);

    const shown = board.root.blocks.flatMap((block) => block.components);
    assert.ok(flags.length >= 2);
    assert.deepEqual(shown.filter((component) => component.reference.startsWith('#') || component.value === 'PWR_FLAG'), []);
  });
  it("should leave the KiCad files byte-identical and create only the blocks text and its state folder when ecc83-pp is opened for the first time · REQ-VUE-ex5f", async (context) => {
    const folder = await mkdtemp(join(tmpdir(), 'c4-ish-ex5f-'));
    context.after(() => rm(folder, { recursive: true, force: true }));
    await cp(fixture('ecc83'), folder, { recursive: true });
    const before = await fingerprints(folder);

    await openProject(folder, 'ecc83-pp');

    const after = await fingerprints(folder);
    for (const [file, hash] of before) assert.equal(after.get(file), hash, file);
    const created = [...after.keys()].filter((file) => !before.has(file));
    assert.deepEqual(created.filter((file) => !file.startsWith('.c4-ish/')), []);
  });

  it('should show "Entrée 12 V", "Régulateur 5 V", "Alimentation négative" and "Entrée haute tension" next to ampli_ht_vertical and ampli_ht_horizontal, and no block "Outside sub-sheets", when the engineer groups the 10 root-sheet components of complex_hierarchy into these four blocks · REQ-VUE-vabx', async () => {
    const written = [
      'block "Entrée 12 V"\n  P102 D101\n',
      'block "Régulateur 5 V"\n  U101 C101 C102\n',
      'block "Alimentation négative"\n  U102 C105 C103\n',
      'block "Entrée haute tension"\n  P101 C104\n',
    ].join('');

    const board = await openProject(fixture('complex_hierarchy'), undefined, written);

    assert.deepEqual(board.root.blocks.map((block) => block.name), ['ampli_ht_vertical', 'ampli_ht_horizontal', 'Entrée 12 V', 'Régulateur 5 V', 'Alimentation négative', 'Entrée haute tension']);
  });
});
