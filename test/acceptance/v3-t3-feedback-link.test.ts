import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { staticPage, viewOf } from '../../src/command/static-page.ts';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { shownPage } from '../support/shown-page.ts';

const BETWEEN = 'Étage de sortie – Amplification réglable';
const SPLIT_TEXT = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208\nblock "Amplification réglable"\n  R210 RV201\n`;

async function amplifiers(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  const blocksFile = join(folder, 'complex_hierarchy.blocks');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(blocksFile, text);
  return startProject(folder, 'complex_hierarchy');
}

async function drawnLinks(board: Board, levelPath: readonly string[], isWanted: (label: string) => boolean) {
  const page = await shownPage(board, levelPath);
  return page
    .findAll((node) => isWanted(node.attributes.get('aria-label') ?? ''))
    .map((link) => ({
      label: link.attributes.get('aria-label')!,
      line: link.findAll((node) => node.attributes.get('class')?.startsWith('link-line') ?? false)[0]!.attributes.get('class')!,
    }));
}

const betweenTheTwoBlocks = (board: Board, sheet: string) => drawnLinks(board, [board.root.title, sheet], (label) => label.startsWith(`Link ${BETWEEN}:`));

const dashesOf = (page: string, selector: string) => new RegExp(`${selector.replaceAll('.', '\\.')}\\s*\\{[^}]*stroke-dasharray:\\s*([^;}]+)`).exec(page)?.[1]?.trim();

describe('a link that carries only feedback signals', () => {
  it('should draw dashed the link between "Étage de sortie" and "Amplification réglable" inside ampli_ht_vertical, of kind "signal" and reading "S_OUT+ ↩ feedback · signal", when the amplifier sheet of complex_hierarchy is split into these two blocks and the blocks text holds feedback S_OUT+ · REQ-VUE-tk8p', async () => {
    const board = await amplifiers(`${SPLIT_TEXT}feedback S_OUT+\n`);

    const links = await betweenTheTwoBlocks(board, 'ampli_ht_vertical');

    assert.deepEqual(links, [{ label: `Link ${BETWEEN}: S_OUT+ ↩ feedback · signal`, line: 'link-line is-thin is-signal is-dashed' }]);
    const css = await staticPage({ [board.name]: await viewOf(board) });
    const dashed = dashesOf(css, '.link-line.is-dashed');
    assert.ok(dashed, 'no dash pattern for a dashed link');
    assert.notEqual(dashed, dashesOf(css, '.link-line.is-dotted'));
    assert.notEqual(dashed, dashesOf(css, '.link.is-selected .link-line'));
  });

  it('should keep the thick stroke and the kind "power" on the link that P102 brings from outside, not dashed, when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-tk8p', async () => {
    const board = await amplifiers(`${PROTOTYPE_TEXT}feedback 12Vext\n`);
    const fromP102 = (label: string) => label.startsWith('Link Alimentation 12 V');

    const links = [...(await drawnLinks(board, [], fromP102)), ...(await drawnLinks(board, [board.root.title], fromP102))];

    assert.deepEqual(links.map((link) => link.line), ['link-line is-thick is-power', 'link-line is-thick is-power']);
    for (const { label } of links) assert.ok(label.endsWith(': 12Vext ↩ feedback · power · in'), label);
  });

  it('should draw dashed the link between the two blocks inside ampli_ht_horizontal too when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT+ · REQ-VUE-tk8p', async () => {
    const board = await amplifiers(`${SPLIT_TEXT}feedback S_OUT+\n`);

    const links = await betweenTheTwoBlocks(board, 'ampli_ht_horizontal');

    assert.deepEqual(links, [{ label: `Link ${BETWEEN}: S_OUT+ ↩ feedback · signal`, line: 'link-line is-thin is-signal is-dashed' }]);
  });

  it('should keep the thin plain stroke of a link of signals between the two blocks inside ampli_ht_vertical when the amplifier sheet is split and the blocks text holds no feedback line · REQ-VUE-tk8p', async () => {
    const board = await amplifiers(SPLIT_TEXT);

    const links = await betweenTheTwoBlocks(board, 'ampli_ht_vertical');

    assert.deepEqual(links, [{ label: `Link ${BETWEEN}: S_OUT+ · signal`, line: 'link-line is-thin is-signal' }]);
  });
});
