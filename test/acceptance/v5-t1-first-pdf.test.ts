import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { printCount, type ShownNode, shownPage } from '../support/shown-page.ts';
import { blockPanel, classOf, set, turnSimulateOn } from '../support/simulated-page.ts';

const BOARD_LEVEL = 'The board and its outside';
const ROOT_LEVEL = 'The board and its outside › pic_programmer';

async function openedPicProgrammer(): Promise<ShownNode> {
  const board = await openProject(await copyFixture('pic_programmer'), 'pic_programmer', LIVING_DOC_PIC_PROGRAMMER_TEXT);
  return shownPage(board, [board.root.title]);
}

async function openedComplexHierarchy(): Promise<ShownNode> {
  const board = await openProject(await copyFixture('complex_hierarchy'), 'complex_hierarchy');
  return shownPage(board, []);
}

function buttonNamed(page: ShownNode, name: string): ShownNode {
  const [button] = page.findAll((node) => node.tag === 'button' && node.text === name);
  assert.ok(button, `no "${name}" button is shown`);
  return button;
}

function choosePaper(page: ShownNode, paper: string): void {
  const [label] = page.findAll((node) => node.tag === 'label' && node.text.trim() === paper);
  assert.ok(label, `no "${paper}" choice is shown`);
  const [radio] = label.findAll((node) => node.tag === 'input');
  Object.assign(radio!, { checked: true });
  radio!.fire('change');
}

function makePdf(page: ShownNode, paper?: string): ShownNode {
  buttonNamed(page, 'Board file').click();
  if (paper !== undefined) choosePaper(page, paper);
  buttonNamed(page, 'Make the PDF').click();
  assert.equal(printCount(page), 1, 'the print window is not opened');
  const [file] = page.findAll((node) => classOf(node) === 'board-file');
  assert.ok(file, 'no page to print is built');
  return file;
}

const pagesOf = (file: ShownNode) => file.findAll((node) => classOf(node) === 'file-page');
const titlesOf = (file: ShownNode) => pagesOf(file).map((page) => page.findAll((node) => node.tag === 'h1').map((node) => node.text).join(''));
const drawingsOf = (page: ShownNode) => page.findAll((node) => classOf(node) === 'drawing');
const linesOf = (page: ShownNode) => page.findAll((node) => node.tag === 'p' || node.tag === 'li' || node.tag === 'h1').map((node) => node.text);
const printStyleOf = (file: ShownNode) => file.findAll((node) => node.tag === 'style').map((node) => node.text).join('');
const pageStyle = () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const textsIn = (page: ShownNode) => page.findAll((node) => node.tag !== 'style').flatMap((node) => [node.textContent ?? '', ...node.children.filter((child) => typeof child === 'string')]);

describe('V5 T1 · the first PDF of a board', () => {
  it('should list "The board and its outside: nothing outside the board, no page" in the pages of the cover when the file of complex_hierarchy is made · REQ-DOC-r1w2', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.ok(linesOf(pagesOf(file)[0]!).includes('The board and its outside: nothing outside the board, no page'));
    assert.ok(!titlesOf(file).includes(BOARD_LEVEL));
  });

  it('should title the page of the board level "The board and its outside › pic_programmer" when the file of pic_programmer is made · REQ-VUE-56e0', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.equal(titlesOf(file)[2], ROOT_LEVEL);
  });

  it('should lay each drawing whole on one landscape A4 page when the file of pic_programmer is made without touching the paper · REQ-VUE-q33v', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.match(printStyleOf(file), /@page \{ size: A4 landscape; margin: 0; \}/);
    assert.match(printStyleOf(file), /\.file-page \{ width: 297mm; height: 209mm; \}/);
    assert.match(await pageStyle(), /\.file-page \.drawing \{ flex: 1 1 0; min-height: 0; width: 100%; height: 100%; \}/);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 1, 1]);
    assert.ok(pagesOf(file).flatMap(drawingsOf).every((drawing) => drawing.attributes.has('viewBox')));
  });

  it('should lay the same pages on A3 when A3 is chosen before the file of pic_programmer is made · REQ-VUE-q33v', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page, 'A3');

    assert.match(printStyleOf(file), /@page \{ size: A3 landscape; margin: 0; \}/);
    assert.match(printStyleOf(file), /\.file-page \{ width: 420mm; height: 296mm; \}/);
    assert.deepEqual(titlesOf(file).slice(1), [BOARD_LEVEL, ROOT_LEVEL]);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 1, 1]);
  });

  it('should list "pic_sockets: no blocks inside, no page" in the pages of the cover when the file of pic_programmer is made · REQ-DOC-r1w2', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.ok(linesOf(pagesOf(file)[0]!).includes('pic_sockets: no blocks inside, no page'));
  });

  it('should hold the cover, "The board and its outside" and pic_programmer, one drawing per page, when the file of pic_programmer is made · REQ-VUE-vf46', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(titlesOf(file), ['JDM - COM84 PIC Programmer with 13V DC/DC converter', BOARD_LEVEL, ROOT_LEVEL]);
    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 1, 1]);
    assert.deepEqual(
      pagesOf(file).slice(1).map((sheet) => drawingsOf(sheet)[0]!.attributes.get('aria-label')),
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

    const lines = pagesOf(file).flatMap(linesOf);
    assert.ok(lines.includes('Revision 2'));
    assert.deepEqual(lines.filter((line) => /Revision 3|22 Mar 2015/.test(line)), []);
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
      `Page 2 · ${BOARD_LEVEL}`,
      `Page 3 · ${ROOT_LEVEL}`,
    ]) {
      assert.ok(cover.includes(line), `the cover does not give "${line}"`);
    }
  });

  it('should have neither a company line nor a warning about it on the cover when the file of complex_hierarchy is made · REQ-DOC-385g', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    const cover = linesOf(pagesOf(file)[0]!);
    assert.ok(cover.includes('68 components'));
    assert.deepEqual(cover.filter((line) => /company|not set|⚠/i.test(line)), []);
  });

  it('should number the pages "1 / 4", "2 / 4", "3 / 4" and "4 / 4" when the file of pic_programmer is made · REQ-DOC-cmff', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(
      pagesOf(file).map((sheet) => sheet.findAll((node) => classOf(node) === 'page-number').map((node) => node.text).join('')),
      ['1 / 3', '2 / 3', '3 / 3'],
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
    assert.match(style, /\[data-theme="light"\], :root \{[^}]*--bg: #fafaf9;[^}]*--text: #1c1917;[^}]*color-scheme: light;/);
    assert.match(style, /\.board-file \{[^}]*--bg: #ffffff;[^}]*background: var\(--bg\);[^}]*color: var\(--text\);/);
  });
});
