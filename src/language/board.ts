import { type ChipFunction, type KnownChip, KNOWN_CHIP_NAMES, hasPinsOf, knownChip } from './chips.ts';
import { type CategoryLine, type ChipLine, type Connector, type Explanations, type OutsideName, type RolePart, type SupplyLine, readBlocksText, ASSUMPTION, TO_PLACE } from './blocks-text.ts';
import { type Circuit, type Net, type SymbolState, markFeedback, markPower, readCircuit } from './nets.ts';
import { type PlacedNotes, placeNotes } from './notes.ts';
import { type DesignatedBlock, type SavedComponent, type SavedText, designate } from './saved-text.ts';
import { type Schematic, type SheetSymbol, readSchematic, strongestReason, type PlacedSymbol, type Terminal } from './schematic.ts';

export interface Component {
  readonly reference: string;
  readonly value: string;
  readonly footprint?: string;
  readonly isNew?: boolean;
  readonly formerValue?: string;
}

export type Source = 'schematic' | 'netlist';

export type Check = 'Unconnected' | 'Unconnected pin' | 'No power';

export interface Flag {
  readonly check: Check;
  readonly text: string;
  readonly isInformation?: boolean;
  readonly reference?: string;
  readonly pins?: number;
}

export interface Block {
  readonly name: string;
  readonly components: readonly Component[];
  readonly powerNets: readonly string[];
  readonly groundNets: readonly string[];
  readonly flags: readonly Flag[];
  readonly notes: readonly string[];
  readonly role?: string;
  readonly roleParts?: readonly RolePart[];
  readonly category?: CategoryLine;
  readonly shownCategory?: ShownCategory;
  readonly smallLine?: string;
  readonly isRoleToReread?: boolean;
  readonly isProposed?: boolean;
  readonly changedIn?: Source;
  readonly renumberedIn?: Source;
  readonly powerOnly: readonly Component[];
  readonly innerSignals: readonly string[];
  readonly innerSelection: readonly Signal[];
  readonly sharedFile?: SharedFile;
  readonly inside?: Level;
}

export interface ShownCategory {
  readonly name: string;
  readonly origin: 'read' | 'written';
  readonly isAssumed?: boolean;
}

export interface SharedFile {
  readonly name: string;
  readonly otherBlocks: readonly string[];
}

export interface Signal {
  readonly name?: string;
  readonly feedbackName?: string;
  readonly otherNames: readonly string[];
  readonly pins: readonly string[];
}

export interface Link {
  readonly blocks: readonly [string, string];
  readonly signals: readonly string[];
  readonly unnamedSignals: number;
  readonly selection: readonly Signal[];
  readonly arrowheads: readonly string[];
  readonly isDirectionAssumed?: boolean;
}

export interface SharedSignal {
  readonly blocks: readonly string[];
  readonly signal: Signal;
}

export interface Supply {
  readonly net: string;
  readonly sources: readonly string[];
  readonly receivers: readonly string[];
  readonly isDeclared?: boolean;
  readonly isAssumed?: boolean;
  readonly isPowerAssumed?: boolean;
  readonly assumedSources?: readonly string[];
  readonly producers?: readonly string[];
  readonly from?: string;
}

export interface OutsideBox {
  readonly reference: string;
  readonly value: string;
  readonly name?: string;
  readonly isNameAssumed?: boolean;
  readonly direction: Connector['direction'];
  readonly isDirectionAssumed?: boolean;
  readonly signals: readonly string[];
  readonly unnamedSignals: number;
  readonly selection: readonly Signal[];
  readonly holder?: string;
}

export interface Level {
  readonly title: string;
  readonly path: readonly string[];
  readonly blocks: readonly Block[];
  readonly links: readonly Link[];
  readonly sharedSignals: readonly SharedSignal[];
  readonly notice?: string;
  readonly supplies: readonly Supply[];
  readonly sheetNotes: readonly string[];
}

export interface SummaryLine {
  readonly check: Check | 'Missing title block' | 'Different title block' | 'Found nothing' | 'Not read' | 'First file not read' | 'Blocks text not found';
  readonly checks?: readonly Check[];
  readonly text: string;
  readonly isInformation?: boolean;
  readonly blockPath?: readonly string[];
  readonly blockPaths?: readonly (readonly string[])[];
}

export interface SupplyHolder {
  readonly block: string;
  readonly references: readonly string[];
}

export interface UnknownSource {
  readonly net?: string;
  readonly title: string;
  readonly holders: readonly SupplyHolder[];
  readonly usedBy?: readonly string[];
  readonly declaration?: string;
}

export interface BoardSignal {
  readonly pins: readonly string[];
  readonly names: readonly string[];
  readonly held?: 'supply' | 'ground';
  readonly isRail?: boolean;
}

export interface BoardChip extends ChipFunction {
  readonly reference: string;
  readonly isWritten?: boolean;
}

export type TitleBlock = Pick<Schematic, 'title' | 'revision' | 'date' | 'company'>;

export interface SheetTitleBlock {
  readonly sheet: string;
  readonly revision: string;
  readonly date: string;
  readonly blockPaths: readonly (readonly string[])[];
  readonly gaps: readonly string[];
}

export interface NotToOrder {
  readonly reference: string;
  readonly reason: string;
}

export interface FirstFileComparison {
  readonly date: string;
  readonly isChanged: boolean;
}

export interface Board {
  readonly name: string;
  readonly purpose?: string;
  readonly isPurposeAssumed?: boolean;
  readonly explanations?: Explanations;
  readonly format?: number;
  readonly isNetlist?: boolean;
  readonly titleBlock: TitleBlock;
  readonly sheetTitleBlocks: readonly SheetTitleBlock[];
  readonly componentCount: number;
  readonly componentSummary: string;
  readonly terminals: Readonly<Record<Terminal, readonly string[]>>;
  readonly notToOrder: readonly NotToOrder[];
  readonly marks: readonly string[];
  readonly root: Level;
  readonly proposal?: Level;
  readonly outsideBoxes: readonly OutsideBox[];
  readonly summary: readonly SummaryLine[];
  readonly textWarnings: readonly string[];
  readonly unknownSources: readonly UnknownSource[];
  readonly inventory: readonly SavedComponent[];
  readonly signals: readonly BoardSignal[];
  readonly chips: readonly BoardChip[];
  readonly content: string;
  readonly firstFile?: FirstFileComparison;
}

const CHECKS: readonly Check[] = ['Unconnected', 'Unconnected pin', 'No power'];

function flagLines(level: Level, isRoot: boolean): SummaryLine[] {
  return level.blocks.flatMap((block) => [
    ...block.flags
      .filter((flag) => isRoot || flag.check === 'No power')
      .map((flag) => ({ check: flag.check, text: flag.text, ...(flag.isInformation ? { isInformation: true } : {}), blockPath: [...level.path, block.name] })),
    ...(block.inside ? flagLines(block.inside, false) : []),
  ]);
}

function summaryOf(root: Level, isPowerMarked: boolean, hasUnnamedPowerFlag: boolean): SummaryLine[] {
  const lines = flagLines(root, true).filter((line, index, all) => all.findIndex((other) => other.check === line.check && other.text === line.text) === index);
  const notChecked = hasUnnamedPowerFlag ? 'No power: not checked, the marked power net has no name' : 'No power: not checked, the author marked no power net other than ground';
  const quiet = CHECKS.filter((check) => !lines.some((line) => line.check === check));
  const notCheckedLines = quiet.filter((check) => check === 'No power' && !isPowerMarked).map((check): SummaryLine => ({ check, text: notChecked }));
  const foundNothing = quiet.filter((check) => !(check === 'No power' && !isPowerMarked));
  const foundNothingLines: SummaryLine[] = foundNothing.length === 0 ? [] : [{ check: 'Found nothing', checks: foundNothing, text: `${foundNothing.length} check${foundNothing.length === 1 ? '' : 's'} found nothing: ${foundNothing.join(', ')}` }];
  return [...lines, ...foundNothingLines, ...notCheckedLines];
}

export const OUTSIDE_SUB_SHEETS = 'Outside sub-sheets';
const MADE_BY_THE_TOOL: readonly string[] = [OUTSIDE_SUB_SHEETS, TO_PLACE];

interface Group {
  readonly name: string;
  readonly isProposed: boolean;
  readonly members: readonly Component[];
  readonly named?: readonly string[];
  readonly isRenumbered?: boolean;
  readonly supplies?: readonly SupplyLine[];
  readonly roleParts?: readonly RolePart[];
  readonly category?: CategoryLine;
}

interface Changes {
  readonly added: ReadonlySet<string>;
  readonly revalued: ReadonlySet<string>;
  readonly removed: readonly SavedComponent[];
}

interface DeclaredSupply {
  readonly net: string;
  readonly references: ReadonlySet<string>;
  readonly isAssumed: boolean;
}

const ANCHOR_PINS = 4;
export const inReferenceOrder = (first: string, second: string) => first.localeCompare(second, 'en', { numeric: true });

function referencesLine(members: readonly Component[]): string {
  if (members.length === 0) return 'No component';
  const references = members.map((member) => member.reference).sort(inReferenceOrder);
  return `${references.slice(0, 3).join(', ')}${references.length > 3 ? ` +${references.length - 3}` : ''}`;
}

const KICAD_9_FORMAT = 20250114;
const KICAD_10_FORMAT = 20260306;

function formatMarks(format: number): string[] {
  if (format < KICAD_9_FORMAT || format > KICAD_10_FORMAT) {
    throw new Error(`Unsupported KiCad file format ${format}: supported are KiCad 9 (${KICAD_9_FORMAT}) to KiCad 10 (${KICAD_10_FORMAT})`);
  }
  return format > KICAD_9_FORMAT && format < KICAD_10_FORMAT ? ['Development version'] : [];
}

function componentFlags(symbol: SymbolState | undefined): Flag[] {
  if (symbol === undefined || symbol.pins.length === 0) return [];
  const reference = symbol.reference;
  const isUnconnected = symbol.pins.every((pin) => !pin.isConnected);
  if (isUnconnected && !hasOnlyNoConnectPins(symbol)) {
    return [{ check: 'Unconnected', reference, text: `Unconnected: ${reference} has no pin connected` }];
  }
  const loosePins = symbol.pins.filter((pin) => !pin.isConnected && !pin.isNoConnect).length;
  if (!isUnconnected && loosePins > 0) {
    return [{ check: 'Unconnected pin', reference, pins: loosePins, text: `Unconnected pin: ${reference} has ${loosePins} pin${loosePins > 1 ? 's' : ''} left unconnected` }];
  }
  return [];
}

const isGround = (netName: string) => /^(GND|Earth)/.test(netName);

const isSupplyNet = (net: Net) => powerName(net) !== undefined || net.names.some(({ name }) => isGround(name));

const MAY_NOT_BE_AT_1 = /GND|VSS|VEE|NEG|NEUT|^0V0?$|^-|-$/i;

function boardSignals({ circuit, source }: Design, marked: Circuit, powerLineNets: ReadonlySet<string>): BoardSignal[] {
  const isRail = (net: Net) => isSupplyNet(net) || net.pins.some((pin) => circuit.powerOutputPins.has(pin));
  return circuit.nets.map((net, index) => ({ net, isRail: isRail(marked.nets[index]!) })).filter(({ net }) => net.pins.length > 0).map(({ net: { pins, names }, isRail }) => {
    const isSupply = names.some(({ name, kind }) => powerLineNets.has(name) || (source === 'schematic' && kind === 'power'))
      && !names.some(({ name }) => MAY_NOT_BE_AT_1.test(name));
    const held = names.some(({ name }) => isGround(name)) ? 'ground' : isSupply ? 'supply' : undefined;
    return { pins, names: [...new Set(names.map(({ name }) => name))], ...(held === undefined ? {} : { held }), ...(isRail ? { isRail } : {}) };
  });
}

const hasOnlyNoConnectPins = (symbol: SymbolState | undefined) => (symbol?.pins ?? []).every((pin) => pin.isNoConnect);

const inShortestFirstOrder = (first: string, second: string) => first.length - second.length || inReferenceOrder(first, second);

const counted = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

function componentSummaryOf(componentCount: number, { input, output }: Readonly<Record<Terminal, readonly string[]>>): string {
  const terminals = [[input.length, 'input'], [output.length, 'output']] as const;
  return [counted(componentCount, 'component'), ...terminals.filter(([count]) => count > 0).map(([count, noun]) => counted(count, noun))].join(', ');
}

const referenceOfPin = (pin: string) => pin.slice(0, pin.lastIndexOf('.'));

function orderedContent(parts: ReadonlyMap<string, Pick<PlacedSymbol, 'value' | 'footprint'>>, notToOrder: readonly NotToOrder[], nets: readonly Net[]): string {
  const reasons = new Map(notToOrder.map(({ reference, reason }) => [reference, reason]));
  return JSON.stringify({
    components: [...parts].sort(([first], [second]) => first.localeCompare(second, 'en')).map(([reference, { value, footprint }]) => [reference, value, footprint, reasons.get(reference) ?? '']),
    connections: nets.map(({ pins }) => pins.filter((pin) => !pin.startsWith('#')).sort()).filter((pins) => pins.length > 1).map((pins) => pins.join(' ')).sort(),
  });
}

function powerName(net: Net): string | undefined {
  return (
    net.names.find((name) => name.kind === 'power' || name.kind === 'hidden-power') ??
    net.names.find((name) => /^(vcc|vdd)/i.test(name.name))
  )?.name;
}

function powerNetsOf(components: readonly Component[], nets: readonly Net[]): string[] {
  const references = new Set(components.map((component) => component.reference));
  const names = nets.flatMap((net) => {
    const name = powerName(net);
    return name !== undefined && net.pins.some((pin) => references.has(referenceOfPin(pin))) ? [name] : [];
  });
  return [...new Set(names)];
}

const receiversOf = (net: string, blocks: readonly Block[], sources: readonly Block[]) =>
  blocks.filter((block) => !sources.includes(block) && block.name !== TO_PLACE && block.powerNets.includes(net)).map((block) => block.name);

function signalOf(net: Net): Signal {
  const names = net.names.filter((name) => name.kind === 'label' || name.kind === 'sheet-pin');
  const shown = (names.find((name) => name.kind === 'sheet-pin') ?? names[0])?.name;
  if (shown === undefined) return { otherNames: [], pins: net.pins };
  return { name: shown, ...(net.feedback ? { feedbackName: `${shown} ↩ feedback${net.feedback.isAssumed ? ` · ${ASSUMPTION}` : ''}` } : {}), otherNames: [...new Set(names.map((name) => name.name))].filter((name) => name !== shown), pins: net.pins };
}

const pinNumberOf = (pin: string) => pin.slice(pin.lastIndexOf('.') + 1);
const inPinOrder = (first: string, second: string) => inReferenceOrder(referenceOfPin(first), referenceOfPin(second)) || inReferenceOrder(pinNumberOf(first), pinNumberOf(second));
const firstPinOf = (signal: Signal) => [...signal.pins].sort(inPinOrder)[0] ?? '';
const byFirstPin = (first: Signal, second: Signal) => inPinOrder(firstPinOf(first), firstPinOf(second));
export const pinGroupOf = (signal: Signal) => [...signal.pins].sort(inPinOrder).join(' – ');

function unnamedInReferenceOrder(selection: readonly Signal[]): Signal[] {
  const unnamed = selection.filter((signal) => signal.name === undefined).sort(byFirstPin);
  return selection.map((signal) => (signal.name === undefined ? unnamed.shift()! : signal));
}

type BlockMembers = Pick<Block, 'name' | 'components'>;

interface CarriedNet {
  readonly net: Net;
  readonly touched: readonly number[];
}

function netsAcross(blocks: readonly BlockMembers[], nets: readonly Net[]): CarriedNet[] {
  const blockOfReference = new Map<string, number>();
  blocks.forEach((block, index) => block.components.forEach((component) => blockOfReference.set(component.reference, index)));
  return nets
    .filter((net) => powerName(net) === undefined)
    .map((net) => ({ net, touched: [...new Set(net.pins.flatMap((pin) => blockOfReference.get(referenceOfPin(pin)) ?? []))].sort((a, b) => a - b) }));
}

const sharesPower = (blocks: readonly Block[]) =>
  blocks.some((block, index) => blocks.slice(index + 1).some((other) => other.powerNets.some((net) => block.powerNets.includes(net))));

interface Carried {
  readonly signals: string[];
  unnamedSignals: number;
  readonly selection: Signal[];
}

function carry(link: Carried, signal: Signal): void {
  if (signal.name === undefined) {
    link.unnamedSignals += 1;
    link.selection.push(signal);
  } else if (!link.signals.includes(signal.name)) {
    link.signals.push(signal.name);
    link.selection.push(signal);
  }
}

export function linksBetween(blocks: readonly BlockMembers[], nets: readonly Net[]): Link[] {
  const links = new Map<string, { blocks: [string, string]; signals: string[]; unnamedSignals: number; selection: Signal[]; arrowheads: string[] }>();
  for (const { net, touched } of netsAcross(blocks, nets)) {
    const signal = signalOf(net);
    for (let first = 0; first < touched.length; first += 1) {
      for (let second = first + 1; second < touched.length; second += 1) {
        const pair: [string, string] = [blocks[touched[first]!]!.name, blocks[touched[second]!]!.name];
        const key = pair.join('\u0000');
        let link = links.get(key);
        if (!link) links.set(key, (link = { blocks: pair, signals: [], unnamedSignals: 0, selection: [], arrowheads: [] }));
        carry(link, signal);
      }
    }
  }
  return [...links.values()].map((link) => ({ ...link, selection: unnamedInReferenceOrder(link.selection) }));
}

function groupsOfText(components: readonly Component[], text: readonly DesignatedBlock[], isSheetEdit: (block: DesignatedBlock) => boolean, warnings: string[], isNotAComponent: (reference: string) => boolean, source: Source): Group[] {
  const byName = new Map(components.map((component) => [component.reference, component]));
  const placed = new Map<string, string>();
  const editable = text.filter((block) => {
    if (!isSheetEdit(block)) return true;
    if (block.references.length === 0 && block.supplies.length === 0) return false;
    warnings.push(`Sheet block: follows the schematic (block "${block.name}" of the text ignored)`);
    return false;
  });
  const groups = editable.map((block): Group => {
    const members = block.references.flatMap(({ written, current: reference = '' }) => {
      const component = byName.get(reference);
      const first = placed.get(reference);
      if (!component) warnings.push(`${isNotAComponent(written) ? 'Not a component' : `Not in the ${source}`}: ${written} on "${block.name}"`);
      else if (first !== undefined && first !== block.name) warnings.push(`In two blocks: ${reference} on "${first}" and "${block.name}", shown in "${first}"`);
      if (!component || first !== undefined) return [];
      placed.set(reference, block.name);
      if (reference !== written) warnings.push(`Renumbered in the ${source}: ${written} is now ${reference}, on "${block.name}"`);
      return [component];
    });
    const isRenumbered = block.references.some(({ written, current }) => current !== undefined && current !== written && placed.get(current) === block.name);
    return { name: block.name, isProposed: block.isProposed, ...(isRenumbered ? { isRenumbered } : {}), members, named: block.references.map(({ written }) => written), supplies: block.supplies, ...(block.roleParts === undefined ? {} : { roleParts: block.roleParts }), ...categoryOf(block.category) };
  });
  const leftovers = components.filter((component) => !placed.has(component.reference));
  const ungrouped = groups.find((group) => group.name === TO_PLACE);
  if (leftovers.length === 0) return groups;
  if (!ungrouped) return [...groups, { name: TO_PLACE, isProposed: false, members: leftovers }];
  return groups.map((group) => (group === ungrouped ? { ...group, members: [...group.members, ...leftovers] } : group));
}

const categoryOf = (category: CategoryLine | undefined) => (category === undefined ? {} : { category });
const roleOf = (roleParts: readonly RolePart[] | undefined, isStale: boolean) =>
  roleParts === undefined ? {} : { role: roleParts.map((part) => part.text).join(' '), roleParts, ...(isStale ? { isRoleToReread: true } : {}) };

const hasChangedComponent = (components: readonly Component[], changes: Changes | undefined) =>
  changes !== undefined && components.some((component) => changes.added.has(component.reference) || changes.revalued.has(component.reference));

export interface Design {
  readonly rootFileName: string;
  readonly schematic: (fileName: string) => Schematic;
  readonly circuit: Circuit;
  readonly format?: number;
  readonly marks: readonly string[];
  readonly source: Source;
  readonly titleBlock?: TitleBlock;
  readonly marksFormerValues?: boolean;
  readonly markedPower?: (netNames: readonly string[]) => { readonly circuit: Circuit; readonly missing: readonly string[] };
}

export function schematicDesign(rootFileName: string, sources: ReadonlyMap<string, string>): Design {
  const schematics = new Map<string, Schematic>();
  const schematic = (fileName: string) => {
    const cached = schematics.get(fileName);
    if (cached) return cached;
    const source = sources.get(fileName);
    if (source === undefined) throw new Error(`Sheet file ${fileName} is missing`);
    const read = readSchematic(source);
    schematics.set(fileName, read);
    return read;
  };
  const { format } = schematic(rootFileName);
  const circuit = readCircuit(rootFileName, sources);
  return { rootFileName, schematic, circuit, format, marks: formatMarks(format), source: 'schematic', markedPower: (netNames) => markPower(circuit, netNames) };
}

class SheetReader {
  readonly #schematic: (fileName: string) => Schematic;
  readonly #nets: readonly Net[];
  readonly #circuit: Circuit;

  readonly #title: string;

  constructor(schematic: (fileName: string) => Schematic, circuit: Circuit, name: string, rootFileName: string, source: Source, marksFormerValues: boolean) {
    this.source = source;
    this.notFound = `Not in the ${source}`;
    this.#marksFormerValues = marksFormerValues;
    this.#schematic = schematic;
    this.#title = this.schematic(rootFileName).title || name;
    this.#circuit = circuit;
    this.#nets = circuit.nets;
    this.isPowerMarked = circuit.nets.some((net) => {
      const name = powerName(net);
      return name !== undefined && !isGround(name);
    });
  }

  readonly source: Source;
  readonly notFound: string;
  readonly #marksFormerValues: boolean;
  readonly isPowerMarked: boolean;
  readonly textWarnings: string[] = [];
  readonly #declared: DeclaredSupply[] = [];
  connectors: ReadonlyMap<string, Connector> = new Map();
  outsideNames: ReadonlyMap<string, Pick<OutsideName, 'name' | 'isAssumed'>> = new Map();
  splits: readonly DesignatedBlock[] = [];
  assumedPowerNets: ReadonlySet<string> = new Set();
  rootProposal: Level | undefined;
  readonly #nonComponents = new Set<string>();
  readonly #notToOrder = new Map<string, string>();
  readonly #markOfSheetPath = new Map<string, string>();
  readonly #placeMarksOfUnits = new Map<string, Map<string, string | undefined>>();
  readonly #terminals = new Map<string, Terminal>();
  readonly parts = new Map<string, Pick<PlacedSymbol, 'value' | 'footprint'>>();
  readonly #identities = new Map<string, string[]>();
  readonly #values = new Map<string, string>();
  readonly #usesOfFile = new Map<string, { readonly sheetPath: string; readonly names: readonly string[] }[]>();
  #saved: readonly SavedComponent[] | undefined;

  compareWith(saved: readonly SavedComponent[] | undefined): void {
    this.#saved = saved;
  }

  get inventory(): SavedComponent[] {
    return [...this.#identities].map(([reference, identities]) => ({ reference, value: this.#values.get(reference) ?? '', identities }));
  }

  get terminals(): Record<Terminal, string[]> {
    const ofKind = (kind: Terminal) => [...this.#terminals].filter(([, terminal]) => terminal === kind).map(([reference]) => reference).sort(inShortestFirstOrder);
    return { input: ofKind('input'), output: ofKind('output') };
  }

  get notToOrder(): NotToOrder[] {
    return [...this.#placeMarksOfUnits]
      .flatMap(([reference, units]) => {
        const marks = [...units.values()];
        const fromPlaces = marks.every((mark) => mark !== undefined) ? strongestReason(marks) : undefined;
        const reason = strongestReason([this.#notToOrder.get(reference), fromPlaces]);
        return reason === undefined ? [] : [{ reference, reason }];
      })
      .sort((first, second) => inReferenceOrder(first.reference, second.reference));
  }

  isNotAComponent(reference: string): boolean {
    return this.#nonComponents.has(reference);
  }

  chips(lines: readonly ChipLine[], saved: SavedText | undefined): BoardChip[] {
    const inventory = this.inventory;
    const designations = designate([{ references: lines.map(({ reference }) => reference) }], inventory, saved)[0]!.references;
    const claimed = new Set<string>();
    const written = new Map<string, KnownChip>();
    for (const { reference, chip: name, line } of lines) {
      const present = designations.flatMap((designation) => (designation.written === reference && designation.current !== undefined ? [designation.current] : []));
      const targets = present.length > 0 ? present : [reference];
      if (targets.some((target) => claimed.has(target))) {
        this.textWarnings.push(`Second chip line on line ${line} for ${reference}, ignored`);
        continue;
      }
      targets.forEach((target) => claimed.add(target));
      const chip = knownChip(name);
      if (present.length === 0) this.textWarnings.push(`${this.isNotAComponent(reference) ? 'Not a component' : this.notFound}: ${reference}`);
      else if (!chip) this.textWarnings.push(`Unknown chip "${name}" on line ${line} for ${reference}, ignored (allowed: ${KNOWN_CHIP_NAMES.join(', ')})`);
      else if (!present.every((current) => hasPinsOf(chip, this.#circuit.symbols.get(current)?.packagePins ?? []))) this.textWarnings.push(`Pins do not match: ${reference} and ${chip.name}`);
      else present.forEach((current) => written.set(current, chip));
    }
    return inventory.flatMap(({ reference, value }): BoardChip[] => {
      const chip = written.get(reference) ?? knownChip(value ?? '');
      return chip ? [{ reference, name: chip.name, gates: chip.gates, ...(written.has(reference) ? { isWritten: true } : {}) }] : [];
    });
  }

  #changes(): Changes | undefined {
    if (!this.#saved) return undefined;
    const before = new Set(this.#saved.flatMap((component) => component.identities));
    const now = new Set([...this.#identities.values()].flat());
    const added = [...this.#identities].filter(([, identities]) => !identities.some((identity) => before.has(identity))).map(([reference]) => reference);
    const removed = this.#saved.filter((component) => !component.identities.some((identity) => now.has(identity)));
    const savedValues = new Map(this.#saved.flatMap((component) => component.identities.map((identity) => [identity, component.value] as const)));
    const revalued = [...this.#identities]
      .filter(([reference, identities]) => identities.some((identity) => savedValues.get(identity) !== undefined && savedValues.get(identity) !== this.#values.get(reference)))
      .map(([reference]) => reference);
    return { added: new Set(added), revalued: new Set(revalued), removed };
  }

  #marked(member: Component, changes: Changes | undefined): Component {
    if (changes?.added.has(member.reference)) return { ...member, isNew: true };
    if (!this.#marksFormerValues || !changes?.revalued.has(member.reference)) return member;
    const identities = this.#identities.get(member.reference) ?? [];
    const former = this.#saved?.find((component) => component.identities.some((identity) => identities.includes(identity)))?.value;
    return former === undefined ? member : { ...member, formerValue: former };
  }

  #isComponent(reference: string, isInBom: boolean): boolean {
    if (reference.startsWith('#')) return false;
    return isInBom || !hasOnlyNoConnectPins(this.#circuit.symbols.get(reference));
  }

  schematic(fileName: string): Schematic {
    return this.#schematic(fileName);
  }

  ownComponents(schematic: Schematic, instancePath: string): Component[] {
    const byReference = new Map<string, Component>();
    for (const symbol of schematic.symbols) {
      const instance = symbol.instances.find((candidate) => candidate.path === instancePath);
      if (!instance) continue;
      const identity = `${instancePath}/${symbol.uuid}`;
      const reference = this.#circuit.unannotatedReferences.get(identity) ?? instance.reference;
      if (!reference.startsWith('#')) {
        this.parts.set(reference, { value: symbol.value, footprint: symbol.footprint });
        const units = this.#placeMarksOfUnits.get(reference) ?? new Map<string, string | undefined>();
        this.#placeMarksOfUnits.set(reference, units.set(identity, strongestReason([this.#markOfSheetPath.get(instancePath), this.#circuit.areaMarks.get(identity)])));
      }
      if (symbol.terminal !== undefined) this.#terminals.set(reference, symbol.terminal);
      if (symbol.notToOrder !== undefined && !reference.startsWith('#')) this.#notToOrder.set(reference, symbol.notToOrder);
      if (this.#isComponent(reference, symbol.isInBom)) {
        byReference.set(reference, { reference, value: symbol.value, ...(symbol.footprint === '' ? {} : { footprint: symbol.footprint }) });
        this.#values.set(reference, symbol.value);
        const known = this.#identities.get(reference) ?? [];
        if (!known.includes(identity)) this.#identities.set(reference, [...known, identity]);
      } else if (!reference.startsWith('#')) this.#nonComponents.add(reference);
    }
    return [...byReference.values()];
  }

  allComponents(schematic: Schematic, instancePath: string): Component[] {
    const components = [
      ...this.ownComponents(schematic, instancePath),
      ...schematic.sheets.flatMap((sheet) =>
        this.allComponents(this.schematic(sheet.fileName), `${instancePath}/${sheet.uuid}`),
      ),
    ];
    return [...new Map(components.map((component) => [component.reference, component])).values()];
  }

  locateSheets(schematic: Schematic, instancePath: string, names: readonly string[] = []): void {
    for (const sheet of schematic.sheets) {
      const sheetPath = `${instancePath}/${sheet.uuid}`;
      const sheetNames = [...names, sheet.name];
      this.#usesOfFile.set(sheet.fileName, [...(this.#usesOfFile.get(sheet.fileName) ?? []), { sheetPath, names: sheetNames }]);
      const mark = strongestReason([this.#markOfSheetPath.get(instancePath), sheet.notToOrder]);
      if (mark !== undefined) this.#markOfSheetPath.set(sheetPath, mark);
      this.locateSheets(this.schematic(sheet.fileName), sheetPath, sheetNames);
    }
  }

  #sharedFile(fileName: string, sheetPath: string): { sharedFile?: SharedFile } {
    const otherBlocks = (this.#usesOfFile.get(fileName) ?? []).filter((use) => use.sheetPath !== sheetPath).map((use) => use.names.join(' › '));
    return otherBlocks.length === 0 ? {} : { sharedFile: { name: fileName, otherBlocks } };
  }

  titleBlockLines(root: TitleBlock, rootName: string, source: Source): SummaryLine[] {
    const missing = [['Title', root.title], ['Revision', root.revision], ['Date', root.date]].flatMap(([field, value]): SummaryLine[] =>
      value === '' ? [{ check: 'Missing title block', text: `${field} not set in ${source === 'netlist' ? 'the netlist' : 'KiCad'}` }] : [],
    );
    const different = this.sheetTitleBlocks(root, rootName).map(({ blockPaths, gaps }): SummaryLine => {
      const blocks = blockPaths.map((blockPath) => blockPath.slice(1).join(' › ')).join(', ');
      const text = `Different title block: ${blocks} ${blockPaths.length > 1 ? 'have' : 'has'} ${gaps.join(' and ')}`;
      return { check: 'Different title block', text, blockPaths, ...(blockPaths.length === 1 ? { blockPath: blockPaths[0]! } : {}) };
    });
    return [...missing, ...different];
  }

  sheetTitleBlocks(root: TitleBlock, rootName: string): SheetTitleBlock[] {
    const sheets = new Map<string, { readonly revision: string; readonly date: string; readonly uses: { readonly names: readonly string[] }[] }>();
    for (const [fileName, uses] of this.#usesOfFile) {
      const { sourceFile = fileName, revision, date } = this.schematic(fileName);
      const sheet = sheets.get(sourceFile) ?? { revision, date, uses: [] };
      sheet.uses.push(...uses);
      sheets.set(sourceFile, sheet);
    }
    return [...sheets].flatMap(([fileName, { revision, date, uses }]): SheetTitleBlock[] => {
      const own = { revision, date };
      const gaps = (['revision', 'date'] as const)
        .filter((field) => own[field] !== '' && own[field] !== root[field])
        .map((field) => `${field} ${own[field]} (root sheet: ${root[field] || 'not set'})`);
      if (gaps.length === 0) return [];
      return [{ sheet: fileName.replace(/\.kicad_sch$/, ''), revision, date, gaps, blockPaths: uses.map((use) => [rootName, ...use.names]) }];
    });
  }

  block(name: string, components: readonly Component[], inside?: Level): Block {
    const flags = components.flatMap((component) => componentFlags(this.#circuit.symbols.get(component.reference)));
    const powerNets = powerNetsOf(components, this.#nets);
    const receivesNoPower = !MADE_BY_THE_TOOL.includes(name) && this.isPowerMarked && components.length > 0 && powerNets.every(isGround);
    const blockFlags: Flag[] = receivesNoPower ? [this.#noPowerFlag(name, components), ...flags] : flags;
    return { name, components, powerNets, groundNets: powerNets.filter(isGround), flags: blockFlags, notes: [], powerOnly: [], ...this.#innerSignals(components, inside), ...(inside ? { inside } : {}) };
  }

  #shownCategoryOf(components: readonly Component[], written: CategoryLine | undefined): { shownCategory?: ShownCategory } {
    if (written !== undefined) return { shownCategory: { name: written.name, origin: 'written', ...(written.isAssumed ? { isAssumed: true } : {}) } };
    const holdsPowerOutput = components.some((component) => this.#circuit.symbols.get(component.reference)?.pins.some(({ pin }) => this.#circuit.powerOutputPins.has(pin)));
    if (holdsPowerOutput) return { shownCategory: { name: 'power', origin: 'read' } };
    const isOnlyConnectors = components.length > 0 && components.every((component) => this.connectors.has(component.reference));
    return isOnlyConnectors ? { shownCategory: { name: 'interface', origin: 'written' } } : {};
  }

  #innerSignals(components: readonly Component[], inside?: Level): Pick<Block, 'innerSignals' | 'innerSelection'> {
    const holds = (members: readonly Component[], net: Net) => {
      const references = new Set(members.map((member) => member.reference));
      return net.pins.length > 0 && net.pins.every((pin) => references.has(referenceOfPin(pin)));
    };
    const signals = this.#nets
      .filter((net) => powerName(net) === undefined && holds(components, net) && !(inside?.blocks ?? []).some((child) => holds(child.components, net)))
      .map(signalOf)
      .filter((signal) => signal.name !== undefined)
      .sort((first, second) => inReferenceOrder(first.name!, second.name!));
    return { innerSignals: [...new Set(signals.map((signal) => signal.feedbackName ?? signal.name!))], innerSelection: signals };
  }

  #noPowerFlag(name: string, components: readonly Component[]): Flag {
    const groundedPins = new Set(this.#nets.filter((net) => isGround(powerName(net) ?? '')).flatMap((net) => net.pins));
    const needsPower = components.some((component) =>
      this.#circuit.symbols.get(component.reference)?.pins.some(({ pin }) => this.#circuit.powerInputPins.has(pin) && !groundedPins.has(pin)),
    );
    return needsPower
      ? { check: 'No power', text: `No power: no power net enters ${name}` }
      : { check: 'No power', isInformation: true, text: `No power: no component of ${name} is marked as needing power` };
  }

  #placeNotes(schematic: Schematic, instancePath: string, blocks: readonly Block[]): PlacedNotes {
    return placeNotes(schematic.notes, this.#circuit.partsOfSheet.get(instancePath) ?? [], blocks);
  }

  #levelOf(path: readonly string[], blocks: readonly Block[], sheetNotes: readonly string[]): Level {
    const shared = netsAcross(blocks, this.#nets).filter(({ touched }) => touched.length > 2);
    const sharedNets = new Set(shared.map(({ net }) => net));
    const links = linksBetween(blocks, this.#nets.filter((net) => !sharedNets.has(net))).map((link) => ({ ...link, ...this.#directionOf(link, blocks) }));
    const sharedSignals = shared.map(({ net, touched }) => ({ blocks: touched.map((index) => blocks[index]!.name), signal: signalOf(net) }));
    const isOnlyPowerShared = links.length === 0 && sharedSignals.length === 0 && sharesPower(blocks);
    return { title: this.#title, path, blocks, links, sharedSignals, ...(isOnlyPowerShared ? { notice: 'No signal between these blocks' } : {}), supplies: this.#supplies(blocks), sheetNotes };
  }

  #sheetBlock({ name, fileName }: SheetSymbol, instancePath: string, path: readonly string[], text: readonly DesignatedBlock[]): Block {
    const schematic = this.schematic(fileName);
    const level = this.level(schematic, instancePath, path, text);
    const split = schematic.sheets.length === 0 ? this.#splitFor(schematic, instancePath, name) : [];
    const inside = split.length > 0 ? this.proposal(schematic, instancePath, path, split) : level;
    const components = this.allComponents(schematic, instancePath);
    const changes = this.#changes();
    const hasLostComponent = (changes?.removed ?? []).some((component) => component.identities.some((identity) => identity.startsWith(`${instancePath}/`)));
    const roleParts = text.find((candidate) => candidate.name === name && candidate.roleParts !== undefined)?.roleParts;
    const category = text.find((candidate) => candidate.name === name && candidate.category !== undefined)?.category;
    const block = { ...this.block(name, components, inside), smallLine: fileName, ...this.#sharedFile(fileName, instancePath), ...roleOf(roleParts, hasLostComponent || hasChangedComponent(components, changes)), ...categoryOf(category), ...this.#shownCategoryOf(components, category) };
    if (inside.blocks.length > 0) return block;
    const { onHolders, sheetNotes } = this.#placeNotes(schematic, instancePath, [block]);
    return { ...block, notes: onHolders[0] ?? [], inside: { ...inside, sheetNotes } };
  }

  #splitFor(schematic: Schematic, instancePath: string, sheetName: string): DesignatedBlock[] {
    const instanceOf = (reference: string | undefined) => schematic.symbols.flatMap((symbol) => symbol.instances.filter((instance) => instance.reference === reference).map((instance) => ({ symbol, instance })))[0];
    const mine = this.splits.filter((block) => instanceOf(block.references[0]?.current) !== undefined);
    const usePath = instanceOf(mine[0]?.references[0]?.current)?.instance.path;
    const inThisUse = (written: string | undefined) => schematic.symbols.find((candidate) => candidate.instances.some((instance) => instance.path === usePath && instance.reference === written))?.instances.find((instance) => instance.path === instancePath)?.reference;
    const connectors = mine.flatMap((block) => block.connectors.flatMap((connector) => (inThisUse(connector.reference) === undefined ? [] : [[inThisUse(connector.reference)!, connector] as const])));
    this.connectors = new Map([...this.connectors, ...connectors]);
    return mine.map((block) => ({
      ...block,
      references: block.references.flatMap(({ written, current }) => {
        const reference = inThisUse(current);
        if (reference !== undefined) return [{ written: reference, current: reference }];
        if (current === undefined) return [{ written }];
        this.textWarnings.push(`Not in this use: ${current} on "${block.name}", in ${sheetName}`);
        return [];
      }),
    }));
  }

  leafFiles(schematic: Schematic, instancePath: string, fileName: string): (readonly [string, string])[] {
    if (schematic.sheets.length === 0) return this.ownComponents(schematic, instancePath).map((component) => [component.reference, fileName] as const);
    return schematic.sheets.flatMap((sheet) => this.leafFiles(this.schematic(sheet.fileName), `${instancePath}/${sheet.uuid}`, sheet.fileName));
  }

  #supplies(blocks: readonly Block[]): Supply[] {
    const supplies: Supply[] = [];
    for (const net of this.#nets) {
      const name = powerName(net);
      if (name === undefined || isGround(name)) continue;
      const producers = new Set(net.pins.filter((pin) => this.#circuit.powerOutputPins.has(pin)).map(referenceOfPin));
      const source = blocks.find((block) => block.components.some((component) => producers.has(component.reference)));
      if (!source && producers.size > 0) {
        const receivers = receiversOf(name, blocks, []);
        if (receivers.length > 0) supplies.push({ net: name, sources: [], receivers, producers: [...producers] });
      }
      if (!source) continue;
      const receivers = receiversOf(name, blocks, [source]);
      if (receivers.length > 0) supplies.push({ net: name, sources: [source.name], receivers, producers: [...producers] });
    }
    for (const net of new Set(this.#declared.map((declared) => declared.net))) {
      const declarations = this.#declared.filter((declared) => declared.net === net);
      const sources = blocks.filter((block) => block.components.some((component) => declarations.some((declared) => declared.references.has(component.reference))));
      const receivers = receiversOf(net, blocks, sources);
      const isAssumed = declarations.some((declared) => declared.isAssumed);
      const assumedSources = sources.filter((source) => source.components.some((component) => declarations.some((declared) => declared.isAssumed && declared.references.has(component.reference))));
      if (receivers.length > 0 || sources.length > 1) supplies.push({ net, sources: sources.map((source) => source.name), receivers, isDeclared: true, ...(isAssumed ? { isAssumed } : {}), ...(assumedSources.length > 0 ? { assumedSources: assumedSources.map((source) => source.name) } : {}) });
    }
    return supplies.map((supply) => (this.assumedPowerNets.has(supply.net) ? { ...supply, isPowerAssumed: true } : supply));
  }

  #directionOf({ blocks: pair, selection }: Omit<Link, 'arrowheads'>, blocks: readonly Block[]): Pick<Link, 'arrowheads' | 'isDirectionAssumed'> {
    const reached = new Set(selection.flatMap((signal) => signal.pins.map((pin) => pin.slice(0, pin.lastIndexOf('.')))));
    const connectorsOf = (name: string) => (blocks.find((block) => block.name === name)?.components ?? []).flatMap(({ reference }) => {
      const connector = this.connectors.get(reference);
      return connector !== undefined && reached.has(reference) ? [{ ...connector, reference }] : [];
    });
    const [first, second] = pair;
    const toward = new Set<string>();
    const given = [...connectorsOf(first), ...connectorsOf(second)];
    for (const [holder, other] of [[first, second], [second, first]] as const) {
      for (const { direction } of connectorsOf(holder)) toward.add(direction === 'both' ? 'both' : direction === 'in' ? other : holder);
    }
    if (toward.size < 2) {
      const isAssumed = given.length > 0 && given.every((connector) => connector.isAssumed);
      return { arrowheads: toward.has('both') ? [...pair] : pair.filter((name) => toward.has(name)), ...(isAssumed ? { isDirectionAssumed: true } : {}) };
    }
    const named = given.map(({ reference, direction }) => `${reference} ${direction}`).join(', ');
    const warning = `Directions disagree: "${first}" — "${second}" (${named})`;
    if (!this.textWarnings.includes(warning)) this.textWarnings.push(warning);
    return { arrowheads: [] };
  }

  #signalsOf(reference: string): Signal[] {
    return this.#nets
      .filter((net) => net.pins.length >= 2 && net.pins.some((pin) => referenceOfPin(pin) === reference))
      .flatMap((net): Signal[] => {
        const power = powerName(net);
        if (power === undefined) return [signalOf(net)];
        return isGround(power) ? [] : [{ name: power, otherNames: [], pins: net.pins }];
      });
  }

  outsideBoxes(blocks: readonly Block[]): OutsideBox[] {
    return [...this.connectors]
      .filter(([reference]) => this.#circuit.symbols.has(reference))
      .sort(([first], [second]) => inReferenceOrder(first, second))
      .map(([reference, { direction, isAssumed }]): OutsideBox => {
        const carried: Carried = { signals: [], unnamedSignals: 0, selection: [] };
        for (const signal of this.#signalsOf(reference)) carry(carried, signal);
        const outsideName = this.outsideNames.get(reference);
        const holder = blocks.find((block) => block.components.some((component) => component.reference === reference))?.name;
        return {
          reference,
          value: this.#values.get(reference) ?? '',
          ...(outsideName === undefined ? {} : { name: outsideName.name }),
          ...(outsideName?.isAssumed ? { isNameAssumed: true } : {}),
          direction,
          ...(isAssumed ? { isDirectionAssumed: true } : {}),
          signals: [...carried.signals].sort(inReferenceOrder),
          unnamedSignals: carried.unnamedSignals,
          selection: unnamedInReferenceOrder(carried.selection),
          ...(holder === undefined ? {} : { holder }),
        };
      });
  }

  sheetReferences(schematic: Schematic, instancePath: string, found = new Map<string, Set<string>>()): Map<string, Set<string>> {
    for (const sheet of schematic.sheets) {
      const path = `${instancePath}/${sheet.uuid}`;
      const inside = this.schematic(sheet.fileName);
      const references = found.get(sheet.name) ?? new Set<string>();
      for (const component of this.allComponents(inside, path)) references.add(component.reference);
      found.set(sheet.name, references);
      this.sheetReferences(inside, path, found);
    }
    return found;
  }

  #isDriven(netName: string): boolean {
    return this.#nets.some((net) => powerName(net) === netName && net.pins.some((pin) => this.#circuit.powerOutputPins.has(pin)));
  }

  #declareSupplies(groups: readonly Group[]): void {
    for (const group of groups) {
      const suppliable = powerNetsOf(group.members, this.#nets).filter((name) => !isGround(name));
      const lines = group.supplies ?? [];
      for (const net of new Set(lines.map((line) => line.net))) {
        if (!suppliable.includes(net)) this.textWarnings.push(`Supply not found in this block: ${net} on "${group.name}"`);
        else if (this.#isDriven(net)) this.textWarnings.push(`Source already in the schematic: ${net} on "${group.name}"`);
        else this.#declared.push({ net, references: new Set(group.members.map((member) => member.reference)), isAssumed: lines.every((line) => line.net !== net || line.isAssumed) });
      }
    }
  }

  get #unnamedPowerFlagNets(): Net[] {
    return this.#circuit.powerFlagNets.filter((net) => powerName(net) === undefined && !net.pins.some((pin) => this.#circuit.powerOutputPins.has(pin)));
  }

  get hasUnnamedPowerFlag(): boolean {
    return this.#unnamedPowerFlagNets.length > 0;
  }

  unknownSources(blocks: readonly Block[]): UnknownSource[] {
    const flagged = new Set(this.#circuit.powerFlagNets.flatMap((net) => powerName(net) ?? []));
    const named = [...flagged].filter((name) => !isGround(name) && !this.#isDriven(name) && !this.#declared.some((declared) => declared.net === name)).sort(inReferenceOrder);
    const holdersOn = (pins: readonly string[]): SupplyHolder[] => {
      const onNet = new Set(pins.map(referenceOfPin));
      return blocks.flatMap((block) => {
        const references = block.components.map((component) => component.reference).filter((reference) => onNet.has(reference)).sort(inReferenceOrder);
        return references.length > 0 ? [{ block: block.name, references }] : [];
      });
    };
    const holdersOf = (name: string) => holdersOn(this.#nets.filter((net) => powerName(net) === name).flatMap((net) => net.pins));
    const pinLabel = (pin: string) => `${referenceOfPin(pin)} pin ${pin.slice(pin.lastIndexOf('.') + 1)}`;
    return [
      ...named.map((net): UnknownSource => ({ net, title: net, holders: holdersOf(net), declaration: `supplies ${net}` })),
      ...this.#unnamedPowerFlagNets.map((net): UnknownSource => ({ title: `Unnamed power net: ${[...net.pins].sort(inReferenceOrder).map(pinLabel).join(', ')}`, holders: [], usedBy: holdersOn(net.pins).map(({ block }) => block) })),
    ];
  }

  #pinCount(reference: string): number {
    return this.#circuit.symbols.get(reference)?.pins.length ?? 0;
  }

  #aroundAnchors(members: readonly Component[], neighbours: ReadonlyMap<string, ReadonlySet<string>>, byWeight: (first: Component, second: Component) => number): Component[][] {
    const anchors = members.filter((member) => this.#pinCount(member.reference) >= ANCHOR_PINS).sort(byWeight);
    if (anchors.length < 2) return [[...members]];
    const owner = new Map(anchors.map((anchor) => [anchor.reference, anchor.reference]));
    let frontier = anchors.map((anchor) => anchor.reference);
    while (frontier.length > 0) {
      const next: string[] = [];
      for (const reference of frontier) {
        for (const neighbour of [...(neighbours.get(reference) ?? [])].sort(inReferenceOrder)) {
          if (owner.has(neighbour)) continue;
          owner.set(neighbour, owner.get(reference)!);
          next.push(neighbour);
        }
      }
      frontier = next;
    }
    return anchors.map((anchor) => members.filter((member) => owner.get(member.reference) === anchor.reference));
  }

  proposal(schematic: Schematic, instancePath: string, path: readonly string[], text?: readonly DesignatedBlock[]): Level {
    const components = this.ownComponents(schematic, instancePath);
    const sheetNames = schematic.sheets.map((sheet) => sheet.name);
    const references = new Set(components.map((component) => component.reference));
    const parent = new Map([...references].map((reference) => [reference, reference]));
    const root = (reference: string): string => {
      const above = parent.get(reference)!;
      return above === reference ? reference : root(above);
    };
    const onSignal = new Set<string>();
    const onPower = new Set<string>();
    const neighbours = new Map<string, Set<string>>();
    for (const net of this.#nets) {
      const touched = [...new Set(net.pins.map(referenceOfPin).filter((reference) => references.has(reference)))];
      if (powerName(net) !== undefined) {
        touched.forEach((reference) => onPower.add(reference));
        continue;
      }
      if (net.pins.length < 2) continue;
      touched.forEach((reference) => onSignal.add(reference));
      for (const reference of touched) neighbours.set(reference, new Set([...(neighbours.get(reference) ?? []), ...touched.filter((other) => other !== reference)]));
      for (const reference of touched.slice(1)) parent.set(root(reference), root(touched[0]!));
    }
    const clusters = new Map<string, Component[]>();
    for (const component of components) {
      if (!onSignal.has(component.reference)) continue;
      const key = root(component.reference);
      clusters.set(key, [...(clusters.get(key) ?? []), component]);
    }
    const isSource = (component: Component) => this.#circuit.symbols.get(component.reference)?.pins.some(({ pin }) => this.#circuit.powerOutputPins.has(pin)) ?? false;
    const offSignal = components.filter((component) => !onSignal.has(component.reference));
    const byWeight = (first: Component, second: Component) => this.#pinCount(second.reference) - this.#pinCount(first.reference) || inReferenceOrder(first.reference, second.reference);
    const drafted: Group[] = [
      ...[...clusters.values()].flatMap((members) => this.#aroundAnchors(members, neighbours, byWeight)).map((members): Group => {
        const [head] = [...members].sort(byWeight);
        return { name: `${head!.reference} · ${head!.value}`, isProposed: true, members };
      }),
      ...offSignal.filter(isSource).map((source): Group => ({ name: `${source.reference} · ${source.value}`, isProposed: true, members: [source] })),
      { name: TO_PLACE, isProposed: true, members: offSignal.filter((component) => !isSource(component)) },
    ];
    const isSheetEdit = (block: DesignatedBlock) =>
      sheetNames.includes(block.name) || block.references.some(({ current }) => current !== undefined && !references.has(current) && this.#circuit.symbols.has(current));
    const groups = text ? groupsOfText(components, text, isSheetEdit, this.textWarnings, (reference) => this.#nonComponents.has(reference), this.source) : drafted;
    const draftedNames = new Set(drafted.filter((group) => group.name !== TO_PLACE).map((group) => group.name));
    this.#declareSupplies(groups);
    const changes = this.#changes();
    const touchedByNew = new Set<string>();
    for (const net of changes ? this.#nets : []) {
      if (powerName(net) !== undefined) continue;
      const onNet = net.pins.map(referenceOfPin);
      if (onNet.some((reference) => changes!.added.has(reference))) onNet.filter((reference) => !changes!.added.has(reference)).forEach((reference) => touchedByNew.add(reference));
    }
    const removed = new Set((changes?.removed ?? []).map((component) => component.reference));
    const named = new Set(groups.flatMap((group) => group.named ?? []));
    const hasLostToPlace = (changes?.removed ?? []).some(
      (component) => !named.has(component.reference) && component.identities.some((identity) => identity.slice(0, identity.lastIndexOf('/')) === instancePath),
    );
    const blocks = groups
      .filter((group) => group.members.length > 0 || (group.named ?? []).some((reference) => removed.has(reference)))
      .map((group): Block => {
        const hasLostNamed = (group.named ?? []).some((reference) => removed.has(reference));
        const isChanged = hasLostNamed || group.members.some((member) => touchedByNew.has(member.reference));
        const isStale = isChanged || (group.name === TO_PLACE && hasLostToPlace) || hasChangedComponent(group.members, changes);
        const namesIt = group.name === TO_PLACE ? undefined : [...group.members].sort(byWeight).find((member) => draftedNames.has(`${member.reference} · ${member.value}`));
        return {
          ...this.block(group.name, group.members.map((member) => this.#marked(member, changes))),
          isProposed: group.isProposed,
          smallLine: namesIt ? `${namesIt.reference} · ${namesIt.value}` : referencesLine(group.members),
          ...(isChanged ? { changedIn: this.source } : {}),
          ...(group.isRenumbered ? { renumberedIn: this.source } : {}),
          ...roleOf(group.roleParts, isStale),
          ...categoryOf(group.category),
          ...this.#shownCategoryOf(group.members, group.category),
          powerOnly: group.name === TO_PLACE ? group.members.filter((member) => onPower.has(member.reference) && !onSignal.has(member.reference)) : [],
        };
      });
    const { onHolders, sheetNotes } = this.#placeNotes(schematic, instancePath, blocks);
    return this.#levelOf(path, blocks.map((block, index) => ({ ...block, notes: onHolders[index] ?? [] })), sheetNotes);
  }

  level(schematic: Schematic, instancePath: string, path: readonly string[], text?: readonly DesignatedBlock[]): Level {
    const sheetBlocks = schematic.sheets.map((sheet) => this.#sheetBlock(sheet, `${instancePath}/${sheet.uuid}`, [...path, sheet.name], text ?? []));
    if (sheetBlocks.length === 0) return this.#levelOf(path, [], []);
    const outside = this.ownComponents(schematic, instancePath);
    if (outside.length === 0) return this.#levelOf(path, sheetBlocks, this.#placeNotes(schematic, instancePath, []).sheetNotes);
    if (path.length === 1) {
      const proposal = this.proposal(schematic, instancePath, path, text);
      this.rootProposal = proposal;
      return this.#levelOf(path, [...sheetBlocks, ...proposal.blocks], proposal.sheetNotes);
    }
    return this.#levelOf(path, [...sheetBlocks, this.block(OUTSIDE_SUB_SHEETS, outside, this.proposal(schematic, instancePath, [...path, OUTSIDE_SUB_SHEETS], text))], []);
  }
}

function withRailSources(root: Level): Level {
  const deepest = new Map<string, { depth: number; names: readonly string[]; isAssumed?: boolean }>();
  const collect = (level: Level): void => {
    for (const supply of level.supplies) {
      const known = deepest.get(supply.net);
      if (supply.sources.length > 0 && (known === undefined || level.path.length > known.depth)) deepest.set(supply.net, { depth: level.path.length, names: supply.sources, ...(supply.isAssumed ? { isAssumed: true } : {}) });
    }
    for (const block of level.blocks) if (block.inside) collect(block.inside);
  };
  collect(root);
  const withFrom = (level: Level): Level => ({
    ...level,
    supplies: level.supplies.flatMap((supply) => {
      if (supply.sources.length > 0) return [supply];
      const source = deepest.get(supply.net);
      return source ? [{ ...supply, from: source.names.join(', '), ...(source.isAssumed ? { isAssumed: true } : {}) }] : [];
    }),
    blocks: level.blocks.map((block) => (block.inside ? { ...block, inside: withFrom(block.inside) } : block)),
  });
  return withFrom(root);
}

export const buildBoard = (name: string, rootFileName: string, sources: ReadonlyMap<string, string>, blocksText?: string, saved?: SavedText): Board =>
  buildBoardOf(name, schematicDesign(rootFileName, sources), blocksText, saved);

export function buildBoardOf(name: string, design: Design, blocksText?: string, saved?: SavedText): Board {
  const { rootFileName } = design;
  const read = blocksText === undefined ? undefined : readBlocksText(blocksText);
  const powerLines = read?.powerLines ?? [];
  const marked = design.markedPower?.([...powerLines.map(({ net }) => net), ...(read?.blocks ?? []).flatMap((block) => block.supplies.map((line) => line.net))]);
  const feedback = markFeedback(marked?.circuit ?? design.circuit, read?.feedbackLines ?? [], isSupplyNet);
  const reader = new SheetReader(design.schematic, feedback.circuit, name, rootFileName, design.source, design.marksFormerValues ?? false);
  for (const { net, line } of powerLines) {
    if (!marked) reader.textWarnings.push(`Unreadable line ${line}: power ${net}, ignored`);
    else if (marked.missing.includes(net)) reader.textWarnings.push(`${reader.notFound}: ${net}`);
  }
  reader.textWarnings.push(...feedback.missing.map((net) => `${reader.notFound}: ${net}`), ...feedback.notSignals.map((net) => `Not a signal: ${net}`));
  reader.assumedPowerNets = new Set(feedback.circuit.nets.flatMap((net) => {
    const lines = powerLines.filter((line) => net.names.some(({ name }) => name === line.net));
    const name = powerName(net);
    return name !== undefined && lines.length > 0 && lines.every((line) => line.isAssumed) ? [name] : [];
  }));
  const schematic = reader.schematic(rootFileName);
  reader.locateSheets(schematic, `/${schematic.uuid}`);
  const allComponents = reader.allComponents(schematic, `/${schematic.uuid}`);
  const { terminals } = reader;
  const componentCount = allComponents.length - terminals.input.length - terminals.output.length;
  if (!saved?.isUntouchedDraft) reader.compareWith(saved?.components);
  const connectorReferences = read && designate(read.blocks.map((block) => ({ ...block, references: [...block.connectors, ...block.outsides].map(({ reference }) => reference) })), reader.inventory, saved);
  const heldBySheet = reader.sheetReferences(schematic, `/${schematic.uuid}`);
  const designated = read && designate(read.blocks, reader.inventory, saved).map((block, index): DesignatedBlock => {
    const held = new Set([...block.references.flatMap(({ current }) => (current === undefined ? [] : [current])), ...(heldBySheet.get(block.name) ?? [])]);
    const connectors = block.connectors.flatMap((connector): Connector[] => {
      const { reference } = connector;
      const current = connectorReferences![index]!.references.find(({ written }) => written === reference)?.current;
      if (current === undefined) reader.textWarnings.push(`${reader.isNotAComponent(reference) ? 'Not a component' : reader.notFound}: ${reference} on "${block.name}"`);
      else if (!held.has(current)) reader.textWarnings.push(`Connector not in its block: ${current} on "${block.name}", ignored`);
      return current !== undefined && held.has(current) ? [{ ...connector, reference: current }] : [];
    });
    return { ...block, connectors };
  });
  const outsideNames = new Map<string, OutsideName>();
  const directedReferences = new Set((designated ?? []).flatMap((block) => block.connectors.map(({ reference }) => reference)));
  for (const [index, block] of (designated ?? []).entries()) {
    for (const outside of block.outsides) {
      const { reference, line } = outside;
      const current = connectorReferences![index]!.references.find(({ written }) => written === reference)?.current;
      if (current === undefined || !directedReferences.has(current)) reader.textWarnings.push(`Outside name ignored: ${reference} on line ${line} has no direction, add the line \`connector ${reference} in\`, \`connector ${reference} out\` or \`connector ${reference} both\``);
      else if (!outsideNames.has(current)) outsideNames.set(current, outside);
    }
  }
  reader.outsideNames = outsideNames;
  const leafFileOf = new Map(reader.leafFiles(schematic, `/${schematic.uuid}`, rootFileName).filter(() => schematic.sheets.length > 0));
  const isSplit = (block: DesignatedBlock) => {
    const files = new Set(block.references.flatMap(({ current }) => (current === undefined ? [] : [leafFileOf.get(current)])));
    return files.size === 1 && !files.has(undefined);
  };
  const useOf = (reference: string) => reader.schematic(leafFileOf.get(reference)!).symbols.flatMap((symbol) => symbol.instances).find((instance) => instance.reference === reference)?.path;
  const firstUse = new Map<string, string | undefined>();
  reader.splits = (designated?.filter(isSplit) ?? []).map((block) => {
    const first = block.references.find(({ current }) => current !== undefined)!.current!;
    if (!firstUse.has(leafFileOf.get(first)!)) firstUse.set(leafFileOf.get(first)!, useOf(first));
    const use = firstUse.get(leafFileOf.get(first)!);
    return {
      ...block,
      references: block.references.filter(({ current }) => {
        if (current === undefined || useOf(current) === use) return true;
        reader.textWarnings.push(`Other use of the sheet: ${current} on "${block.name}", ignored`);
        return false;
      }),
    };
  });
  const text = designated?.filter((block) => !isSplit(block));
  reader.textWarnings.push(...(read?.warnings ?? []));
  const chips = reader.chips(read?.chipLines ?? [], saved);
  reader.connectors = new Map((designated ?? []).flatMap((block) => block.connectors.map((connector) => [connector.reference, connector] as const)));
  const sheets = withRailSources(reader.level(schematic, `/${schematic.uuid}`, [name], text));
  const root = sheets.blocks.length > 0 ? sheets : withRailSources(reader.proposal(schematic, `/${schematic.uuid}`, sheets.path, text));
  const proposal = root === sheets ? reader.rootProposal : root;
  const everyBlock = (level: Level): Block[] => level.blocks.flatMap((block) => [block, ...(block.inside ? everyBlock(block.inside) : [])]);
  const withRole = new Set(everyBlock(root).filter((block) => block.role !== undefined).map((block) => block.name));
  for (const block of text ?? []) if (block.roleParts !== undefined && !withRole.has(block.name)) reader.textWarnings.push(`Role ignored: "${block.name}"`);
  const withCategory = new Set(everyBlock(root).filter((block) => block.category !== undefined).map((block) => block.name));
  for (const block of text ?? []) if (block.category !== undefined && !withCategory.has(block.name)) reader.textWarnings.push(`Category ignored: "${block.name}"`);
  const holders = root.blocks;
  const { title, revision, date, company } = design.titleBlock ?? schematic;
  return { name, ...(read?.purpose === undefined ? {} : { purpose: read.purpose.sentence }), ...(read?.purpose?.isAssumed ? { isPurposeAssumed: true } : {}), ...(read?.explanations === undefined ? {} : { explanations: read.explanations }), ...(design.format === undefined ? {} : { format: design.format }), ...(design.source === 'netlist' ? { isNetlist: true } : {}), titleBlock: { title, revision, date, company }, sheetTitleBlocks: reader.sheetTitleBlocks({ title, revision, date, company }, name), componentCount, componentSummary: componentSummaryOf(componentCount, terminals), terminals, notToOrder: reader.notToOrder, marks: design.marks, root, ...(proposal ? { proposal } : {}), summary: [...summaryOf(root, reader.isPowerMarked, reader.hasUnnamedPowerFlag), ...reader.titleBlockLines({ title, revision, date, company }, name, design.source)], textWarnings: reader.textWarnings, outsideBoxes: reader.outsideBoxes(root.blocks), unknownSources: reader.unknownSources(holders), inventory: reader.inventory, signals: boardSignals(design, marked?.circuit ?? design.circuit, new Set(powerLines.map(({ net }) => net))), chips, content: orderedContent(reader.parts, reader.notToOrder, design.circuit.nets) };
}

export function openBlock(level: Level, blockName: string): Level {
  const inside = level.blocks.find((block) => block.name === blockName)?.inside;
  if (!inside) throw new Error(`Block ${blockName} cannot be opened from ${pathLabel(level)}`);
  return inside;
}

export function goUp(board: Board, level: Level): Level {
  let parent = board.root;
  for (const name of level.path.slice(1, -1)) parent = openBlock(parent, name);
  return parent;
}

export const pathLabel = (level: Level) => level.path.join(' › ');
