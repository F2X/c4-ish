import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openNetlist, openProject } from '../../src/command/project-folder.ts';
import { linesOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesOf, pagesTitled, rowsOf } from '../support/board-file.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { shownPage, type ShownNode } from '../support/shown-page.ts';
import { sondeXilinx } from '../support/simulated-page.ts';

const coverOf = (file: ShownNode) => linesOf(pagesOf(file)[0]!);
const roleLinesOf = (file: ShownNode) => pagesTitled(file, 'Checks').flatMap(rowsOf).filter(([, point]) => /\brole/i.test(point!)).map(([level, point]) => [level, point]);
const lineUnder = (lines: readonly string[], start: string) => lines[lines.findIndex((line) => line.startsWith(start)) + 1];

const NETLISTS = join(import.meta.dirname, '..', 'fixtures', 'netlists', 'kicad-cli');
const fileOfNetlist = async (name: string) => makePdf(await shownPage(await openNetlist(join(NETLISTS, name)), []));

async function fileOfEccWithout(field: 'title' | 'date'): Promise<ShownNode> {
  const folder = await copyFixture('ecc83');
  const schematic = join(folder, 'ecc83-pp.kicad_sch');
  const source = await readFile(schematic, 'utf8');
  const edited = source.replace(new RegExp(`\\(${field} "[^"]*"\\)`), '');
  assert.notEqual(edited, source, `the title block has no ${field} to remove`);
  await writeFile(schematic, edited);
  return makePdf(await shownPage(await openProject(folder, 'ecc83-pp'), []));
}

describe('V5 T7 · an incomplete file', () => {
  it('should read "Purpose not written" in the place of the purpose on the cover when the file of complex_hierarchy is made · REQ-DOC-6szh', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.equal(lineUnder(coverOf(file), 'Exported on '), 'Purpose not written');
  });

  it('should give one line "Information" that reads "Role not written: 6 blocks" then their names, without "To place", when the file of sonde xilinx is made · REQ-DOC-7pvv', async () => {
    const page = await sondeXilinx();

    const file = makePdf(page);

    assert.deepEqual(roleLinesOf(file), [['Information', 'Role not written: 6 blocks (D1 · BAT46, J1 · DB25MALE, J2 · DB9MALE, P1 · CONN_6, U1 · 74LS125, U2 · 74LS125)']]);
  });

  it('should give no line about roles on the checks page when each block of pic_programmer has its role · REQ-DOC-7pvv', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.ok(pagesTitled(file, 'Checks').flatMap(rowsOf).length > 0, 'the checks page is empty');
    assert.deepEqual(roleLinesOf(file), []);
  });

  it('should name pic_sockets under the revision, with revision 3 and date Sun 22 Mar 2015, when the file of pic_programmer is made · REQ-DOC-34b0', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.equal(lineUnder(coverOf(file), 'Revision '), 'Sheet pic_sockets: revision 3, date Sun 22 Mar 2015');
  });

  it('should name ampli_ht once under the revision, at revision 1, with ampli_ht_vertical and ampli_ht_horizontal, when the file of complex_hierarchy is made · REQ-DOC-34b0', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    const cover = coverOf(file);
    assert.equal(lineUnder(cover, 'Revision '), 'Sheet ampli_ht (ampli_ht_vertical, ampli_ht_horizontal): revision 1, date 2017-01-15');
    assert.equal(cover.filter((line) => line.startsWith('Sheet ampli_ht')).length, 1);
  });

  it('should name pic_sockets under the revision, with revision 3 and date Sun 22 Mar 2015, when the file is made from the netlist of pic_programmer · REQ-DOC-34b0', async () => {
    const file = await fileOfNetlist('pic_programmer.net');

    assert.equal(lineUnder(coverOf(file), 'Revision '), 'Sheet pic_sockets: revision 3, date Sun 22 Mar 2015');
  });

  it('should name ampli_ht once under the revision, with ampli_ht_vertical and ampli_ht_horizontal, when the file is made from the netlist of complex_hierarchy · REQ-DOC-34b0', async () => {
    const file = await fileOfNetlist('complex_hierarchy.net');

    const cover = coverOf(file);
    assert.equal(lineUnder(cover, 'Revision '), 'Sheet ampli_ht (ampli_ht_vertical, ampli_ht_horizontal): revision 1, date 2017-01-15');
    assert.equal(cover.filter((line) => line.startsWith('Sheet ampli_ht')).length, 1);
  });

  it('should carry the warning "Revision not set in KiCad" on the cover, with no revision invented, when the file of complex_hierarchy is made · REQ-VUE-gckg', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.deepEqual(coverOf(file).filter((line) => line.startsWith('Revision')), ['Revision not set in KiCad']);
  });

  it('should carry the warning "Date not set in KiCad" on the cover when the date is removed from the title block of ecc83-pp · REQ-VUE-j9qf', async () => {
    const file = await fileOfEccWithout('date');

    assert.deepEqual(coverOf(file).filter((line) => line.startsWith('Date')), ['Date not set in KiCad']);
  });

  it('should carry the warning "Title not set in KiCad" on the cover when the title is removed from the title block of ecc83-pp · REQ-VUE-kzsf', async () => {
    const file = await fileOfEccWithout('title');

    assert.ok(coverOf(file).includes('Title not set in KiCad'));
    assert.deepEqual(pagesOf(file)[0]!.findAll((node) => node.tag === 'h1').map((node) => node.text), []);
  });
});
