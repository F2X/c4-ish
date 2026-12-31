import assert from 'node:assert/strict';
import { openProject } from '../../src/command/project-folder.ts';
import { changeValueOfEveryUnit, copyFixture } from './kicad-edit.ts';
import { type ShownNode, shownPage } from './shown-page.ts';

interface Opening {
  readonly u2?: string;
  readonly blocksText?: string;
}

export async function picProgrammer({ u2, blocksText }: Opening = {}): Promise<ShownNode> {
  const folder = await copyFixture('pic_programmer');
  if (u2 !== undefined) await changeValueOfEveryUnit(folder, 'pic_programmer.kicad_sch', u2, '74HC125');
  const board = await openProject(folder, 'pic_programmer', blocksText);
  return shownPage(board, [board.root.title]);
}

export async function sondeXilinx(blocksText?: string): Promise<ShownNode> {
  const board = await openProject(await copyFixture('sonde_xilinx'), 'sonde xilinx', blocksText);
  return shownPage(board, [board.root.title]);
}

export const classOf = (node: ShownNode) => node.attributes.get('class') ?? node.className;
export const labelOf = (node: ShownNode) => node.attributes.get('aria-label') ?? '';

export function turnSimulateOn(page: ShownNode): void {
  const [label] = page.findAll((node) => node.tag === 'label' && node.text.trim() === 'Simulate');
  assert.ok(label, 'no "Simulate" switch is shown');
  const [box] = label.findAll((node) => node.tag === 'input');
  Object.assign(box!, { checked: true });
  box!.fire('change');
}

export async function simulating(page: Promise<ShownNode>): Promise<ShownNode> {
  const shown = await page;
  turnSimulateOn(shown);
  return shown;
}

type Wanted = string | { readonly pins: string };

const rowOf = (page: ShownNode, wanted: Wanted) =>
  page.findAll((node) => node.tag === 'tr').find((row) =>
    typeof wanted === 'string'
      ? row.findAll((node) => classOf(node) === 'signal-name').some((name) => name.text === wanted)
      : row.findAll((node) => node.tag === 'td').some((cell) => cell.text === wanted.pins),
  );

export function detailsOf(page: ShownNode, wanted: Wanted): ShownNode {
  const links = () => page.findAll((node) => /^(Link|Signal) /.test(labelOf(node)));
  for (const label of links().map(labelOf)) {
    if (rowOf(page, wanted)) break;
    links().find((node) => labelOf(node) === label)!.click();
  }
  const row = rowOf(page, wanted);
  assert.ok(row, `no details give ${JSON.stringify(wanted)}`);
  return row;
}

export const stateOf = (page: ShownNode, wanted: Wanted) =>
  detailsOf(page, wanted).findAll((node) => classOf(node) === 'signal-state').map((cell) => cell.text).join('');

export function set(page: ShownNode, name: string, value: 0 | 1): void {
  const [button] = detailsOf(page, name).findAll((node) => node.tag === 'button' && labelOf(node) === `Set ${name} to ${value}`);
  assert.ok(button, `no button sets ${name} to ${value}`);
  button.click();
}
