import type { Block, Component } from '../language/board.ts';

export type DetailKind = 'role' | 'shared-file' | 'component' | 'power-only-header' | 'power-only-component' | 'power' | 'inner-signals' | 'flag' | 'note';

export interface DetailLine {
  readonly kind: DetailKind;
  readonly text: string;
  readonly origin: string;
}

const FROM_SCHEMATIC = 'read from the schematic';
const FROM_TEXT = 'written in the blocks text';
const DRAFTED = 'drafted by the tool';

const componentText = (component: Component) => `${component.reference} · ${component.value}${component.isNew ? ' · 🆕 New' : ''}`;

export function detailLinesOf(block: Block): DetailLine[] {
  const isFromText = block.isProposed !== undefined;
  const memberOrigin = block.isProposed ? DRAFTED : isFromText ? FROM_TEXT : FROM_SCHEMATIC;
  const powerOnly = new Set(block.powerOnly.map((component) => component.reference));
  const lines: DetailLine[] = [];
  if (block.role !== undefined) lines.push({ kind: 'role', text: `Role: ${block.role}${block.isRoleToReread ? ' · 🔁 To re-read' : ''}`, origin: FROM_TEXT });
  if (block.sharedFile) lines.push({ kind: 'shared-file', text: `♻️ Shared file: ${block.sharedFile.name}, also used by ${block.sharedFile.otherBlocks.join(', ')}`, origin: FROM_SCHEMATIC });
  for (const component of block.components.filter(({ reference }) => !powerOnly.has(reference))) lines.push({ kind: 'component', text: componentText(component), origin: memberOrigin });
  if (powerOnly.size > 0) {
    lines.push({ kind: 'power-only-header', text: `Power only (${powerOnly.size})`, origin: memberOrigin });
    for (const component of block.components.filter(({ reference }) => powerOnly.has(reference))) lines.push({ kind: 'power-only-component', text: componentText(component), origin: memberOrigin });
  }
  const power = [...new Set([...block.powerNets, ...block.groundNets])];
  if (power.length > 0) lines.push({ kind: 'power', text: `Power nets: ${power.join(', ')}`, origin: FROM_SCHEMATIC });
  if (block.innerSignals.length > 0) lines.push({ kind: 'inner-signals', text: `Inner signals: ${block.innerSignals.join(', ')}`, origin: FROM_SCHEMATIC });
  for (const flag of block.flags) lines.push({ kind: 'flag', text: `${flag.isInformation ? 'ℹ️' : '⚠️'} ${flag.text}`, origin: FROM_SCHEMATIC });
  for (const note of block.notes) lines.push({ kind: 'note', text: `📝 Note: ${note}`, origin: FROM_SCHEMATIC });
  return lines;
}
