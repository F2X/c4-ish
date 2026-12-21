import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';

const blocksLevel = async () => (await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT))).find((level) => level.path.at(-1) === 'pic_programmer')!;
const portLinesOf = (level: Awaited<ReturnType<typeof blocksLevel>>, name: string) => level.blocks.find((block) => block.name === name)!.lines.filter((line) => String(line.kind) === 'port').map((line) => [line.text, line.pictogram]);

describe('blocks that hold a connector to the outside', () => {
  it('should write each connector of a block in words with the plug pictogram, and add the plug to the legend, when pic_programmer is opened with the connectors J1, P1, P2 and P3 written', async () => {
    const level = await blocksLevel();

    assert.deepEqual(portLinesOf(level, 'Serial port'), [['J1 · both', 'plug']]);
    assert.deepEqual(portLinesOf(level, '5 V supply'), [['P1 · in', 'plug']]);
    assert.deepEqual(portLinesOf(level, 'pic_sockets'), [['P2 · both', 'plug'], ['P3 · both', 'plug']]);
    assert.deepEqual(portLinesOf(level, 'Level buffers'), []);
    assert.ok(level.legend.includes('port'));
  });

  it('should draw the plug as a watermark in the block, in the top corner when the block also shows its category, and explain it in the legend, when a block holds a connector', async () => {
    const source = await readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8');
    const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');

    assert.match(source, /line\.kind === 'port'/);
    assert.match(source, /watermark\('plug'/);
    assert.match(page, /<li data-legend="port">.*#i-plug.*<span>Connector to the outside<\/span><\/li>/);
  });
});
