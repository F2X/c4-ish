import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openProject } from '../../src/command/project-folder.ts';
import { readNets } from '../../src/language/nets.ts';

const fixture = (folder: string) => fileURLToPath(new URL(`../fixtures/${folder}`, import.meta.url));

const netsOf = async (folder: string, rootFileName: string) => {
  const files = (await readdir(fixture(folder))).filter((file) => file.endsWith('.kicad_sch'));
  const sources = new Map(await Promise.all(files.map(async (file) => [file, await readFile(join(fixture(folder), file), 'utf8')] as const)));
  return readNets(rootFileName, sources);
};

const references = (block: { readonly components: readonly { readonly reference: string }[] } | undefined) => (block?.components ?? []).map((component) => component.reference);

describe('see reused sub-sheets and multi-unit parts', () => {
  it("should show two blocks with their own components and a board total of 68 when complex_hierarchy is opened, with 10 root components and ampli_ht (29 components) used as ampli_ht_vertical and ampli_ht_horizontal · REQ-VUE-5thg", async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const vertical = board.root.blocks.find((block) => block.name === 'ampli_ht_vertical');
    const horizontal = board.root.blocks.find((block) => block.name === 'ampli_ht_horizontal');
    const total = board.root.blocks.reduce((sum, block) => sum + block.components.length, 0);

    assert.equal(vertical?.components.length, 29);
    assert.equal(horizontal?.components.length, 29);
    assert.equal(total, 68);
  });
  it("should show in each block the references of its own copy when the blocks ampli_ht_vertical and ampli_ht_horizontal of complex_hierarchy are opened · REQ-VUE-vw3m", async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const vertical = references(board.root.blocks.find((block) => block.name === 'ampli_ht_vertical'));
    const horizontal = references(board.root.blocks.find((block) => block.name === 'ampli_ht_horizontal'));

    assert.ok(vertical.length > 0 && vertical.every((reference) => /^[A-Z]+2\d\d$/.test(reference)), vertical.join());
    assert.ok(horizontal.length > 0 && horizontal.every((reference) => /^[A-Z]+3\d\d$/.test(reference)), horizontal.join());
  });
  it("should count pins 7 and 14 of U2 once each and treat them as connected when U2 of pic_programmer repeats them on each unit and they are wired on one unit only · REQ-VUE-j4hy", async () => {
    const nets = await netsOf('pic_programmer', 'pic_programmer.kicad_sch');

    const occurrences = (pin: string) => nets.flatMap((net) => net.pins.filter((candidate) => candidate === pin)).length;
    const netOf = (pin: string) => nets.find((net) => net.pins.includes(pin));

    assert.equal(occurrences('U2.7'), 1);
    assert.equal(occurrences('U2.14'), 1);
    assert.ok((netOf('U2.7')?.pins.length ?? 0) > 1);
    assert.ok((netOf('U2.14')?.pins.length ?? 0) > 1);
  });
});
