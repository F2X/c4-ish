import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PlacedLevel } from '../../src/command/layout.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  '  outside P102 "Alimentation 12 V"',
  'block "Régulateur 5 V"',
  '  U101 C102',
  '  category power',
  'block "Alimentation négative"',
  '  U102 C105 C103',
  'block "Entrée haute tension"',
  '  P101 C101',
  '  supplies HT',
  '  connector P101 in',
  '  outside P101 "Source haute tension"',
  'block "ampli_ht_vertical"',
  '  connector P201 in',
  '  connector P202 out',
  'block "ampli_ht_horizontal"',
  '  connector P301 in',
  '  connector P302 out',
  '',
].join('\n');

const page = async () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const stylesheet = async () => (await page()).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');
const themeBlocks = (css: string) => [...css.matchAll(/(:root[^{]*)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ isDark: selector!.includes('dark') || selector!.includes('light"])'), body: body! }));
const variableIn = (body: string, name: string) => body.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();
const prototype = async () => placedLevels(await editedBoard('complex_hierarchy', () => TEXT_P));
const blocksLevel = (levels: readonly PlacedLevel[]) => levels.find((level) => level.blocks.some((block) => block.name === 'Entrée 12 V'))!;

function assertColour(css: string, name: string, light: string, dark: string) {
  const blocks = themeBlocks(css);
  assert.deepEqual(blocks.filter((block) => !block.isDark).map((block) => variableIn(block.body, name)), [light]);
  assert.deepEqual(blocks.filter((block) => block.isDark).map((block) => variableIn(block.body, name)), [dark, dark]);
}

describe('tell power from signal by colour too', () => {
  it('should draw power links, rails, their arrowheads and their branch points in orange, #b45f00 in the light theme and #f0a83a in the dark one, on top of their 4 px stroke, when the page is opened · REQ-VUE-hrba', async () => {
    const css = await stylesheet();

    assertColour(css, 'power', '#b45f00', '#f0a83a');
    for (const selector of ['.link-line.is-power', '.supply-line']) assert.match(declarationsOf(css, selector), /stroke:\s*var\(--power\)/, selector);
    for (const selector of ['.link-arrow.is-power', '.supply-arrow', '.branch-dot', '.supply-point']) assert.match(declarationsOf(css, selector), /fill:\s*var\(--power\)/, selector);
    assert.match(declarationsOf(css, '.link-line.is-thick'), /stroke-width:\s*4/);
  });

  it('should draw the rail +12V and its branch points with the power stroke, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-hrba', async () => {
    const level = blocksLevel(await prototype());

    const rail = level.supplies.find((supply) => supply.net === '+12V');
    assert.equal(rail?.kind, 'power');
    assert.ok((rail?.branches.length ?? 0) > 0);
  });

  it('should draw signal links and their arrowheads in blue, #0b5cad in the light theme and #6db3f2 in the dark one, on top of their thin stroke, when the page is opened · REQ-VUE-kjte', async () => {
    const css = await stylesheet();

    assertColour(css, 'signal', '#0b5cad', '#6db3f2');
    assert.match(declarationsOf(css, '.link-line.is-signal'), /stroke:\s*var\(--signal\)/);
    assert.match(declarationsOf(css, '.link-arrow.is-signal'), /fill:\s*var\(--signal\)/);
    assert.match(declarationsOf(css, '.link-line'), /stroke-width:\s*1\.5/);
  });

  it('should colour the bar of a "Power supply" block orange, the legend stroke "power" orange and the legend stroke "signal" blue, when the page is opened · REQ-VUE-a01t', async () => {
    const css = await stylesheet();

    assert.match(declarationsOf(css, '.block rect.category-bar'), /fill:\s*var\(--power\)/);
    assert.match(declarationsOf(css, '.legend .sample .category-bar'), /fill:\s*var\(--power\)/);
    assert.match(declarationsOf(css, '.legend .stroke-power'), /stroke:\s*var\(--power\)/);
    assert.match(declarationsOf(css, '.legend .stroke-signal'), /stroke:\s*var\(--signal\)/);
  });

  it('should label the link from "Alimentation 12 V" with "12Vext" in bold and, under it in smaller text, "power · in", when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-kb3y', async () => {
    const level = blocksLevel(await prototype());
    const css = await stylesheet();

    const link = level.links.find((candidate) => candidate.outside === 'P102');
    assert.deepEqual([link?.lines, link?.kindLine], [['12Vext'], 'power · in']);
    assert.match(declarationsOf(css, '.link-names'), /font-weight:\s*(600|700|bold)/);
    assert.match(declarationsOf(css, '.link-kind'), /font-size:\s*(9|10)px/);
  });
});
