import type { Block, Component } from '../language/board.ts';

export type DetailKind = 'role' | 'component' | 'power-only-header' | 'power-only-component' | 'power' | 'inner-signals';

export interface DetailLine {
  readonly kind: DetailKind;
  readonly text: string;
  readonly origin?: string;
}

export const ROLE_IN_BOX = 80;

const FROM_SCHEMATIC = 'read from the schematic';
const FROM_TEXT = 'written in the blocks text';
const DRAFTED = 'drafted by the tool';

const componentText = (component: Component) => `${component.reference} · ${component.value}${component.isNew ? ' · 🆕 New' : ''}${component.formerValue === undefined ? '' : ` · ✏️ Changed in the netlist: ${component.formerValue} → ${component.value}`}`;

export function detailLinesOf(block: Block, showsOrigin: boolean): DetailLine[] {
  const isFromText = block.isProposed !== undefined;
  const memberOrigin = block.isProposed ? DRAFTED : isFromText ? FROM_TEXT : FROM_SCHEMATIC;
  const powerOnly = new Set(block.powerOnly.map((component) => component.reference));
  const lines: DetailLine[] = [];
  const add = (kind: DetailKind, text: string, origin: string) => lines.push({ kind, text, ...(showsOrigin ? { origin } : {}) });
  if (block.role !== undefined && block.role.length > ROLE_IN_BOX) add('role', `Role: ${block.role}${block.isRoleToReread ? ' · 🔁 To re-read' : ''}`, FROM_TEXT);
  for (const component of block.components.filter(({ reference }) => !powerOnly.has(reference))) add('component', componentText(component), memberOrigin);
  if (powerOnly.size > 0) {
    add('power-only-header', `Power only (${powerOnly.size})`, memberOrigin);
    for (const component of block.components.filter(({ reference }) => powerOnly.has(reference))) add('power-only-component', componentText(component), memberOrigin);
  }
  const power = [...new Set([...block.powerNets, ...block.groundNets])];
  if (power.length > 0) add('power', `Power nets: ${power.join(', ')}`, FROM_SCHEMATIC);
  if (block.innerSignals.length > 0) add('inner-signals', `Inner signals: ${block.innerSignals.join(', ')}`, FROM_SCHEMATIC);
  return lines;
}
