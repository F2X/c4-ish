import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';

describe('the board has its own pictogram', () => {
  it('should add "The board" to the legend of the board level and of the blocks level, when pic_programmer is opened with the blocks text of the living doc', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT));

    assert.ok(levels[0]!.legend.includes('board'));
    assert.ok(levels.find((level) => level.frame !== undefined)!.legend.includes('board'));
  });

  it('should draw a printed circuit board as a watermark in the box of the board, before the title of the board frame and in the legend, when the page is opened', async () => {
    const source = await readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8');
    const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');

    assert.match(page, /<symbol id="i-board" viewBox="0 0 16 16">/);
    assert.match(page, /<li data-legend="board">.*#i-board.*<span>The board<\/span><\/li>/);
    assert.match(source, /watermark\('board'/);
    assert.match(source, /href: '#i-board'/);
  });
});
