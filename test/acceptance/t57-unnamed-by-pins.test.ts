import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

describe('T57 · unnamed signals read by their pins', () => {
  it('should read "R8.1 – U2.3" between Level buffers and VPP switch and "D11.1 – Q1.1 – R11.1" between VPP switch and VCC_PIC switch when pic_programmer is opened with the blocks text of the living doc gaps · REQ-VUE-69wm', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT));

    const level = levels.find((candidate) => candidate.path.at(-1) === 'pic_programmer')!;
    const textOf = (first: string, second: string) => level.links.find((link) => link.blocks.includes(first) && link.blocks.includes(second))?.text;

    assert.equal(textOf('Level buffers', 'VPP switch'), 'R8.1 – U2.3 · signal');
    assert.equal(textOf('VPP switch', 'VCC_PIC switch'), 'D11.1 – Q1.1 – R11.1 · signal');
  });
});
