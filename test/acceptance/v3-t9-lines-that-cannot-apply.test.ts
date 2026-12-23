import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { startNetlist, startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const CONVERTED = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const NEGATIVE_SUPPLY = 'Alimentation négative';
const MARKED_BLOCK = PROTOTYPE_TEXT.replace(`block "${NEGATIVE_SUPPLY}"`, `? block "${NEGATIVE_SUPPLY}"`);
const MARKED_REFERENCES = PROTOTYPE_TEXT.replace('  U102 C105 C103\n', '  ? U102 C105 C103\n');
const SPLIT_TEXT = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208\nblock "Amplification réglable"\n  R210 RV201\n`;
const BETWEEN = 'Étage de sortie – Amplification réglable';

async function openedBoard(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(join(folder, 'complex_hierarchy.blocks'), text);
  return startProject(folder, 'complex_hierarchy');
}

async function openedNetlistWith(line: string): Promise<Board> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, 'ecc83-pp.net');
  const blocksFile = join(folder, 'ecc83-pp.blocks');
  await cp(CONVERTED, path);
  await startNetlist(path);
  await writeFile(blocksFile, `${await readFile(blocksFile, 'utf8')}${line}\n`);
  return startNetlist(path);
}

function checksOf(page: ShownNode): string[] {
  const [panel] = page.findAll((node) => node.tag === 'section' && node.findAll((child) => child.tag === 'h2' && child.text === 'Checks').length > 0);
  assert.ok(panel, 'no "Checks" panel is shown');
  return panel.findAll((node) => node.tag === 'li').map((item) => item.text);
}

const warningsAbout = async (board: Board, words: string) => checksOf(await shownPage(board, [])).filter((line) => line.includes(words));

async function linesOfNegativeSupply(board: Board): Promise<string[]> {
  const page = await shownPage(board, [board.root.title]);
  const [box] = page.findAll((node) => node.attributes.get('aria-label') === NEGATIVE_SUPPLY);
  assert.ok(box, `no box "${NEGATIVE_SUPPLY}" is drawn`);
  return box.findAll((node) => node.attributes.get('class')?.startsWith('block-line') ?? false).map((line) => line.text);
}

describe('a line of the blocks text that cannot apply', () => {
  it('should show "Not in the netlist: S_OUT" in "Checks" when the netlist ecc83-pp.net is opened on its own and its blocks text holds feedback S_OUT · REQ-VUE-8crt', async () => {
    const board = await openedNetlistWith('feedback S_OUT');

    const warnings = await warningsAbout(board, 'S_OUT');

    assert.deepEqual(warnings, ['⚠️ Not in the netlist: S_OUT']);
  });

  it('should show "Assumption mark ignored on line 12" in "Checks" when line 12 of the blocks text of complex_hierarchy is ? block "Alimentation négative" · REQ-VUE-8658', async () => {
    const board = await openedBoard(MARKED_BLOCK);

    const warnings = await warningsAbout(board, 'Assumption mark');

    assert.equal(MARKED_BLOCK.split('\n')[11], `? block "${NEGATIVE_SUPPLY}"`);
    assert.deepEqual(warnings, ['⚠️ Assumption mark ignored on line 12']);
  });

  it('should draw the box of "Alimentation négative" with its role and no "? assumption" when line 12 of the blocks text of complex_hierarchy is ? block "Alimentation négative" · REQ-VUE-8658', async () => {
    const board = await openedBoard(MARKED_BLOCK);

    const lines = await linesOfNegativeSupply(board);

    assert.ok(lines.join(' ').includes('Makes -VAA from VCC'), lines.join(' | '));
    assert.deepEqual(lines.filter((line) => line.includes('? assumption')), []);
  });

  it('should show "Assumption mark ignored on line 13" in "Checks" and keep U102 in the box of "Alimentation négative" when line 13 of the blocks text of complex_hierarchy is ? U102 C105 C103 · REQ-VUE-8658', async () => {
    const board = await openedBoard(MARKED_REFERENCES);

    const warnings = await warningsAbout(board, 'Assumption mark');
    const lines = await linesOfNegativeSupply(board);

    assert.equal(MARKED_REFERENCES.split('\n')[12], '  ? U102 C105 C103');
    assert.deepEqual(warnings, ['⚠️ Assumption mark ignored on line 13']);
    assert.ok(lines.some((line) => line.includes('U102')), lines.join(' | '));
  });

  it('should show "Not in the schematic: S_OUT" in "Checks" when the blocks text of complex_hierarchy holds feedback S_OUT · REQ-VUE-8crt', async () => {
    const board = await openedBoard(`${PROTOTYPE_TEXT}feedback S_OUT\n`);

    const warnings = await warningsAbout(board, 'S_OUT');

    assert.deepEqual(warnings, ['⚠️ Not in the schematic: S_OUT']);
  });

  it('should show no "↩ feedback" inside ampli_ht_vertical, the link of S_OUT+ staying plain, when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT · REQ-VUE-8crt', async () => {
    const board = await openedBoard(`${SPLIT_TEXT}feedback S_OUT\n`);

    const page = await shownPage(board, [board.root.title, 'ampli_ht_vertical']);

    const links = page
      .findAll((node) => node.attributes.get('aria-label')?.startsWith(`Link ${BETWEEN}:`) ?? false)
      .map((link) => ({
        label: link.attributes.get('aria-label')!,
        line: link.findAll((node) => node.attributes.get('class')?.startsWith('link-line') ?? false)[0]!.attributes.get('class')!,
      }));
    assert.deepEqual(links, [{ label: `Link ${BETWEEN}: S_OUT+ · signal`, line: 'link-line is-thin is-signal' }]);
    assert.equal(page.text.includes('↩ feedback'), false);
  });
});
