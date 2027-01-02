import assert from 'node:assert/strict';
import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { serveProject } from '../../src/command/server.ts';
import { buttonNamed, linesOf, makePdf, pagesOf, pagesTitled, rowsOf, savedCsv } from '../support/board-file.ts';
import { changeFootprint, changeValue, copyFixture, mirror, moveSideways, removeSymbol, setRevision } from '../support/kicad-edit.ts';
import { servedPage, type ShownNode, until } from '../support/shown-page.ts';

const QUESTION = 'Was the PDF saved?';
const ECC83 = 'ecc83-pp';
const SHEET = 'ecc83-pp.kicad_sch';
const AXIAL = 'Capacitor_THT:C_Axial_L12.0mm_D6.5mm_P20.00mm_Horizontal';

const copiedEcc83 = () => copyFixture('ecc83');

const asks = (page: ShownNode) => page.findAll((node) => node.tag === 'p' && node.text === QUESTION).length > 0;

async function visit<Result>(folder: string, project: string, today: string, use: (page: ShownNode) => Result | Promise<Result>): Promise<Result> {
  const served = await serveProject(folder, project, 0);
  try {
    return await use(await servedPage(served.url, { today: `${today}T12:00:00` }));
  } finally {
    await served.close();
  }
}

const madeFile = (folder: string, project: string, today: string, answer?: 'Yes' | 'No') =>
  visit(folder, project, today, async (page) => {
    const file = makePdf(page);
    const cover = linesOf(pagesOf(file)[0]!);
    const checks = pagesTitled(file, 'Checks').flatMap(rowsOf).map(([, point]) => point!);
    const isAsked = asks(page);
    if (answer !== undefined) {
      buttonNamed(page, answer).click();
      await until(() => !asks(page), `the question stays after "${answer}"`);
    }
    return { isAsked, checks, changes: cover.filter((line) => line.startsWith('Changed since')) };
  });

const since = (date: string) => `Changed since the file of ${date}, revision still 0.1`;

async function changesAfter(edit: (folder: string) => Promise<void>) {
  const folder = await copiedEcc83();
  await madeFile(folder, ECC83, '2027-01-01', 'Yes');
  await edit(folder);
  return madeFile(folder, ECC83, '2027-03-15');
}

describe('V5 T12 · changed since', () => {
  for (const [state, source] of [['empty', ''], ['left with a git conflict', '<<<<<<< HEAD\n{"revision": "0.1"}\n'], ['without its content', '{"revision": "0.1"}']]) {
    it(`should open the board, name the file in a check and ask nothing when the first file of ecc83-pp is ${state} · REQ-DOC-jx94`, async () => {
      const folder = await copiedEcc83();
      await madeFile(folder, ECC83, '2027-01-01', 'Yes');
      const name = (await readdir(join(folder, '.c4-ish'))).find((file) => file.includes('first-file'))!;
      await writeFile(join(folder, '.c4-ish', name), source!);

      const { isAsked, changes, checks } = await madeFile(folder, ECC83, '2027-03-15');

      assert.deepEqual(changes, []);
      assert.equal(isAsked, false);
      assert.ok(checks.includes(`First file not read: .c4-ish/${name} is damaged, nothing is compared with it`), checks.join('\n'));
    });
  }

  it('should read "Changed since the file of" with the date of the first file, then "revision still 0.1", when only the footprint of C2 changed in ecc83-pp · REQ-DOC-jx94', async () => {
    const edit = (folder: string) => changeFootprint(folder, SHEET, 'C2', AXIAL);

    const { changes } = await changesAfter(edit);

    assert.deepEqual(changes, [since('2027-01-01')]);
  });

  it('should say so when only pins 1 and 2 of P4 are swapped in ecc83-pp · REQ-DOC-jx94', async () => {
    const edit = (folder: string) => mirror(folder, SHEET, 'P4');

    const { changes } = await changesAfter(edit);

    assert.deepEqual(changes, [since('2027-01-01')]);
  });

  it('should say so when only the value of P5 went from MOUNTING_HOLE to CONN_1 in ecc83-pp · REQ-DOC-jx94', async () => {
    const edit = (folder: string) => changeValue(folder, SHEET, 'P5', 'CONN_1');

    const { changes } = await changesAfter(edit);

    assert.deepEqual(changes, [since('2027-01-01')]);
  });

  it('should say so when a component was removed from ecc83-pp · REQ-DOC-jx94', async () => {
    const edit = (folder: string) => removeSymbol(folder, SHEET, 'P5');

    const { changes } = await changesAfter(edit);

    assert.deepEqual(changes, [since('2027-01-01')]);
  });

  it('should say nothing when R1 only moved on the drawing of ecc83-pp · REQ-DOC-jx94', async () => {
    const edit = (folder: string) => moveSideways(folder, SHEET, 'R1', 2.54, [[157.48, 81.28], [157.48, 88.9]]);

    const { changes, isAsked } = await changesAfter(edit);

    assert.equal(isAsked, false, 'no first file was kept');
    assert.deepEqual(changes, []);
  });

  it('should say nothing on the first file made at a revision, and on the first one after the revision changed · REQ-DOC-jx94', async () => {
    const folder = await copiedEcc83();

    const first = await madeFile(folder, ECC83, '2027-01-01', 'Yes');
    await setRevision(folder, SHEET, '0.2');
    await changeFootprint(folder, SHEET, 'C2', AXIAL);
    const afterRevision = await madeFile(folder, ECC83, '2027-03-15', 'Yes');

    assert.deepEqual([first.changes, afterRevision.changes], [[], []]);
    assert.deepEqual([first.isAsked, afterRevision.isAsked], [true, true]);
  });

  it('should compare complex_hierarchy, which has no revision, with the first file made without one · REQ-DOC-jx94', async () => {
    const folder = await copyFixture('complex_hierarchy');
    await madeFile(folder, 'complex_hierarchy', '2027-01-01', 'Yes');
    await changeValue(folder, 'ampli_ht.kicad_sch', 'C201', '1nF');

    const { changes } = await madeFile(folder, 'complex_hierarchy', '2027-03-15');

    assert.deepEqual(changes, ['Changed since the file of 2027-01-01, still with no revision']);
  });

  it('should keep the Tuesday file as the reference when only the CSV was saved on Monday · REQ-DOC-k0b0', async () => {
    const folder = await copiedEcc83();
    const askedOnMonday = await visit(folder, ECC83, '2027-01-04', (page) => {
      savedCsv(page);
      return asks(page);
    });
    await madeFile(folder, ECC83, '2027-01-05', 'Yes');
    await changeFootprint(folder, SHEET, 'C2', AXIAL);

    const { changes } = await madeFile(folder, ECC83, '2027-01-06');

    assert.equal(askedOnMonday, false);
    assert.deepEqual(changes, [since('2027-01-05')]);
  });

  it('should keep no reference when the user answers that the PDF was not saved · REQ-DOC-k0b0', async () => {
    const folder = await copiedEcc83();
    await madeFile(folder, ECC83, '2027-01-01', 'No');
    await changeFootprint(folder, SHEET, 'C2', AXIAL);

    const { changes, isAsked } = await madeFile(folder, ECC83, '2027-03-15');

    assert.equal(isAsked, true);
    assert.deepEqual(changes, []);
  });
});
