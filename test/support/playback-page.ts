import assert from 'node:assert/strict';
import { classOf, drawnSignals, labelOf, picProgrammer, simulating, sondeXilinx, stateIn } from './simulated-page.ts';
import { holdTime, type ShownNode } from './shown-page.ts';

export const J1 = 'J1 · DB25MALE';

const DRAWN_OF_THE_PATH = ['R6.1 – U1.1', 'C3.1 – R2.2 – R14.2 – U1.3 – U2.2', 'TD0-DONE', 'R4.1 – U2.3'];

export const SIX_AT_0 = ['0 (set)', ...Array<string>(5).fill('0 (deduced)')];

export const ALL_AT_0 = [[], '', SIX_AT_0];

export const shown = (page: ShownNode) => [marked(page), stepText(page), sixStates(page)];

export async function held(opened: Promise<ShownNode>): Promise<ShownNode> {
  const page = await simulating(opened);
  holdTime(page);
  return page;
}

export const heldSonde = () => held(sondeXilinx());
export const heldProgrammer = () => held(picProgrammer());

export function buttonNamed(page: ShownNode, name: string): ShownNode {
  const [button] = page.findAll((node) => node.tag === 'button' && node.text === name);
  assert.ok(button, `no "${name}" button is shown`);
  return button;
}

export function press(page: ShownNode, name: string): void {
  const button = buttonNamed(page, name);
  assert.equal(button.disabled, false, `"${name}" is disabled`);
  button.click();
}

export const play = (page: ShownNode) => press(page, 'Play');

export const stepText = (page: ShownNode) => page.findAll((node) => node.attributes.get('role') === 'status').map((node) => node.text).join('');

export const marked = (page: ShownNode) =>
  page
    .findAll((node) => classOf(node).split(' ').includes('is-current-step'))
    .map((node) => labelOf(node).split(labelOf(node).startsWith('Link ') ? ':' : labelOf(node).startsWith('Signal ') ? ' · ' : '\n')[0]!);

export function sixStates(page: ShownNode): string[] {
  const drawn = drawnSignals(page);
  const onDrawing = DRAWN_OF_THE_PATH.map((name) => [...new Set(drawn.filter((signal) => signal.startsWith(`${name} · `)))].map((signal) => signal.slice(name.length + 3)).join(' | '));
  return [stateIn(page, J1, 'TD0-PROG-D4'), ...onDrawing, stateIn(page, J1, 'DONE-SELECT*')];
}
