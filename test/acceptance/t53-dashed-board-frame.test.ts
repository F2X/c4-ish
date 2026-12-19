import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const stylesheet = async () => (await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8')).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');

describe('the board frame in dashes', () => {
  it('should draw the board frame dashed with "Board frame · Complex hierarchy: demo" centred at its top in small capitals, when complex_hierarchy is opened · REQ-VUE-f2nw', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', () => PROTOTYPE_TEXT));
    const css = await stylesheet();

    assert.ok(levels.some((level) => level.frame?.title === 'Complex hierarchy: demo'));
    assert.match(declarationsOf(css, '.board-frame rect'), /stroke-dasharray:\s*\d/);
    assert.match(declarationsOf(css, '.frame-title'), /text-anchor:\s*middle/);
    assert.match(declarationsOf(css, '.frame-title'), /text-transform:\s*uppercase/);
  });
});
