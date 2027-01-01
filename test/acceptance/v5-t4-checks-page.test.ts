import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { linesOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesOf, pagesTitled, rowsOf, titlesOf } from '../support/board-file.ts';
import type { ShownNode } from '../support/shown-page.ts';

const checkLinesOf = (file: ShownNode) => pagesTitled(file, 'Checks').flatMap(rowsOf).map(([level, point]) => [level, point]);

describe('V5 T4 · the checks page', () => {
  it('should hold a page "Checks" right after the cover, named in the pages of the cover, when the file of pic_programmer is made · REQ-DOC-amkn', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.equal(titlesOf(file)[1], 'Checks');
    assert.ok(linesOf(pagesOf(file)[0]!).includes('Page 2 · Checks'));
  });

  it('should give "Warning" with "Different title block" first, then "Information" with "No power", then "2 checks found nothing: Unconnected, Unconnected pin", when the file of pic_programmer is made · REQ-DOC-amkn', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(checkLinesOf(file), [
      ['Warning', 'Different title block: pic_sockets has revision 3 (root sheet: 2) and date Sun 22 Mar 2015 (root sheet: 05 jan 2014)'],
      ['Information', 'No power: no component of Serial port is marked as needing power'],
      ['', '2 checks found nothing: Unconnected, Unconnected pin'],
    ]);
  });

  it('should give the 2 warnings of complex_hierarchy, its missing revision and ampli_ht at revision 1, each on one line opened by the word "Warning", when its file is made · REQ-DOC-amkn', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.deepEqual(checkLinesOf(file).filter(([level]) => level === 'Warning'), [
      ['Warning', 'Revision not set in KiCad'],
      ['Warning', 'Different title block: ampli_ht_vertical, ampli_ht_horizontal have revision 1 (root sheet: not set)'],
    ]);
  });
});
