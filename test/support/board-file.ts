import assert from 'node:assert/strict';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture } from './kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from './living-doc-text.ts';
import { printCount, type ShownNode, shownPage } from './shown-page.ts';
import { classOf } from './simulated-page.ts';

export const BOARD_LEVEL = 'The board and its outside';
export const ROOT_LEVEL = 'The board and its outside › pic_programmer';

export async function openedPicProgrammer(): Promise<ShownNode> {
  const board = await openProject(await copyFixture('pic_programmer'), 'pic_programmer', LIVING_DOC_PIC_PROGRAMMER_TEXT);
  return shownPage(board, [board.root.title]);
}

export async function openedComplexHierarchy(): Promise<ShownNode> {
  const board = await openProject(await copyFixture('complex_hierarchy'), 'complex_hierarchy');
  return shownPage(board, []);
}

export function buttonNamed(page: ShownNode, name: string): ShownNode {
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

export function makePdf(page: ShownNode, paper?: string): ShownNode {
  buttonNamed(page, 'Board file').click();
  if (paper !== undefined) choosePaper(page, paper);
  buttonNamed(page, 'Make the PDF').click();
  assert.equal(printCount(page), 1, 'the print window is not opened');
  const [file] = page.findAll((node) => classOf(node) === 'board-file');
  assert.ok(file, 'no page to print is built');
  return file;
}

export const pagesOf = (file: ShownNode) => file.findAll((node) => classOf(node) === 'file-page');
export const titlesOf = (file: ShownNode) => pagesOf(file).map((page) => page.findAll((node) => node.tag === 'h1').map((node) => node.text).join(''));
export const drawingsOf = (page: ShownNode) => page.findAll((node) => classOf(node) === 'drawing');
export const linesOf = (page: ShownNode) => page.findAll((node) => node.tag === 'p' || node.tag === 'li' || node.tag === 'h1').map((node) => node.text);

export const pagesTitled = (file: ShownNode, title: string) => pagesOf(file).filter((page) => page.findAll((node) => node.tag === 'h1').map((node) => node.text).join('') === title);
export const rowsOf = (node: ShownNode) => node.findAll((child) => child.tag === 'tr').map((row) => row.findAll((cell) => cell.tag === 'td').map((cell) => cell.text)).filter((cells) => cells.length > 0);
