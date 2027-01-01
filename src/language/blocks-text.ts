import type { Board } from './board.ts';

export interface RolePart {
  readonly text: string;
  readonly isAssumed: boolean;
}

export interface TextBlock {
  readonly name: string;
  readonly isProposed: boolean;
  readonly references: readonly string[];
  readonly supplies: readonly SupplyLine[];
  readonly roleParts?: readonly RolePart[];
  readonly category?: CategoryLine;
  readonly connectors: readonly Connector[];
  readonly outsides: readonly OutsideName[];
}

export interface OutsideName {
  readonly reference: string;
  readonly name: string;
  readonly isAssumed: boolean;
  readonly line: number;
}

export interface Connector {
  readonly reference: string;
  readonly direction: 'in' | 'out' | 'both';
  readonly isAssumed: boolean;
}

export interface SupplyLine {
  readonly net: string;
  readonly isAssumed: boolean;
}

export type ExplainedColumn = 'in' | 'makes' | 'out';

export interface Explanation {
  readonly text: string;
  readonly isAssumed: boolean;
}

export type Explanations = Readonly<Partial<Record<ExplainedColumn, Explanation>>>;

export interface PowerLine {
  readonly net: string;
  readonly isAssumed: boolean;
  readonly line: number;
}

export interface CategoryLine {
  readonly name: string;
  readonly isAssumed: boolean;
}

export interface FeedbackLine {
  readonly net: string;
  readonly isAssumed: boolean;
}

export interface ChipLine {
  readonly reference: string;
  readonly chip: string;
  readonly line: number;
}

export interface Purpose {
  readonly sentence: string;
  readonly isAssumed: boolean;
}

export interface BlocksText {
  readonly powerLines: readonly PowerLine[];
  readonly feedbackLines: readonly FeedbackLine[];
  readonly chipLines: readonly ChipLine[];
  readonly purpose?: Purpose;
  readonly explanations?: Explanations;
  readonly blocks: readonly TextBlock[];
  readonly warnings: readonly string[];
}

export const TO_PLACE = 'To place';
export const ASSUMPTION = '? assumption';
const FORMER_NAMES: Readonly<Record<string, string>> = { Ungrouped: TO_PLACE };

const BLOCK_LINE = /^block\s+"([^"]+)"\s*(.*)$/;
const SUPPLIES_LINE = /^supplies\s+(.+)$/;
const POWER_LINE = /^power\s+(\S+)$/;
const FEEDBACK_LINE = /^feedback\s+(\S+)$/;
const ROLE_LINE = /^role\s+(.+)$/;
const PURPOSE_LINE = /^purpose(?:\s+(.*))?$/;
const EXPLAIN_LINE = /^explain\s+(in|makes|out)\s+"([^"]*)"$/;
const CATEGORY_WORDS = ['power', 'signal', 'drive', 'interface'];
const CATEGORY_LINE = /^category\s+(\S+)$/;
const CONNECTOR_LINE = /^connector\s+(\S+)\s+(in|out|both)$/;
const ANY_CONNECTOR_LINE = /^connector\s+(\S+)\s+(\S+)$/;
const DIRECTION_WORDS = ['in', 'out', 'both'];
const OUTSIDE_LINE = /^outside\s+(\S+)\s+"([^"]*)"$/;
const CHIP_LINE = /^chip\s+(\S+)\s+(\S+)$/;
const REFERENCE = /^[^\s"]*[\d?]$/;
const ASSUMPTION_MARK = /^\?\s+/;
const LINES_TAKING_THE_MARK = [ROLE_LINE, SUPPLIES_LINE, PURPOSE_LINE, ANY_CONNECTOR_LINE, OUTSIDE_LINE, FEEDBACK_LINE, CATEGORY_LINE, POWER_LINE, EXPLAIN_LINE];

const looksLikeBlockLine = (raw: string, line: string) => /^block\b/i.test(line) || line.includes('"') || !/^\s/.test(raw);

export function readBlocksText(text: string): BlocksText {
  const blocks: { name: string; isProposed: boolean; references: string[]; supplies: SupplyLine[]; roleParts?: RolePart[]; category?: CategoryLine; connectors: Connector[]; outsides: OutsideName[] }[] = [];
  const warnings: string[] = [];
  const powerLines: PowerLine[] = [];
  const feedbackLines: FeedbackLine[] = [];
  const chipLines: ChipLine[] = [];
  let current: (typeof blocks)[number] | undefined;
  let purpose: Purpose | undefined;
  const explanations: Partial<Record<ExplainedColumn, Explanation>> = {};
  const directed = new Set<string>();
  const named = new Set<string>();
  text.split('\n').forEach((raw, index) => {
    const written = raw.trim();
    const isAssumed = ASSUMPTION_MARK.test(written);
    const line = written.replace(ASSUMPTION_MARK, '');
    if (line === '' || line.startsWith('#')) return;
    const unreadable = (part: string) => warnings.push(`Unreadable line ${index + 1}: ${part}`);
    const match = BLOCK_LINE.exec(line);
    const supplied = SUPPLIES_LINE.exec(line)?.[1];
    const role = ROLE_LINE.exec(line)?.[1];
    const words = line.split(/\s+/);
    const purposeLine = PURPOSE_LINE.exec(line)?.[1]?.trim() ?? (PURPOSE_LINE.test(line) ? '' : undefined);
    const connector = CONNECTOR_LINE.exec(line);
    const explain = EXPLAIN_LINE.exec(line);
    const category = CATEGORY_LINE.exec(line)?.[1];
    const outside = OUTSIDE_LINE.exec(line);
    const powered = POWER_LINE.exec(line)?.[1];
    const feedback = FEEDBACK_LINE.exec(line)?.[1];
    const chip = CHIP_LINE.exec(line);
    const wrongDirection = connector ? undefined : ANY_CONNECTOR_LINE.exec(line);
    if (purposeLine === '') warnings.push(`Empty purpose on line ${index + 1}, ignored`);
    else if (purposeLine !== undefined && purpose !== undefined) warnings.push(`Second purpose on line ${index + 1}, ignored`);
    else if (purposeLine !== undefined) purpose = { sentence: purposeLine, isAssumed };
    else if (explain && explain[2]!.trim() === '') warnings.push(`Empty explain ${explain[1]} on line ${index + 1}, ignored`);
    else if (explain && explanations[explain[1] as ExplainedColumn] !== undefined) warnings.push(`Second explain ${explain[1]} on line ${index + 1}, ignored`);
    else if (explain) explanations[explain[1] as ExplainedColumn] = { text: explain[2]!.trim(), isAssumed };
    else if (powered !== undefined) powerLines.push({ net: powered, isAssumed, line: index + 1 });
    else if (feedback !== undefined) feedbackLines.push({ net: feedback, isAssumed });
    else if (chip) chipLines.push({ reference: chip[1]!, chip: chip[2]!, line: index + 1 });
    else if (match) {
      const mark = match[2]!;
      const isProposed = mark.toLowerCase() === 'proposed';
      if (mark !== '' && !isProposed) unreadable(`"${mark}" after block "${match[1]}" is not "proposed", ignored`);
      blocks.push((current = { name: FORMER_NAMES[match[1]!] ?? match[1]!, isProposed, references: [], supplies: [], connectors: [], outsides: [] }));
    } else if (current && role !== undefined) current.roleParts = [...(current.roleParts ?? []), { text: role, isAssumed }];
    else if (current && category !== undefined && !CATEGORY_WORDS.includes(category)) warnings.push(`Unknown category "${category}" on line ${index + 1}, ignored (allowed: ${CATEGORY_WORDS.join(', ')})`);
    else if (current && category !== undefined && current.category !== undefined) warnings.push(`Second category on line ${index + 1} for "${current.name}", ignored`);
    else if (current && category !== undefined) current.category = { name: category, isAssumed };
    else if (current && connector && directed.has(connector[1]!)) warnings.push(`Second connector on line ${index + 1} for ${connector[1]}, ignored`);
    else if (current && connector) {
      directed.add(connector[1]!);
      current.connectors.push({ reference: connector[1]!, direction: connector[2] as Connector['direction'], isAssumed });
    }
    else if (current && wrongDirection) warnings.push(`Unknown direction "${wrongDirection[2]}" on line ${index + 1} for ${wrongDirection[1]}, ignored (allowed: ${DIRECTION_WORDS.join(', ')})`);
    else if (current && outside && outside[2] === '') warnings.push(`Empty outside name on line ${index + 1} for ${outside[1]}, ignored`);
    else if (current && outside && named.has(outside[1]!)) warnings.push(`Second outside name on line ${index + 1} for ${outside[1]}, ignored`);
    else if (current && outside) {
      named.add(outside[1]!);
      current.outsides.push({ reference: outside[1]!, name: outside[2]!, isAssumed, line: index + 1 });
    }
    else if (current && supplied !== undefined) current.supplies.push(...supplied.split(/\s+/).map((net) => ({ net, isAssumed })));
    else if (current && !/^(block|connector|category|outside|chip)\b/i.test(line) && words.some((word) => REFERENCE.test(word))) current.references.push(...words);
    else {
      unreadable(`${written}, ignored`);
      if (looksLikeBlockLine(raw, line)) current = undefined;
      return;
    }
    if (isAssumed && !LINES_TAKING_THE_MARK.some((pattern) => pattern.test(line))) warnings.push(`Assumption mark ignored on line ${index + 1}`);
  });
  return { blocks, warnings, powerLines, feedbackLines, chipLines, ...(purpose === undefined ? {} : { purpose }), ...(Object.keys(explanations).length === 0 ? {} : { explanations }) };
}

export function draftBlocksText(board: Board): string {
  const blocks = (board.proposal?.blocks ?? []).flatMap((block) => [
    `block "${block.name}"${block.isProposed ? ' proposed' : ''}`,
    `  ${block.components.map((component) => component.reference).join(' ')}`,
  ]);
  return [`# c4-ish blocks · ${board.name}`, ...blocks, ''].join('\n');
}
