import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { buttonNamed, openedPicProgrammer, pagesOf, ROOT_LEVEL } from '../support/board-file.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { printCount, shownPage, type ShownNode } from '../support/shown-page.ts';
import { classOf, sondeXilinx } from '../support/simulated-page.ts';

const openPanel = (page: ShownNode) => buttonNamed(page, 'Board file').click();
const textSizeOf = (page: ShownNode) => page.findAll((node) => classOf(node) === 'text-size').map((node) => node.text).join('');
const pointsOn = (text: string, paper: string) => Number(new RegExp(`(\\d+\\.\\d) points on ${paper}`).exec(text)?.[1]);

function choose(page: ShownNode, paper: string): void {
  const [radio] = page.findAll((node) => node.tag === 'label' && node.text.trim() === paper).flatMap((label) => label.findAll((node) => node.tag === 'input'));
  Object.assign(radio!, { checked: true });
  radio!.fire('change');
}

async function openedEcc(): Promise<ShownNode> {
  return shownPage(await openProject(await copyFixture('ecc83'), 'ecc83-pp'), []);
}

describe('V5 T8 · text too small', () => {
  it('should give, before the file is made, the size in points of the smallest text on A4, say it is small, and give its size on A3, when pic_programmer is opened · REQ-DOC-1bt8', async () => {
    const page = await openedPicProgrammer();

    openPanel(page);

    const text = textSizeOf(page);
    assert.ok(pointsOn(text, 'A4') < 6, text);
    assert.match(text, /The text is small/);
    assert.ok(pointsOn(text, 'A3') > pointsOn(text, 'A4'), text);
    assert.equal(printCount(page), 0);
  });

  it('should advise larger blocks when the smallest text is under 6 points on A3 too · REQ-DOC-1bt8', async () => {
    const page = await sondeXilinx();

    openPanel(page);

    const text = textSizeOf(page);
    assert.ok(pointsOn(text, 'A3') < 6, text);
    assert.match(text, /larger blocks/);
  });

  it('should still make the file on A4 when the text is small and the user keeps A4 · REQ-DOC-1bt8', async () => {
    const page = await openedPicProgrammer();
    openPanel(page);
    assert.match(textSizeOf(page), /The text is small/);

    buttonNamed(page, 'Make the PDF').click();

    const [file] = page.findAll((node) => classOf(node) === 'board-file');
    assert.equal(printCount(page), 1);
    assert.ok(pagesOf(file!).length > 1);
    assert.match(file!.findAll((node) => node.tag === 'style')[0]!.text, /size: A4 landscape/);
  });

  it('should give no advice when the smallest text of the board is 6 points or more on the chosen paper · REQ-DOC-1bt8', async () => {
    const page = await openedEcc();

    openPanel(page);

    const text = textSizeOf(page);
    assert.ok(pointsOn(text, 'A4') >= 6, text);
    assert.doesNotMatch(text, /small\.|larger blocks|A3/);
  });

  it('should name pic_programmer as the level that holds the smallest text of the whole file, before it is made, when pic_programmer is opened · REQ-DOC-0z87', async () => {
    const page = await openedPicProgrammer();

    openPanel(page);

    assert.ok(textSizeOf(page).includes(`on "${ROOT_LEVEL}"`), textSizeOf(page));
    assert.equal(printCount(page), 0);
  });

  it('should give the size again for A3 when the paper of the whole file goes from A4 to A3 · REQ-DOC-0z87', async () => {
    const page = await openedPicProgrammer();
    openPanel(page);
    const onA4 = pointsOn(textSizeOf(page), 'A4');

    choose(page, 'A3');

    const text = textSizeOf(page);
    assert.ok(pointsOn(text, 'A3') > onA4, text);
    assert.ok(!text.includes('points on A4'), text);
  });
});
