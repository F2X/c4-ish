import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { BlockLine, PlacedLevel } from '../../src/command/layout.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const stylesheet = async () => (await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8')).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');
const prototype = async () => placedLevels(await editedBoard('complex_hierarchy', () => PROTOTYPE_TEXT));
const blocksLevel = (levels: readonly PlacedLevel[]) => levels.find((level) => level.blocks.some((block) => block.name === 'Entrée 12 V'))!;
const linesOf = (box: { readonly lines: readonly BlockLine[] } | undefined) => box?.lines.map(({ text, kind }): readonly string[] => [kind, text]);

describe('read a box from its top left corner', () => {
  it('should write "Power supply" in small capitals with its pictogram above "Régulateur 5 V" in bold, then "U101 · 78L05" in a fixed-width font, all left-aligned, when `category power` is written under it in complex_hierarchy · REQ-VUE-1dzx', async () => {
    const level = blocksLevel(await prototype());
    const css = await stylesheet();

    const block = level.blocks.find((candidate) => candidate.name === 'Régulateur 5 V');
    assert.deepEqual([block?.lines[0]?.kind, block?.lines[0]?.text, block?.lines[0]?.pictogram], ['category', 'Power supply', 'bolt']);
    assert.ok(linesOf(block)?.some(([kind, text]) => kind === 'technology' && text === 'U101 · 78L05'));
    assert.match(declarationsOf(css, '.block-line.is-category'), /text-transform:\s*uppercase/);
    assert.match(declarationsOf(css, '.block-line.is-technology'), /font-family:[^;]*monospace/);
    assert.match(declarationsOf(css, '.block-name'), /font-weight:\s*(600|700|bold)/);
    for (const selector of ['.block-name', '.block-line']) assert.match(declarationsOf(css, selector), /text-anchor:\s*start/, selector);
  });

  it('should start the outside box of P102 with "┄ Outside the board" in small capitals, then "Alimentation 12 V" in bold, then "On connector P102", all left-aligned, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-nr1s', async () => {
    const level = blocksLevel(await prototype());

    const box = level.outside.find((candidate) => candidate.reference === 'P102');
    assert.equal(box?.name, 'Alimentation 12 V');
    assert.deepEqual(linesOf(box)?.slice(0, 2), [['category', '┄ Outside the board'], ['role', 'On connector P102']]);
  });
});
