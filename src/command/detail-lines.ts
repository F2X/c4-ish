import type { Block, Component } from '../language/board.ts';
import { ASSUMPTION, holdsAssumption } from './origins.ts';

export type DetailKind = 'role' | 'component' | 'power-only-header' | 'power-only-component' | 'power' | 'inner-signals';

export interface DetailLine {
  readonly kind: DetailKind;
  readonly text: string;
  readonly origin?: string;
  readonly segments?: readonly DetailSegment[];
}

export interface DetailSegment {
  readonly text: string;
  readonly isMark?: true;
}

export const ROLE_IN_BOX = 80;

const FROM_SCHEMATIC = 'read from the schematic';
const FROM_TEXT = 'written in the blocks text';
const DRAFTED = 'drafted by the tool';

function markedRole(block: Block): DetailSegment[] {
  const parts = block.roleParts!.flatMap(({ text, isAssumed }): DetailSegment[] => [{ text: ` ${text}` }, ...(isAssumed ? [{ text: ' ' }, { text: ASSUMPTION, isMark: true } as const] : [])]);
  return [{ text: 'Role:' }, ...parts, ...(block.isRoleToReread ? [{ text: ' · 🔁 To re-read' }] : [])];
}

const componentText = (component: Component) => `${component.reference} · ${component.value}${component.isNew ? ' · 🆕 New' : ''}${component.formerValue === undefined ? '' : ` · ✏️ Changed in the netlist: ${component.formerValue} → ${component.value}`}`;

export function detailLinesOf(block: Block, showsOrigin: boolean): DetailLine[] {
  const isFromText = block.isProposed !== undefined;
  const memberOrigin = block.isProposed ? DRAFTED : isFromText ? FROM_TEXT : FROM_SCHEMATIC;
  const powerOnly = new Set(block.powerOnly.map((component) => component.reference));
  const lines: DetailLine[] = [];
  const add = (kind: DetailKind, text: string, origin: string, segments?: readonly DetailSegment[]) => lines.push({ kind, text, ...(segments ? { segments } : {}), ...(showsOrigin ? { origin } : {}) });
  if (block.role !== undefined && block.role.length > ROLE_IN_BOX) {
    const segments = holdsAssumption(block) ? markedRole(block) : undefined;
    add('role', segments?.map((segment) => segment.text).join('') ?? `Role: ${block.role}${block.isRoleToReread ? ' · 🔁 To re-read' : ''}`, FROM_TEXT, segments);
  }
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
