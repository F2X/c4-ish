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

function switchSimulate(page: ShownNode, checked: boolean): void {
  const [label] = page.findAll((node) => node.tag === 'label' && node.text.trim() === 'Simulate');
  assert.ok(label, 'no "Simulate" switch is shown');
  const [box] = label.findAll((node) => node.tag === 'input');
  Object.assign(box!, { checked });
  box!.fire('change');
}

export const turnSimulateOn = (page: ShownNode) => switchSimulate(page, true);

export const turnSimulateOff = (page: ShownNode) => switchSimulate(page, false);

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

const textsOf = (row: ShownNode, className: string) => row.findAll((node) => classOf(node) === className).map((node) => node.text).join('');

export const stateAndReason = (row: ShownNode) => [textsOf(row, 'signal-state'), textsOf(row, 'signal-reason')];

export function set(page: ShownNode, name: string, value: 0 | 1): void {
  const [button] = detailsOf(page, name).findAll((node) => node.tag === 'button' && labelOf(node) === `Set ${name} to ${value}`);
  assert.ok(button, `no button sets ${name} to ${value}`);
  button.click();
}

const blockNode = (page: ShownNode, name: string) => {
  const found = page.findAll((node) => node.tag === 'g' && [name, `Open ${name}`, `Details of ${name}`].includes(labelOf(node)))[0];
  assert.ok(found, `no block ${name} is drawn`);
  return found;
};

export function tooltipOf(page: ShownNode, name: string): string {
  blockNode(page, name).fire('focus');
  return page.findAll((node) => node.className === 'block-popover').at(-1)!.text;
}

export const isTooltipOpen = (page: ShownNode) => page.findAll((node) => node.className === 'block-popover').some((node) => node.matches(':popover-open'));

export function hover(page: ShownNode, name: string): void {
  blockNode(page, name).fire('mouseenter');
}

export function leave(page: ShownNode, name: string): void {
  blockNode(page, name).fire('mouseleave');
}

export function openLevel(page: ShownNode, name: string): void {
  blockNode(page, name).click();
}

export function goUp(page: ShownNode): void {
  const [up] = page.findAll((node) => node.tag === 'button' && node.className === 'up');
  assert.ok(up, 'no "Up" button is shown');
  up.click();
}

const panelTitled = (page: ShownNode, title: string) =>
  page.findAll((node) => node.tag === 'section' && node.findAll((child) => child.tag === 'h2' && child.text === title).length > 0)[0];

export function blockPanel(page: ShownNode, name: string): ShownNode {
  if (!panelTitled(page, name)) blockNode(page, name).click();
  const panel = panelTitled(page, name);
  assert.ok(panel, `no panel gives the details of ${name}`);
  return panel;
}

export const namesIn = (panel: ShownNode) => panel.findAll((node) => classOf(node) === 'signal-name').map((node) => node.text);

export function rowIn(panel: ShownNode, name: string): ShownNode {
  const row = panel.findAll((node) => node.tag === 'tr').find((candidate) => namesIn(candidate).includes(name));
  assert.ok(row, `the panel does not give ${name}`);
  return row;
}

export const stateIn = (page: ShownNode, block: string, name: string) =>
  rowIn(blockPanel(page, block), name).findAll((node) => classOf(node) === 'signal-state').map((cell) => cell.text).join('');

export const buttonsIn = (page: ShownNode, block: string, name: string) => rowIn(blockPanel(page, block), name).findAll((node) => node.tag === 'button').map(labelOf);

export function setIn(page: ShownNode, block: string, name: string, value: 0 | 1): void {
  const [button] = rowIn(blockPanel(page, block), name).findAll((node) => node.tag === 'button' && labelOf(node) === `Set ${name} to ${value}`);
  assert.ok(button, `no button sets ${name} to ${value} in ${block}`);
  button.click();
}

export const drawnSignals = (page: ShownNode) => page.findAll((node) => /(^| )(link-names|is-shared)( |$)/.test(classOf(node))).map((node) => node.text);

const WIDEST_CHARACTER = 6;
const LINE_HEIGHT = 13;

export function touchingSharedLabels(page: ShownNode): string[] {
  const labels = page
    .findAll((node) => classOf(node).includes('is-shared'))
    .map((node) => ({ text: node.text, x: Number(node.attributes.get('x')), y: Number(node.attributes.get('y')) }));
  return labels.flatMap((first, index) =>
    labels
      .slice(index + 1)
      .filter((second) => Math.abs(first.y - second.y) < LINE_HEIGHT && Math.abs(first.x - second.x) < ((first.text.length + second.text.length) * WIDEST_CHARACTER) / 2)
      .map((second) => `${first.text} | ${second.text}`),
  );
}

export function signalsOnLink(page: ShownNode, first: string, second: string): string[] {
  const link = page.findAll((node) => labelOf(node).startsWith(`Link ${first} – ${second}:`) || labelOf(node).startsWith(`Link ${second} – ${first}:`))[0];
  assert.ok(link, `no link between ${first} and ${second} is drawn`);
  return drawnSignals(link);
}

export function exchangedBetween(page: ShownNode, between: string): string {
  const row = page.findAll((node) => node.tag === 'tr').find((candidate) => candidate.findAll((node) => node.tag === 'td')[0]?.text === between);
  assert.ok(row, `no row of the exchanges table gives ${between}`);
  return row.findAll((node) => node.tag === 'td')[1]!.text;
}
