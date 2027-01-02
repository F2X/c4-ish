import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openNetlist } from '../../src/command/project-folder.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { BOARD_LEVEL, drawingsOf, linesOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesOf, ROOT_LEVEL, titlesOf } from '../support/board-file.ts';
import { shownPage, type ShownNode } from '../support/shown-page.ts';
import { blockPanel, classOf, set, turnSimulateOn } from '../support/simulated-page.ts';

const LISTS_TITLE = 'Components by block';
const PARTS_TITLE = 'Parts to order';

const printStyleOf = (file: ShownNode) => file.findAll((node) => node.tag === 'style').map((node) => node.text).join('');
const pageStyle = () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const textsIn = (page: ShownNode) => page.findAll((node) => node.tag !== 'style').flatMap((node) => [node.textContent ?? '', ...node.children.filter((child) => typeof child === 'string')]);

const PRINTED_LINE_MM = 5.52;
const ROOM_MM = 190;

async function fileOfResistors(count: number): Promise<ShownNode> {
  const path = join(await mkdtemp(join(tmpdir(), 'c4-ish-')), 'resistors.net');
  const components = Array.from({ length: count }, (_, index) => `(comp (ref "R${index + 1}") (value "10k") (footprint "Resistor_SMD:R_0402"))`);
  await writeFile(path, `(export (version "E") (design (source "resistors") (tool "test")) (components ${components.join(' ')}) (nets))`);
  return makePdf(await shownPage(await openNetlist(path), []));
}

describe('V5 T1 · the first PDF of a board', () => {
  it('should continue the list of pages on a second page, each page listed once and in order, when the file of a netlist of 700 resistors is made · REQ-DOC-385g', async () => {
    const file = await fileOfResistors(700);

    const pages = pagesOf(file);
    const listed = pages.map((page) => page.findAll((node) => node.tag === 'li').map((node) => node.text).filter((line) => /^Page \d+ · /.test(line)));
    assert.equal(titlesOf(file)[1], 'Cover, continued');
    assert.ok(listed[0]!.length > 0 && listed[1]!.length > 0, 'the list is not on the two pages');
    assert.ok(listed[0]!.length * PRINTED_LINE_MM < ROOM_MM, `${listed[0]!.length} lines on the cover`);
    assert.deepEqual(listed.flat(), ['Page 1 · Cover', ...titlesOf(file).slice(1).map((title, index) => `Page ${index + 2} · ${title}`)]);
  });

  it('should list "The board and its outside: nothing outside the board, no page" in the pages of the cover when the file of complex_hierarchy is made · REQ-DOC-r1w2', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.ok(linesOf(pagesOf(file)[0]!).includes('The board and its outside: nothing outside the board, no page'));
    assert.ok(!titlesOf(file).includes(BOARD_LEVEL));
  });

  it('should title the page of the board level "The board and its outside › pic_programmer" when the file of pic_programmer is made · REQ-VUE-56e0', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.equal(titlesOf(file)[3], ROOT_LEVEL);
  });

  it('should lay each drawing whole on one landscape A4 page when the file of pic_programmer is made without touching the paper · REQ-VUE-q33v', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.match(printStyleOf(file), /@page \{ size: A4 landscape; margin: 0; \}/);
    assert.match(printStyleOf(file), /\.file-page \{ width: 297mm; height: 209mm; \}/);
    assert.match(await pageStyle(), /\.file-page \.drawing \{ flex: 1 1 0; min-height: 0; width: 100%; height: 100%; \}/);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    assert.ok(pagesOf(file).flatMap(drawingsOf).every((drawing) => drawing.attributes.has('viewBox')));
  });

  it('should lay the same pages on A3 when A3 is chosen before the file of pic_programmer is made · REQ-VUE-q33v', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page, 'A3');

    assert.match(printStyleOf(file), /@page \{ size: A3 landscape; margin: 0; \}/);
    assert.match(printStyleOf(file), /\.file-page \{ width: 420mm; height: 296mm; \}/);
    assert.deepEqual(titlesOf(file).slice(1), ['Checks', BOARD_LEVEL, ROOT_LEVEL, `${ROOT_LEVEL} · Links and supplies`, LISTS_TITLE, LISTS_TITLE, PARTS_TITLE]);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 0, 1, 1, 0, 0, 0, 0]);
  });

  it('should list "pic_sockets: no blocks inside, no page" in the pages of the cover when the file of pic_programmer is made · REQ-DOC-r1w2', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.ok(linesOf(pagesOf(file)[0]!).includes('pic_sockets: no blocks inside, no page'));
  });

  it('should hold the cover, "The board and its outside" and pic_programmer, one drawing per page, when the file of pic_programmer is made · REQ-VUE-vf46', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(titlesOf(file), ['JDM - COM84 PIC Programmer with 13V DC/DC converter', 'Checks', BOARD_LEVEL, ROOT_LEVEL, `${ROOT_LEVEL} · Links and supplies`, LISTS_TITLE, LISTS_TITLE, LISTS_TITLE, PARTS_TITLE, PARTS_TITLE]);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(
      pagesOf(file).slice(2, 4).map((sheet) => drawingsOf(sheet)[0]!.attributes.get('aria-label')),
      [BOARD_LEVEL, 'Blocks of pic_programmer'],
    );
  });

  it('should give the title, the revision 2, the date "05 jan 2014" and the export date on the cover when the file of pic_programmer is made · REQ-VUE-ksk5', async () => {
    const page = await openedPicProgrammer();
    const today = new Date().toLocaleDateString('en-CA');

    const file = makePdf(page);

    const cover = linesOf(pagesOf(file)[0]!);
    for (const line of ['JDM - COM84 PIC Programmer with 13V DC/DC converter', 'Revision 2', 'Date 05 jan 2014', `Exported on ${today}`]) {
      assert.ok(cover.includes(line), `the cover does not give "${line}"`);
    }
  });

  it('should give the revision 2 of the root sheet, never the revision 3 of pic_sockets, when the file of pic_programmer is made · REQ-VUE-1kz3', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(linesOf(pagesOf(file)[0]!).filter((line) => /^(Revision|Date) /.test(line)), ['Revision 2', 'Date 05 jan 2014']);
  });

  it('should give the company "KiCad", the purpose, 57 components and the list of pages on the cover when the file of pic_programmer is made with its blocks text · REQ-DOC-385g', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const cover = linesOf(pagesOf(file)[0]!);
    for (const line of [
      'Company KiCad',
      'Programs PIC chips from a PC serial port, with a 13 V DC/DC converter for VPP.',
      '57 components',
      'Page 1 · Cover',
      `Page 3 · ${BOARD_LEVEL}`,
      `Page 4 · ${ROOT_LEVEL}`,
    ]) {
      assert.ok(cover.includes(line), `the cover does not give "${line}"`);
    }
  });

  it('should have neither a company line nor a warning about it on the cover when the file of complex_hierarchy is made · REQ-DOC-385g', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    const cover = linesOf(pagesOf(file)[0]!);
    assert.ok(cover.includes('68 components'));
    assert.deepEqual(cover.filter((line) => /company/i.test(line)), []);
  });

  it('should number each page with its rank and the number of pages, from "1 / n" to "n / n", when the file of pic_programmer is made · REQ-DOC-cmff', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(
      pagesOf(file).map((sheet) => sheet.findAll((node) => classOf(node) === 'page-number').map((node) => node.text).join('')),
      ['1 / 10', '2 / 10', '3 / 10', '4 / 10', '5 / 10', '6 / 10', '7 / 10', '8 / 10', '9 / 10', '10 / 10'],
    );
  });

  it('should print no button, no panel, no selection and no 0 or 1 when "Serial port" is selected and PC-DATA-OUT is set to 1 · REQ-DOC-scnx', async () => {
    const page = await openedPicProgrammer();
    turnSimulateOn(page);
    set(page, 'PC-DATA-OUT', 1);
    blockPanel(page, 'Serial port');

    const file = makePdf(page);

    assert.deepEqual(file.findAll((node) => ['button', 'input', 'aside', 'nav'].includes(node.tag) || node.attributes.get('role') === 'button' || node.attributes.has('tabindex')), []);
    assert.deepEqual(file.findAll((node) => /(^| )(panel|is-selected|is-current-step|signal-state)( |$)/.test(classOf(node))), []);
    assert.deepEqual(textsIn(file).filter((text) => /· (0|1|unknown)\b/.test(text)), []);
  });

  it('should print on a light background when the screen is in the dark theme · REQ-DOC-ee89', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const style = await pageStyle();
    assert.equal(file.attributes.get('data-theme'), 'light');
    assert.match(style, /\[data-theme="light"\], :root \{[^}]*--bg: #fbf5ea;[^}]*--text: #24191d;[^}]*color-scheme: light;/);
    assert.match(style, /\.board-file \{[^}]*--bg: #ffffff;[^}]*background: var\(--bg\);[^}]*color: var\(--text\);/);
  });
});
