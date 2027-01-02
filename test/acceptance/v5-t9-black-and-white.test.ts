import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawingsOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesTitled, ROOT_LEVEL, rowsOf, titlesOf } from '../support/board-file.ts';
import type { ShownNode } from '../support/shown-page.ts';
import { sondeXilinx } from '../support/simulated-page.ts';

const checkRowsOf = (file: ShownNode) => pagesTitled(file, 'Checks').flatMap(rowsOf);
const rowStarting = (file: ShownNode, start: string) => checkRowsOf(file).find(([, point]) => point!.startsWith(start))!;
const drawnTextsOn = (file: ShownNode, title: string) => pagesTitled(file, title).flatMap(drawingsOf).flatMap((drawing) => drawing.findAll((node) => node.tag === 'text')).map((node) => node.findAll(() => true).map(({ text }) => text).join(''));

describe('V5 T9 · a check read in black and white', () => {
  it('should give the number of the page that draws pic_sockets on its line "Different title block", and of the one that draws "Serial port" on its line "No power", when the file of pic_programmer is made · REQ-DOC-ty4n', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const drawingPage = String(titlesOf(file).indexOf(ROOT_LEVEL) + 1);
    const texts = drawnTextsOn(file, ROOT_LEVEL).join('\n');
    assert.ok(texts.includes('pic_sockets') && texts.includes('Serial port'));
    assert.equal(rowStarting(file, 'Different title block')[2], drawingPage);
    assert.equal(rowStarting(file, 'No power')[2], drawingPage);
  });

  it('should give no page number on "2 checks found nothing", which is about no block, when the file of pic_programmer is made · REQ-DOC-ty4n', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(rowStarting(file, '2 checks found nothing').slice(2), ['']);
  });

  it('should say that nothing tells where VCC comes from, and name the 5 blocks that use it, when the file of sonde xilinx is made · REQ-DOC-cvn4', async () => {
    const page = await sondeXilinx();

    const file = makePdf(page);

    const lines = checkRowsOf(file).filter(([, point]) => point!.startsWith('Unknown source')).map(([level, point]) => [level, point]);
    assert.deepEqual(lines, [['Information', 'Unknown source: nothing tells where VCC comes from, used by 5 blocks (D1 · BAT46, J2 · DB9MALE, U1 · 74LS125, U2 · 74LS125, To place)']]);
  });

  it('should give a line for +12V and a line for HT, each with its blocks, when the file of complex_hierarchy is made · REQ-DOC-cvn4', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    const lines = checkRowsOf(file).filter(([, point]) => point!.startsWith('Unknown source')).map(([level, point]) => [level, point]);
    assert.deepEqual(lines, [
      ['Information', 'Unknown source: nothing tells where +12V comes from, used by 5 blocks (ampli_ht_horizontal, ampli_ht_vertical, D101 · 1N4007, U101 · 78L05, To place)'],
      ['Information', 'Unknown source: nothing tells where HT comes from, used by 3 blocks (ampli_ht_horizontal, ampli_ht_vertical, To place)'],
    ]);
  });

  it('should print the flag of "Serial port" on its drawing with its word, not by colour alone, when the file of pic_programmer is made · REQ-VUE-fmfg', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const [drawing] = pagesTitled(file, ROOT_LEVEL).flatMap(drawingsOf);
    const [serialPort] = drawing!.findAll((node) => node.tag === 'g' && node.findAll((child) => child.tag === 'text' && child.text === 'Serial port').length === 1);
    assert.ok(serialPort!.findAll((node) => node.tag === 'text' || node.tag === 'tspan').some((node) => node.text.includes('1 information')));
  });
});
