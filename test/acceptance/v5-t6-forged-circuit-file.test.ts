import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startNetlist } from '../../src/command/project-folder.ts';
import { linesOf, makePdf, pagesOf, pagesTitled, rowsOf, titlesOf } from '../support/board-file.ts';
import { shownPage } from '../support/shown-page.ts';

const REGULATED = join(import.meta.dirname, '..', 'fixtures', 'netlists', 'forged', 'regulated-5v-supply.net');

async function fileOfRegulatedSupply(edit: (netlist: string) => string = (netlist) => netlist) {
  const path = join(await mkdtemp(join(tmpdir(), 'c4-ish-forged-')), 'regulated-5v-supply.net');
  await writeFile(path, edit(await readFile(REGULATED, 'utf8')));
  return makePdf(await shownPage(await startNetlist(path), []));
}

describe('V5 T6 · the file of a ForgED circuit', () => {
  it('should title the cover "Regulated 5 V supply" when the file of that ForgED netlist is made · REQ-DOC-s8zn', async () => {
    const file = await fileOfRegulatedSupply();

    assert.equal(titlesOf(file)[0], 'Regulated 5 V supply');
  });

  it('should title the cover "my board" when the netlist has no title and its source is the path "/home/me/my board.kicad_sch" · REQ-DOC-s8zn', async () => {
    const file = await fileOfRegulatedSupply((netlist) => netlist.replace('(source "Regulated 5 V supply")', '(source "/home/me/my board.kicad_sch")'));

    assert.equal(titlesOf(file)[0], 'my board');
  });

  it('should read "Revision not set in the netlist" and "Date not set in the netlist" on the cover when the file of "Regulated 5 V supply" is made · REQ-DOC-863t', async () => {
    const file = await fileOfRegulatedSupply();

    const cover = linesOf(pagesOf(file)[0]!);
    assert.ok(cover.includes('Revision not set in the netlist'));
    assert.ok(cover.includes('Date not set in the netlist'));
  });

  it('should never print the word "KiCad" on any page when the file of "Regulated 5 V supply" is made · REQ-DOC-863t', async () => {
    const file = await fileOfRegulatedSupply();

    assert.deepEqual(pagesOf(file).filter((page) => /kicad/i.test(page.text)).map((page) => page.text), []);
  });

  it('should read "330 nF" then "No footprint" on the line of C1 in the parts to order when the file of "Regulated 5 V supply" is made · REQ-DOC-7bs9', async () => {
    const file = await fileOfRegulatedSupply();

    const rows = pagesTitled(file, 'Parts to order').flatMap(rowsOf);
    assert.deepEqual(rows.find((cells) => cells[1] === 'C1'), ['1', 'C1', '330 nF', 'No footprint']);
  });

  it('should still make the cover, the checks, the lists and the parts when "Regulated 5 V supply" has no title, revision, date or footprint · REQ-DOC-2wh2', async () => {
    const file = await fileOfRegulatedSupply();

    const titles = titlesOf(file);
    for (const title of ['Checks', 'Components by block', 'Parts to order']) assert.ok(titles.includes(title), `the file has no "${title}" page`);
    assert.ok(linesOf(pagesOf(file)[0]!).includes('4 components'));
    assert.deepEqual(pagesTitled(file, 'Parts to order').flatMap(rowsOf).map((cells) => cells[1]), ['B1', 'C1', 'C2', 'U1']);
  });
});
