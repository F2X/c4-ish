import type { BlockLine, ExchangeSubject, ListRow, PlacedArea, PlacedBlock, PlacedFrame, PlacedLevel, PlacedLink, PlacedOutside, SignalLabel } from '../command/layout.ts';
import type { RolePart } from '../language/blocks-text.ts';
import type { Block, Board, BoardSignal, Component, Level, Link, SharedSignal, Signal, SummaryLine } from '../language/board.ts';
import { type Bit, type Reason, type SignalState, signalKey, simulate, travelOf } from './simulation.ts';

interface View {
  readonly board: Board;
  readonly levels: readonly PlacedLevel[];
}

const SVG = 'http://www.w3.org/2000/svg';
const MARGIN = 24;

const keyOf = (path: readonly string[]) => path.join('\u0000');

const embedded = document.getElementById('c4-ish-views')?.textContent;
const views: Readonly<Record<string, View>> | undefined = embedded ? JSON.parse(embedded) : undefined;
const projectNames = Object.keys(views ?? {});
const requested = new URLSearchParams(location.search).get('project');
const shownProject = requested !== null && projectNames.includes(requested) ? requested : projectNames[0];

let view: View;
let path: readonly string[] = [];
let selected: string | undefined;
let showsOrigin = false;
let showsDetails = false;
let isSimulating = false;
let signalStates: readonly (SignalState | undefined)[] = [];
let signalReasons: readonly (Reason | undefined)[] = [];
const setStates = new Map<string, Bit>();
let lastChange: { readonly key: string; readonly before: Bit | undefined } | undefined;
let playback: { step: number; timer?: ReturnType<typeof setTimeout> } | undefined;
let stepCount = 0;
let canReplay = false;
let currentStepKeys: ReadonlySet<string> = new Set();
let stepWords = '';
let showsBoardFile = false;
let paper: Paper = 'A4';
let boardFile: HTMLElement | undefined;
let isPrinting = false;
let markerScope = '';
let firstFileQuestion: FirstFile | undefined;
let firstFileMessage: { readonly text: string; readonly isFailure?: boolean } | undefined;
let firstFileArea: HTMLElement | undefined;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const created = document.createElement(tag);
  if (text !== undefined) created.textContent = text;
  if (className) created.className = className;
  return created;
}

const DRAWING_FONT_PX: Readonly<Record<string, number | undefined>> = {
  'block-name': 14, 'block-line': 11, 'is-category': 9.5, 'is-role': 12, 'is-port': 10.5, 'is-technology': 10.5, 'is-small': 10, 'is-origin': 10, 'is-assumption': 10,
  'frame-title': 10.5, 'link-label': 11, 'link-names': 11, 'link-kind': 10, 'supply-label': 11, 'supply-name': 12,
};

let drawnFontSizes: number[] | undefined;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
  if (drawnFontSizes && (tag === 'text' || tag === 'tspan')) {
    const size = String(attributes['class']).split(' ').map((name) => DRAWING_FONT_PX[name]).findLast((px) => px !== undefined);
    if (size !== undefined) drawnFontSizes.push(size);
  }
  const created = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) created.setAttribute(name, String(value));
  return created;
}

function levelAt(target: readonly string[]): Level | undefined {
  let level: Level = view.board.root;
  for (const name of target.slice(1)) {
    const inside = level.blocks.find((block) => block.name === name)?.inside;
    if (!inside) return undefined;
    level = inside;
  }
  return level;
}

function levelInAddress(): readonly string[] {
  let named: readonly string[];
  try {
    named = location.hash.slice(1).split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return [];
  }
  if (named.length > 0 && named[0] !== view.board.root.title) return [];
  return levelAt(named) === undefined ? [] : named;
}

const addressOf = (target: readonly string[]) => (target.length === 0 ? location.pathname + location.search : `#${target.map(encodeURIComponent).join('/')}`);

function go(target: readonly string[]): void {
  endPlayback();
  path = target;
  selected = undefined;
  history.pushState(null, '', addressOf(target));
  render();
}

function asButton(target: Element, label: string, action: () => void): void {
  if (isPrinting) return;
  target.setAttribute('role', 'button');
  target.setAttribute('tabindex', '0');
  target.setAttribute('aria-label', label);
  target.addEventListener('click', action);
  target.addEventListener('keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      action();
    }
  });
}

const linkKey = (link: Link) => link.blocks.join('\u0000');
const sharedSignalKey = ({ signal }: SharedSignal) => ['shared signal', ...signal.pins].join('\u0000');

const blockKeyOf = (block: Block) => ['block', block.name].join('\u0000');

const pathOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y], index) => `${index === 0 ? 'M' : (index - 1) % 3 === 0 ? 'C' : ''}${x},${y}`).join(' ');

function arrowHead(): SVGDefsElement {
  const defs = svg('defs', {});
  const marker = svg('marker', { id: `${markerScope}supply-arrow`, viewBox: '0 0 10 10', refX: 10, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 12, markerHeight: 12, orient: 'auto-start-reverse' });
  marker.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', class: 'supply-arrow' }));
  const linkMarkers = (['power', 'signal'] as const).map((kind) => {
    const linkMarker = svg('marker', { id: `${markerScope}link-arrow-${kind}`, viewBox: '0 0 10 10', refX: 10, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 10, markerHeight: 10, orient: 'auto-start-reverse' });
    linkMarker.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', class: `link-arrow is-${kind}` }));
    return linkMarker;
  });
  defs.append(marker, ...linkMarkers);
  return defs;
}

const shapesTemplate = document.getElementById('c4-ish-shapes') as HTMLTemplateElement;

function shapes(placed: PlacedLevel | undefined): { readonly sprite: Node; readonly legend: Element } {
  const parts = shapesTemplate.content.cloneNode(true) as DocumentFragment;
  const legend = parts.querySelector('.legend')!;
  for (const entry of legend.querySelectorAll<HTMLElement>('li[data-legend]')) if (!placed?.legend.includes(entry.dataset['legend'] ?? '')) entry.remove();
  return { sprite: parts.querySelector('svg.sprite')!, legend };
}

function stage(canvas: HTMLElement, legend: Element): HTMLElement {
  const wrapper = element('div', undefined, 'stage');
  wrapper.append(canvas);
  if (legend.querySelector('li')) wrapper.append(legend);
  return wrapper;
}

const SHOW_ORIGIN_ID = 'show-origin';

function originSwitch(): HTMLElement {
  const label = element('label', undefined, 'origin-switch');
  const box = element('input');
  box.type = 'checkbox';
  box.id = SHOW_ORIGIN_ID;
  box.checked = showsOrigin;
  box.addEventListener('change', () => {
    showsOrigin = box.checked;
    render();
    document.getElementById(SHOW_ORIGIN_ID)?.focus();
  });
  label.append(box, ' Show origin');
  return label;
}

const SIMULATE_ID = 'simulate';

function simulateSwitch(): HTMLElement {
  const label = element('label', undefined, 'simulate-switch');
  const box = element('input');
  box.type = 'checkbox';
  box.id = SIMULATE_ID;
  box.checked = isSimulating;
  box.addEventListener('change', () => {
    isSimulating = box.checked;
    endPlayback();
    render();
    document.getElementById(SIMULATE_ID)?.focus();
  });
  label.append(box, ' Simulate');
  return label;
}

const showsNoUnknown = ({ names, pins }: BoardSignal) => names.length === 0 && !view.board.chips.some(({ reference }) => pins.some((pin) => pin.startsWith(`${reference}.`)));

const stateText = (index: number) => {
  const state = signalStates[index];
  if (state === undefined) return showsNoUnknown(view.board.signals[index]!) ? '' : 'unknown';
  return 'value' in state ? `${state.value} (${state.origin})` : state.origin;
};

const detailedStateText = (index: number) => {
  const state = signalStates[index];
  return state?.origin === 'not driven' ? `${stateText(index)}: ${state.cutOffs.map(({ output, by }) => `${output} cut off by ${by}`).join(', ')}` : stateText(index);
};

function reasonText(reason: Reason | undefined): string {
  if (reason === undefined) return '';
  if (reason.kind === 'stopped') return `stopped by ${reason.parts.join(', ')}`;
  if (reason.kind === 'pulled') return `pulled by ${reason.pulls.map(({ resistor, toward }) => `${resistor} toward ${toward}`).join(', ')}`;
  return reason.sources.map(({ pin, value }) => (pin === undefined ? `set to ${value}` : `${pin} at ${value}`)).join(', ');
}

const indexOfSignal = (signal: Pick<Signal, 'pins'>) => view.board.signals.findIndex((candidate) => candidate.pins.includes(signal.pins[0] ?? ''));

const withState = (name: string, signal: Pick<Signal, 'pins'>) => {
  const text = stateText(indexOfSignal(signal));
  return text === '' ? name : `${name} · ${text}`;
};

const statedSignals = ({ signals, foldedCount }: SignalLabel) => ({ names: signals.map((signal) => withState(signal.name, signal)), folded: foldedCount > 0 ? [`+${foldedCount}`] : [] });

function stateOfRail(net: string): string {
  const texts = new Set(view.board.signals.flatMap((signal, index) => (signal.names.includes(net) ? [stateText(index)] : [])));
  const [text = 'unknown'] = texts;
  return texts.size > 1 ? 'unknown' : text;
}

function changeInput(key: string, value: Bit | undefined): void {
  if (setStates.get(key) === value) return;
  endPlayback();
  lastChange = { key, before: setStates.get(key) };
  if (value === undefined) setStates.delete(key);
  else setStates.set(key, value);
}

const setButtonId = (value: Bit, key: string) => `set-${value}-${key}`;

function stateButton(text: string, id: string, label: string, action: () => void, focusedId = id): HTMLButtonElement {
  const button = element('button', text, 'state-button');
  button.type = 'button';
  button.id = id;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', () => {
    action();
    render();
    document.getElementById(focusedId)?.focus();
  });
  return button;
}

function stateButtons(signal: Signal, name: string): HTMLButtonElement[] {
  const key = signalKey(signal.pins);
  const setState = setStates.get(key);
  const buttons = ([0, 1] as const).map((value) => {
    const button = stateButton(String(value), setButtonId(value, key), `Set ${name} to ${value}`, () => changeInput(key, value));
    button.setAttribute('aria-pressed', String(setState === value));
    return button;
  });
  if (setState === undefined) return buttons;
  return [...buttons, stateButton('Remove', `remove-${key}`, `Remove the state of ${name}`, () => changeInput(key, undefined), setButtonId(setState, key))];
}

function followedSignal(former: BoardSignal, formerSignals: readonly BoardSignal[]): BoardSignal | undefined {
  const isNamesake = (signal: BoardSignal) => signal.names.some((name) => former.names.includes(name));
  const namesakes = view.board.signals.filter(isNamesake);
  const onSamePins = namesakes.find((signal) => signal.pins.some((pin) => former.pins.includes(pin)));
  if (onSamePins) return onSamePins;
  return namesakes.length === 1 && formerSignals.filter(isNamesake).length === 1 ? namesakes[0] : undefined;
}

function followInputs(formerSignals: readonly BoardSignal[]): void {
  const keyNow = (key: string) => {
    const former = formerSignals.find((signal) => signalKey(signal.pins) === key);
    const followed = former && followedSignal(former, formerSignals);
    return followed && followed.held === undefined ? signalKey(followed.pins) : undefined;
  };
  const kept = [...setStates].flatMap(([key, value]) => {
    const now = keyNow(key);
    return now === undefined ? [] : [[now, value] as const];
  });
  setStates.clear();
  for (const [key, value] of kept) setStates.set(key, value);
  const changed = lastChange && keyNow(lastChange.key);
  lastChange = changed === undefined ? undefined : { key: changed, before: lastChange!.before };
}

function signalRow(signal: Signal, shownPins: readonly string[] = signal.pins): HTMLTableRowElement {
  const row = element('tr');
  const name = signal.name ? [signal.feedbackName ?? signal.name, ...signal.otherNames].join(' = ') : 'Unnamed signal';
  const cell = element('td');
  cell.append(element('span', name, 'signal-name'));
  row.append(cell, element('td', shownPins.join(', ')));
  if (!isSimulating) return row;
  const isHeld = view.board.signals.some((candidate) => candidate.held !== undefined && candidate.pins.includes(signal.pins[0] ?? ''));
  if (signal.name && !isHeld) {
    const buttons = element('span', undefined, 'state-buttons');
    buttons.append(...stateButtons(signal, name));
    cell.append(buttons);
  }
  const index = indexOfSignal(signal);
  const stateCell = element('td', detailedStateText(index), 'signal-state');
  if (signalStates[index]?.origin === 'not driven') stateCell.setAttribute('data-wraps', '');
  row.append(stateCell, element('td', reasonText(signalReasons[index]), 'signal-reason'));
  return row;
}

interface GivenSignal {
  readonly key: string;
  readonly signal: Signal;
  readonly index: number;
}

const givenAt = (key: string, signals: readonly Signal[]): GivenSignal[] => signals.map((signal) => ({ key, signal, index: indexOfSignal(signal) }));

const givenOutside = (placed: PlacedLevel | undefined) =>
  (placed?.links ?? []).flatMap((link) => {
    const box = view.board.outsideBoxes.find((candidate) => candidate.reference === link.outside);
    return box ? givenAt(outsideKey(box.reference), box.selection) : [];
  });

const givenInside = (level: Level) => [
  ...level.links.flatMap((link) => givenAt(linkKey(link), link.selection)),
  ...level.sharedSignals.flatMap((shared) => givenAt(sharedSignalKey(shared), [shared.signal])),
  ...level.blocks.flatMap((block) => givenAt(blockKeyOf(block), block.innerSelection)),
];

const nameInStep = ({ name, feedbackName, pins }: Signal) => feedbackName ?? name ?? [...pins].sort((first, second) => first.localeCompare(second, 'en', { numeric: true })).join(' – ');

function replayLastChange(given: readonly GivenSignal[]): void {
  canReplay = false;
  currentStepKeys = new Set();
  stepWords = '';
  if (!isSimulating || lastChange === undefined) return;
  const { key, before } = lastChange;
  const inputsBefore = new Map(setStates);
  if (before === undefined) inputsBefore.delete(key);
  else inputsBefore.set(key, before);
  const { states: statesBefore, reasons: reasonsBefore } = simulate(view.board, inputsBefore);
  const start = view.board.signals.findIndex((signal) => signalKey(signal.pins) === key);
  const travel = travelOf(view.board, statesBefore, signalStates, start);
  const steps = travel
    .map((indexes, distance) => ({ distance, signals: indexes.flatMap((index) => given.filter((signal) => signal.index === index)) }))
    .filter(({ signals }) => signals.length > 0);
  stepCount = steps.length;
  canReplay = steps.some(({ signals }) => signals.some(({ index }) => index !== start));
  const current = playback && steps[playback.step];
  if (!current) return;
  const notReached = new Set(travel.slice(current.distance + 1).flat());
  signalStates = signalStates.map((state, index) => (notReached.has(index) ? statesBefore[index] : state));
  signalReasons = signalReasons.map((reason, index) => (notReached.has(index) ? reasonsBefore[index] : reason));
  currentStepKeys = new Set(current.signals.map((signal) => signal.key));
  const words = new Map(current.signals.map(({ index, signal }) => [index, withState(nameInStep(signal), signal)]));
  stepWords = `Step ${playback!.step + 1} of ${steps.length}: ${[...words.values()].join(', ')}`;
}

const PLAY_ID = 'play';
const BACKWARD_ID = 'backward';
const FORWARD_ID = 'forward';
const STOP_ID = 'stop';
const STEP_DURATION_MS = 1000;

function endPlayback(): void {
  clearTimeout(playback?.timer);
  playback = undefined;
}

function awaitNextStep(): void {
  playback!.timer = setTimeout(() => {
    if (playback!.step + 1 < stepCount) {
      playback!.step += 1;
      awaitNextStep();
    } else endPlayback();
    renderKeepingFocus();
  }, STEP_DURATION_MS);
}

function renderKeepingFocus(): void {
  const focused = document.activeElement;
  renderAtStep();
  if (!focused || focused === document.body) return;
  const sameText = focused.id ? undefined : [...document.querySelectorAll<HTMLElement>(focused.tagName)].find((candidate) => candidate.textContent === focused.textContent);
  if (sameText) sameText.focus({ preventScroll: true });
  else focusButton(focused.id);
}

function renderAtStep(): void {
  render();
  for (const mark of document.getElementsByClassName('is-current-step')) mark.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function focusButton(id: string): void {
  const again = document.getElementById(id) as HTMLElement | null;
  (again && !(again as HTMLButtonElement).disabled ? again : document.getElementById(playback ? STOP_ID : PLAY_ID))?.focus({ preventScroll: true });
}

function playbackButton(id: string, text: string, isDisabled: boolean, action: () => void): HTMLButtonElement {
  const button = element('button', text, 'playback-button');
  button.type = 'button';
  button.id = id;
  button.disabled = isDisabled;
  button.addEventListener('click', action);
  return button;
}

function playbackButtons(): HTMLButtonElement[] {
  if (!isSimulating) return [];
  const play = playbackButton(PLAY_ID, 'Play', !canReplay, () => {
    const isPaused = playback !== undefined && playback.timer === undefined;
    if (!isPaused) {
      endPlayback();
      playback = { step: 0 };
    }
    awaitNextStep();
    renderAtStep();
    focusButton(PLAY_ID);
  });
  const stepBy = (id: string, text: string, offset: 1 | -1) => {
    const target = (playback?.step ?? 0) + offset;
    return playbackButton(id, text, !playback || target < 0 || target >= stepCount, () => {
      endPlayback();
      playback = { step: target };
      renderAtStep();
      focusButton(id);
    });
  };
  const stop = playbackButton(STOP_ID, 'Stop', !playback, () => {
    endPlayback();
    renderAtStep();
    focusButton(PLAY_ID);
  });
  return [play, stepBy(BACKWARD_ID, 'Backward', -1), stepBy(FORWARD_ID, 'Forward', 1), stop];
}

function removeAllButton(): HTMLButtonElement[] {
  if (!isSimulating) return [];
  const button = playbackButton('remove-all', 'Remove all', setStates.size === 0, () => {
    setStates.clear();
    lastChange = undefined;
    endPlayback();
    render();
    document.getElementById(SIMULATE_ID)?.focus({ preventScroll: true });
  });
  return [button];
}

const stepClass = (key: string) => (currentStepKeys.has(key) ? ' is-current-step' : '');

const linkId = (key: string) => `link-${key.replaceAll('\u0000', ' – ')}`;

const linkClass = (key: string) => `link${selected === key ? ' is-selected' : ''}${stepClass(key)}`;

const stepCasing = (key: string, d: string) => (currentStepKeys.has(key) ? [svg('path', { d, class: 'step-casing' }), svg('path', { d, class: 'step-gap' })] : []);

const DETAILS_ID = 'details-panel';

function detailsToggle(): HTMLButtonElement {
  const toggle = element('button', '☰ Details', 'details-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', DETAILS_ID);
  toggle.addEventListener('click', () => {
    showsDetails = !showsDetails;
    if (!showsDetails) selected = undefined;
    render();
    document.querySelector<HTMLElement>('.details-toggle')?.focus();
  });
  return toggle;
}

function foldDetails(main: HTMLElement, side: HTMLElement, toggle: HTMLButtonElement): void {
  side.id = DETAILS_ID;
  side.hidden = !showsDetails;
  main.classList.toggle('is-folded', !showsDetails);
  toggle.setAttribute('aria-expanded', String(showsDetails));
}

const drawnLevel = (placed: PlacedLevel) => (showsOrigin && placed.withOrigin ? placed.withOrigin : placed);

const PICTOGRAM_SIZE = 14;

const BOX_PADDING = 12;
const BAR_WIDTH = 8;
const ASSUMPTION_FRAME = { width: 72, height: 13, padding: 4 };

function boxText(group: SVGGElement, placedBlock: PlacedBlock, title: string): void {
  const top = placedBlock.y - placedBlock.height / 2;
  const left = placedBlock.x - placedBlock.width / 2 + BOX_PADDING + (placedBlock.shape.hasBar ? BAR_WIDTH : 0);
  const isHeader = (line: BlockLine) => line.kind === 'category' || line.isInHeader === true;
  const headers = placedBlock.lines.filter(isHeader);
  const body = placedBlock.lines.filter((line) => !isHeader(line));
  const drawLine = (line: BlockLine, y: number) => {
    const indent = line.pictogram === undefined ? 0 : PICTOGRAM_SIZE + 4;
    const isAssumption = line.kind === 'assumption';
    if (isAssumption) group.append(svg('path', { d: `M${left},${y - 10}h${ASSUMPTION_FRAME.width}v${ASSUMPTION_FRAME.height}h${-ASSUMPTION_FRAME.width}z`, class: 'assumption-frame' }));
    const text = svg('text', { x: left + (isAssumption ? ASSUMPTION_FRAME.padding : indent), y, class: `block-line is-${line.kind}` });
    text.textContent = line.text;
    group.append(text);
    if (line.pictogram !== undefined) {
      const icon = svg('svg', { x: left, y: y - 11, width: PICTOGRAM_SIZE, height: PICTOGRAM_SIZE, class: 'pictogram' });
      icon.append(svg('use', { href: `#i-${line.pictogram}` }));
      group.append(icon);
    }
  };
  headers.forEach((line, index) => drawLine(line, top + 20 + index * 14));
  const heading = svg('text', { x: left, y: top + 22 + headers.length * 14, class: 'block-name' });
  heading.textContent = title;
  group.append(heading);
  body.forEach((line, index) => drawLine(line, top + 40 + (headers.length + index) * 14));
}

const WATERMARK_SIZE = 40;

function watermark(pictogram: string, right: number, bottom: number): SVGElement {
  const mark = svg('svg', { x: right - WATERMARK_SIZE - 8, y: bottom - WATERMARK_SIZE - 6, width: WATERMARK_SIZE, height: WATERMARK_SIZE, class: 'watermark', 'aria-hidden': 'true' });
  mark.append(svg('use', { href: `#i-${pictogram}` }));
  return mark;
}

const outsideKey = (reference: string) => `outside\u0000${reference}`;

const LABEL_LINE_HEIGHT = 13;

const LABEL_CHARACTER_WIDTH = 6.6;

const labelWidth = (rows: readonly string[]) => Math.max(...rows.map((row) => row.length)) * LABEL_CHARACTER_WIDTH + 8;

const overlaps = (first: PlacedArea, second: PlacedArea) => Math.abs(first.x - second.x) < (first.width + second.width) / 2 && Math.abs(first.y - second.y) < (first.height + second.height) / 2;

function clearSpot([x, y]: readonly [number, number], rows: readonly string[], taken: PlacedArea[]): readonly [number, number] {
  const area = { x, y: y + 4, width: labelWidth(rows), height: rows.length * LABEL_LINE_HEIGHT + 4 };
  const beside = taken.filter((other) => overlaps(area, other)).flatMap((other) => [-1, 1].map((side) => other.x + (side * (other.width + area.width)) / 2 + side));
  const spot = [x, ...beside.sort((first, second) => Math.abs(first - x) - Math.abs(second - x))].find((candidate) => !taken.some((other) => overlaps({ ...area, x: candidate }, other))) ?? x;
  taken.push({ ...area, x: spot });
  return [spot, y];
}

function clearHeight(x: number, y: number, text: string, taken: PlacedArea[]): number {
  const area = { x, y, width: labelWidth([text]), height: LABEL_LINE_HEIGHT };
  while (taken.some((other) => overlaps(area, other))) area.y -= LABEL_LINE_HEIGHT;
  taken.push(area);
  return area.y;
}

function linkLabel(middle: readonly [number, number], lines: readonly string[], kindLine: string, area?: PlacedArea): SVGGElement {
  const rows = [...lines.map((text) => ({ text, kind: 'names' })), { text: kindLine, kind: 'kind' }];
  const top = middle[1] + 4 - ((rows.length - 1) * LABEL_LINE_HEIGHT) / 2;
  const width = labelWidth(rows.map((row) => row.text));
  const group = svg('g', {});
  const background = area ?? { x: middle[0], y: top - LABEL_LINE_HEIGHT + 1 + (rows.length * LABEL_LINE_HEIGHT + 4) / 2, width, height: rows.length * LABEL_LINE_HEIGHT + 4 };
  group.append(svg('rect', { x: background.x - background.width / 2, y: background.y - background.height / 2, width: background.width, height: background.height, rx: 3, class: 'label-background' }));
  const label = svg('text', { x: middle[0], y: top, class: 'link-label', 'text-anchor': 'middle' });
  rows.forEach((line, index) => {
    const row = svg('tspan', { x: middle[0], dy: index === 0 ? 0 : LABEL_LINE_HEIGHT, class: `link-${line.kind}` });
    row.textContent = line.text;
    label.append(row);
  });
  group.append(label);
  return group;
}

function labelledLink(link: PlacedLink, between: string, taken: PlacedArea[]): { readonly label: string; readonly drawn?: SVGGElement } {
  const stated = isSimulating ? statedSignals(link.signalLabel) : undefined;
  const lines = stated ? [...stated.names, ...stated.folded] : link.lines;
  const text = stated ? [...lines, link.kindLine].join(', ') : link.text;
  const middle = link.label ?? link.points[Math.floor(link.points.length / 2)];
  const drawn = middle && (stated ? linkLabel(clearSpot(middle, [...lines, link.kindLine], taken), lines, link.kindLine) : linkLabel(middle, lines, link.kindLine, link.labelBox));
  return { label: `Link ${between}: ${text}`, ...(drawn ? { drawn } : {}) };
}

function outsideLink(link: PlacedLink, taken: PlacedArea[]): SVGGElement {
  const key = outsideKey(link.outside ?? '');
  const d = pathOf(link.points);
  const group = svg('g', { id: linkId(key), class: linkClass(key) });
  const ends = {
    ...(link.arrowheads.includes(link.blocks[0]) ? { 'marker-start': `url(#${markerScope}link-arrow-${link.kind})` } : {}),
    ...(link.arrowheads.includes(link.blocks[1]) ? { 'marker-end': `url(#${markerScope}link-arrow-${link.kind})` } : {}),
  };
  group.append(svg('path', { d, class: 'link-hit' }), ...stepCasing(key, d), svg('path', { d, class: `link-line is-${link.stroke} is-${link.kind}${link.isDotted ? ' is-dotted' : ''}${link.isDashed ? ' is-dashed' : ''}`, ...ends }));
  const { label, drawn } = labelledLink(link, link.blocks.join(' – '), taken);
  if (drawn) group.append(drawn);
  asButton(group, label, () => {
    selected = selected === key ? undefined : key;
    render();
  });
  return group;
}

function outsideBox(box: PlacedOutside): SVGGElement {
  const group = svg('g', { class: 'block is-outside' });
  group.append(svg('rect', { x: box.x - box.width / 2, y: box.y - box.height / 2, width: box.width, height: box.height, rx: 8 }));
  boxText(group, box, box.name);
  return group;
}

const FRAME_TITLE_CHARACTER = 7.6;

function boardFrame(frame: PlacedFrame): SVGGElement {
  const group = svg('g', { class: 'board-frame' });
  group.append(svg('rect', { x: frame.x - frame.width / 2, y: frame.y - frame.height / 2, width: frame.width, height: frame.height, rx: 12 }));
  const title = svg('text', { x: frame.x, y: frame.y - frame.height / 2 + 20, class: 'frame-title' });
  title.textContent = frame.title;
  const icon = svg('svg', { x: frame.x - (frame.title.length * FRAME_TITLE_CHARACTER) / 2 - 18, y: frame.y - frame.height / 2 + 9, width: 13, height: 13, class: 'frame-pictogram', 'aria-hidden': 'true' });
  icon.append(svg('use', { href: '#i-board' }));
  group.append(icon, title);
  return group;
}

function asBlockToggle(group: SVGGElement, block: Block): void {
  const key = blockKeyOf(block);
  const id = `block-details-${block.name}`;
  group.setAttribute('id', id);
  group.setAttribute('aria-expanded', String(selected === key));
  asButton(group, `Details of ${block.name}`, () => {
    selected = selected === key ? undefined : key;
    hideBlockPopover();
    render();
    dismissedBlock = block.name;
    document.getElementById(id)?.focus();
  });
}

const openableName = (name: string) => (isPrinting ? name : `${name} ›`);

function drawLevel(level: Level, shown: PlacedLevel): SVGSVGElement {
  const placed = drawnLevel(shown);
  const width = placed.width + MARGIN * 2;
  const height = placed.height + MARGIN * 2;
  const drawing = svg('svg', { viewBox: `${-MARGIN} ${-MARGIN} ${width} ${height}`, width, height, class: 'drawing' });
  drawing.setAttribute('aria-label', `Blocks of ${level.path.join(' › ')}`);

  drawing.append(arrowHead());
  if (placed.frame) drawing.append(boardFrame(placed.frame));
  for (const rail of placed.supplies ?? []) {
    const group = svg('g', { class: 'supply' });
    const title = svg('title', {});
    title.textContent = `${rail.text}${rail.sources.length > 0 ? `: from ${rail.sources.join(', ')}` : ''} to ${rail.receivers.join(', ')}`;
    group.append(title);
    for (const line of rail.lines) {
      const d = pathOf(line.points) + (line.end ? ` L${line.end[0]},${line.end[1]}` : '');
      group.append(svg('path', { d, class: 'supply-line', ...(!line.isSource && rail.arrowheads.includes(line.block) ? { 'marker-end': `url(#${markerScope}supply-arrow)` } : {}) }));
    }
    if (rail.bus) group.append(svg('path', { d: `M${rail.bus.left},${rail.bus.y} H${rail.bus.right}`, class: 'supply-line' }));
    else if (rail.hasPoint) group.append(svg('circle', { cx: rail.x, cy: rail.y, r: 4, class: 'supply-point' }));
    for (const branch of rail.branches) group.append(svg('circle', { cx: branch.point[0], cy: branch.point[1], r: 4.5, class: 'branch-dot' }));
    const label = rail.bus ? svg('text', { x: rail.x + 8, y: rail.y + 4, class: 'supply-label', 'text-anchor': 'start' }) : svg('text', { x: rail.x, y: rail.y - 9, class: 'supply-label', 'text-anchor': 'middle' });
    const name = svg('tspan', { class: 'supply-name' });
    name.textContent = rail.net;
    label.append(name, `${rail.text.slice(rail.net.length)}${isSimulating ? ` · ${stateOfRail(rail.net)}` : ''}`);
    group.append(label);
    drawing.append(group);
  }

  const taken: PlacedArea[] = [];
  for (const placedLink of placed.links) {
    if (placedLink.outside !== undefined) {
      drawing.append(outsideLink(placedLink, taken));
      continue;
    }
    const link = level.links.find((candidate) => linkKey(candidate) === placedLink.blocks.join('\u0000'));
    if (!link) continue;
    const points = placedLink.points;
    const d = pathOf(points);
    const group = svg('g', { id: linkId(linkKey(link)), class: linkClass(linkKey(link)) });
    const ends = {
      ...(placedLink.arrowheads.includes(placedLink.blocks[0]) ? { 'marker-start': `url(#${markerScope}link-arrow-${placedLink.kind})` } : {}),
      ...(placedLink.arrowheads.includes(placedLink.blocks[1]) ? { 'marker-end': `url(#${markerScope}link-arrow-${placedLink.kind})` } : {}),
    };
    group.append(svg('path', { d, class: 'link-hit' }), ...stepCasing(linkKey(link), d), svg('path', { d, class: `link-line is-${placedLink.stroke} is-${placedLink.kind}${placedLink.isDotted ? ' is-dotted' : ''}${placedLink.isDashed ? ' is-dashed' : ''}`, ...ends }));
    const { label, drawn } = labelledLink(placedLink, link.blocks.join(' – '), taken);
    if (drawn) group.append(drawn);
    asButton(group, label, () => {
      selected = selected === linkKey(link) ? undefined : linkKey(link);
      render();
    });
    drawing.append(group);
  }

  placed.sharedSignals.forEach((point, index) => {
    const shared = level.sharedSignals[index];
    if (!shared) return;
    const key = sharedSignalKey(shared);
    const group = svg('g', { id: linkId(key), class: linkClass(key) });
    for (const line of point.lines) group.append(...stepCasing(key, pathOf(line.points)));
    for (const line of point.lines) {
      const d = pathOf(line.points);
      group.append(svg('path', { d, class: 'link-hit' }), svg('path', { d, class: 'link-line' }));
    }
    group.append(svg('circle', { cx: point.x, cy: point.y, r: 6, class: 'shared-point' }));
    if (currentStepKeys.has(key)) group.append(svg('circle', { cx: point.x, cy: point.y, r: 11, class: 'step-ring' }));
    const text = isSimulating ? withState(point.text, shared.signal) : point.text;
    const y = isSimulating ? clearHeight(point.x, point.y - 11, text, taken) : point.y - 11;
    const label = svg('text', { x: point.x, y, class: 'link-label is-shared', 'text-anchor': 'middle' });
    label.textContent = text;
    group.append(label);
    asButton(group, `Signal ${text} shared by ${shared.blocks.join(', ')}`, () => {
      selected = selected === key ? undefined : key;
      render();
    });
    drawing.append(group);
  });

  for (const placedBlock of placed.blocks) {
    const block = level.blocks.find((candidate) => candidate.name === placedBlock.name);
    if (!block) continue;
    const x = placedBlock.x - placedBlock.width / 2;
    const y = placedBlock.y - placedBlock.height / 2;
    const canOpen = block.inside !== undefined && block.inside.blocks.length > 0;
    const classes = ['block', placedBlock.category === undefined ? '' : `category-${placedBlock.category.name}`, placedBlock.shape.border === 'very-thick' ? 'shape-very-thick' : '', block.isProposed ? 'is-proposed' : '', block.changedIn ? 'is-changed' : '', canOpen ? 'can-open' : 'can-show', isSimulating && selected === blockKeyOf(block) ? 'is-selected' : ''];
    const group = svg('g', { class: `${classes.filter(Boolean).join(' ')}${stepClass(blockKeyOf(block))}` });
    group.append(svg('rect', { x, y, width: placedBlock.width, height: placedBlock.height, rx: placedBlock.shape.corners === 'rounded' ? 14 : 0, class: 'box' }));
    if (placedBlock.shape.hasBar) group.append(svg('rect', { x, y, width: 8, height: placedBlock.height, class: 'category-bar' }));
    if (currentStepKeys.has(blockKeyOf(block))) group.append(svg('rect', { x: x - 6, y: y - 6, width: placedBlock.width + 12, height: placedBlock.height + 12, rx: placedBlock.shape.corners === 'rounded' ? 18 : 0, class: 'step-ring' }));
    const categoryPictogram = placedBlock.lines.find((line) => line.kind === 'category')?.pictogram;
    if (categoryPictogram !== undefined) group.append(watermark(categoryPictogram, x + placedBlock.width, y + placedBlock.height));
    const holdsConnector = placedBlock.lines.some((line) => line.kind === 'port');
    if (holdsConnector && categoryPictogram !== 'plug') group.append(watermark('plug', x + placedBlock.width, categoryPictogram === undefined ? y + placedBlock.height : y + WATERMARK_SIZE + 14));
    boxText(group, placedBlock, canOpen ? openableName(block.name) : block.name);
    if (canOpen) asButton(group, `Open ${block.name}`, () => go([...level.path, block.name]));
    else if (isSimulating) asBlockToggle(group, block);
    else if (!isPrinting) {
      group.setAttribute('tabindex', '0');
      group.setAttribute('aria-label', block.name);
    }
    group.setAttribute('aria-describedby', POPOVER_ID);
    const show = () => {
      if (dismissedBlock !== block.name) showBlockPopover(group, `${block.name} · ${block.components.length} components`, isSimulating ? statedDetails(block, placedBlock.details) : placedBlock.details, canOpen ? 'Click to open its blocks' : undefined);
    };
    const leave = () => {
      dismissedBlock = undefined;
      hidePopoverSoon();
    };
    group.addEventListener('mouseenter', show);
    group.addEventListener('focus', show);
    group.addEventListener('mouseleave', leave);
    group.addEventListener('blur', leave);
    drawing.append(group);
  }
  for (const box of placed.outside) drawing.append(outsideBox(box));
  return drawing;
}

function drawBoardLevel(shown: PlacedLevel): SVGSVGElement {
  const placed = drawnLevel(shown);
  const width = placed.width + MARGIN * 2;
  const height = placed.height + MARGIN * 2;
  const drawing = svg('svg', { viewBox: `${-MARGIN} ${-MARGIN} ${width} ${height}`, width, height, class: 'drawing' });
  drawing.setAttribute('aria-label', placed.title);
  drawing.append(arrowHead());
  const taken: PlacedArea[] = [];
  for (const link of placed.links) drawing.append(outsideLink(link, taken));
  for (const box of placed.outside) drawing.append(outsideBox(box));
  for (const box of placed.blocks) {
    const group = svg('g', { class: 'block can-open' });
    group.append(svg('rect', { x: box.x - box.width / 2, y: box.y - box.height / 2, width: box.width, height: box.height, rx: 8 }));
    boxText(group, box, openableName(box.name));
    group.append(watermark('board', box.x + box.width / 2, box.y + box.height / 2));
    asButton(group, `Open the blocks of ${box.name}`, () => go(view.board.root.path));
    drawing.append(group);
  }
  return drawing;
}

function boardSelectionPanel(placed: PlacedLevel): HTMLElement | undefined {
  const link = placed.links.find((candidate) => outsideKey(candidate.outside ?? '') === selected);
  const box = view.board.outsideBoxes.find((candidate) => candidate.reference === link?.outside);
  return link && box && signalsPanel(link.blocks, box.selection);
}

const BLOCKS_TEXT_GUIDE = 'https://f2x.github.io/c4-ish/reference/blocks-text/';

function emptyNotice(notice: string): HTMLElement {
  const paragraph = element('p', undefined, 'empty');
  const parts = notice.split('`');
  parts.forEach((part, index) => paragraph.append(index % 2 === 1 ? element('code', part) : part));
  if (parts.length > 1) {
    const guide = element('a', 'How to write it ›', 'guide');
    guide.href = BLOCKS_TEXT_GUIDE;
    guide.target = '_blank';
    guide.rel = 'noopener';
    paragraph.append('. ', guide);
  }
  return paragraph;
}

function columnProse(segments: PlacedLevel['columns'][number]['segments']): HTMLParagraphElement {
  const paragraph = element('p', undefined, 'prose');
  paragraph.append(...segmentNodes(segments));
  return paragraph;
}

function columnsSection(placed: PlacedLevel): HTMLElement {
  const section = element('section', undefined, 'columns');
  for (const column of placed.columns) {
    const panel = element('div', undefined, 'panel');
    panel.append(element('h2', column.title));
    panel.append(column.sentences.length === 0 ? emptyNotice(column.emptyNotice) : columnProse(column.segments));
    section.append(panel);
  }
  return section;
}

type Paper = 'A4' | 'A3';

const PAPERS: Readonly<Record<Paper, { readonly width: number; readonly height: number }>> = { A4: { width: 297, height: 210 }, A3: { width: 420, height: 297 } };
const ROUNDING_ROOM_MM = 1;

const levelTitle = (levelPath: readonly string[]) => [view.levels.find((candidate) => candidate.path.length === 0)!.title, ...levelPath].join(' › ');

interface FilePage {
  readonly title: string;
  readonly content: () => readonly Node[];
}

const FILE_MARGIN_MM = 10;
const FILE_GAP_MM = 3;
const TITLE_MM = 7;
const PAGE_NUMBER_MM = 6;
const NOTE_MM = 6;
const FLOAT_ERROR_MM = 0.001;
const LEGEND_ENTRY_MM = 55;
const LEGEND_ROW_MM = 8;
const LEGEND_FRAME_MM = 3;
const LIST_LINE_MM = 4;
const LIST_ROW_PADDING_MM = 1.3;
const LIST_CELL_PADDING_MM = 4;
const LIST_CHARACTER_MM = 1.75;
const LIST_COLUMNS = [['Between', 0.5], ['Exchanged', 0.38], ['Kind', 0.12]] as const;
const COMPONENT_COLUMNS = [['Reference', 0.14], ['Value', 0.26], ['Footprint', 0.6]] as const;
const CHECK_COLUMNS = [['Level', 0.12], ['Point', 0.8], ['Page', 0.08]] as const;
const PART_COLUMNS = [['Quantity', 0.1], ['References', 0.2], ['Value', 0.2], ['Footprint', 0.5]] as const;
const HEADING_CHARACTER_MM = 2.5;
const HEADING_LINE_MM = 5;
const BLOCK_LIST_GAP_MM = 1;
const COVER_CHARACTER_MM = 2.6;
const COVER_HEADING_MM = 7.5;
const COVER_CONTINUED = 'Cover, continued';

const pageHeight = () => PAPERS[paper].height - ROUNDING_ROOM_MM;
const contentWidth = () => PAPERS[paper].width - 2 * FILE_MARGIN_MM;

const stacked = (heights: readonly number[]) => heights.reduce((total, height) => total + height, FILE_GAP_MM * (heights.length - 1));
const fitsOnPage = (heights: readonly number[]) => stacked(heights) <= pageHeight() - 2 * FILE_MARGIN_MM + FLOAT_ERROR_MM;

function wrappedLineCount(text: string, characters: number): number {
  let count = 1;
  let used = 0;
  for (const word of text.split(' ')) {
    if (used > 0 && used + 1 + word.length <= characters) used += 1 + word.length;
    else {
      if (used > 0) count += 1;
      count += Math.ceil(word.length / characters) - 1;
      used = word.length % characters || characters;
    }
  }
  return count;
}

type Columns = readonly (readonly [string, number])[];

const lineCount = (text: string, widthMm: number, characterMm: number) => wrappedLineCount(text, Math.floor(widthMm / characterMm));

function rowHeight(columns: Columns, cells: readonly string[]): number {
  const lines = columns.map(([, share], index) => lineCount(cells[index]!, contentWidth() * share - LIST_CELL_PADDING_MM, LIST_CHARACTER_MM));
  return Math.max(...lines) * LIST_LINE_MM + LIST_ROW_PADDING_MM;
}

const HEADER_ROW_MM = LIST_LINE_MM + LIST_ROW_PADDING_MM;

const tableHeight = (columns: Columns, rows: readonly (readonly string[])[]) => rows.reduce((total, cells) => total + rowHeight(columns, cells), HEADER_ROW_MM);

function tableOf(columns: Columns, rows: readonly (readonly string[])[], className: string): HTMLTableElement {
  const table = element('table', undefined, className);
  const head = element('tr');
  head.append(...columns.map(([title]) => element('th', title)));
  table.append(head);
  for (const cells of rows) {
    const line = element('tr');
    line.append(...cells.map((cell) => element('td', cell)));
    table.append(line);
  }
  return table;
}

const linkCells = ({ between, exchanged, kind }: ListRow) => [between, exchanged, kind];

const listHeight = (rows: readonly ListRow[]) => (rows.length === 0 ? NOTE_MM : tableHeight(LIST_COLUMNS, rows.map(linkCells)));

const listContent = (rows: readonly ListRow[]) => (rows.length === 0 ? element('p', 'No exchange at this level') : tableOf(LIST_COLUMNS, rows.map(linkCells), 'file-list'));

function inPages<Row>(rows: readonly Row[], heightOf: (chunk: readonly Row[]) => number): readonly (readonly Row[])[] {
  const chunks: Row[][] = [[]];
  for (const row of rows) {
    const chunk = chunks.at(-1)!;
    if (chunk.length === 0 || fitsOnPage([TITLE_MM, heightOf([...chunk, row]), PAGE_NUMBER_MM])) chunk.push(row);
    else chunks.push([row]);
  }
  return chunks;
}

function printedLegend(placed: PlacedLevel): { readonly nodes: readonly Element[]; readonly heights: readonly number[] } {
  const { legend } = shapes(placed);
  legend.className = 'legend';
  if (placed.legend.length === 0) return { nodes: [], heights: [] };
  const rowCount = Math.ceil(placed.legend.length / Math.floor(contentWidth() / LEGEND_ENTRY_MM));
  return { nodes: [legend], heights: [LEGEND_FRAME_MM + rowCount * LEGEND_ROW_MM] };
}

interface DrawnLevel {
  readonly title: string;
  readonly placed: PlacedLevel;
  readonly draw: () => SVGSVGElement;
  readonly notice?: string;
}

function drawnLevelOf(placed: PlacedLevel): DrawnLevel | { readonly missing: string } {
  const title = levelTitle(placed.path);
  if (placed.path.length === 0) {
    if (view.board.outsideBoxes.length === 0) return { missing: `${title}: nothing outside the board, no page` };
    return { title, placed, draw: () => drawBoardLevel(placed) };
  }
  const level = levelAt(placed.path)!;
  if (level.blocks.length === 0) return { missing: `${placed.path.slice(1).join(' › ') || placed.path[0]}: no blocks inside, no page` };
  return { title, placed, draw: () => drawLevel(level, placed), ...(level.notice === undefined ? {} : { notice: level.notice }) };
}

const PRINTED_LINE_MM = 5.52;
const PRINTED_LEGEND_ROW_MM = 7.92;
const PRINTED_LEGEND_TITLE_MM = 16;
const PRINTED_LEGEND_GAP_MM = 5;
const PRINTED_LEGEND_ENTRY_MM: Readonly<Record<string, number | undefined>> = {
  power: 43, signal: 50, drive: 41, interface: 35, board: 25, port: 50, outside: 45, 'stroke-power': 24, 'stroke-signal': 23, feedback: 29, assumption: 46,
};

function printedLegendHeight(entries: readonly string[]): readonly number[] {
  if (entries.length === 0) return [];
  const room = contentWidth() - PRINTED_LEGEND_TITLE_MM;
  let rows = 1;
  let used = 0;
  for (const entry of entries) {
    const width = PRINTED_LEGEND_ENTRY_MM[entry] ?? LEGEND_ENTRY_MM;
    if (used > 0 && used + PRINTED_LEGEND_GAP_MM + width <= room) used += PRINTED_LEGEND_GAP_MM + width;
    else {
      if (used > 0) rows += 1;
      used = width;
    }
  }
  return [rows * PRINTED_LEGEND_ROW_MM - 1];
}

function drawingLayout({ placed, notice }: DrawnLevel) {
  const viewBoxWidth = placed.width + MARGIN * 2;
  const viewBoxHeight = placed.height + MARGIN * 2;
  const legend = printedLegend(placed);
  const noticeHeights = notice === undefined ? [] : [NOTE_MM];
  const isListUnder = fitsOnPage([TITLE_MM, (contentWidth() * viewBoxHeight) / viewBoxWidth, ...noticeHeights, ...legend.heights, listHeight(placed.fileList), PAGE_NUMBER_MM]);
  const isListApart = !isListUnder && placed.fileList.length > 0;
  const listBeside = isListApart ? [] : [placed.fileList.length === 0 ? PRINTED_LINE_MM : listHeight(placed.fileList)];
  const besideDrawing = [TITLE_MM, ...(notice === undefined ? [] : [PRINTED_LINE_MM]), ...printedLegendHeight(placed.legend), ...listBeside, PRINTED_LINE_MM];
  const drawingHeight = pageHeight() - 2 * FILE_MARGIN_MM - stacked(besideDrawing) - FILE_GAP_MM;
  return { isListUnder, isListApart, millimetresPerPixel: Math.min(contentWidth() / viewBoxWidth, drawingHeight / viewBoxHeight) };
}

function drawingPages(level: DrawnLevel): readonly FilePage[] {
  const { title, placed, draw, notice } = level;
  const { isListUnder, isListApart } = drawingLayout(level);
  const drawingPage: FilePage = {
    title,
    content: () => {
      const drawing = draw();
      if (isListUnder) drawing.setAttribute('data-list-under', '');
      return [drawing, ...(notice === undefined ? [] : [element('p', notice, 'notice')]), ...printedLegend(placed).nodes, ...(isListApart ? [] : [listContent(placed.fileList)])];
    },
  };
  if (!isListApart) return [drawingPage];
  const listPages = inPages(placed.fileList, listHeight).map((rows): FilePage => ({ title: `${title} · Links and supplies`, content: () => [listContent(rows)] }));
  return [drawingPage, ...listPages];
}

function levelPages(placed: PlacedLevel): readonly FilePage[] | { readonly missing: string } {
  const level = drawnLevelOf(placed);
  return 'missing' in level ? level : drawingPages(level);
}

const POINTS_PER_MM = 72 / 25.4;
const SMALL_TEXT_POINTS = 6;

interface TextSize {
  readonly points: number;
  readonly title: string;
}

function smallestTextOn(choice: Paper): TextSize | undefined {
  const chosen = paper;
  paper = choice;
  const sizes = asPrinted(() =>
    view.levels.map(drawnLevelOf).flatMap((level) => {
      if ('missing' in level) return [];
      drawnFontSizes = [];
      level.draw();
      const pixels = Math.min(...drawnFontSizes);
      drawnFontSizes = undefined;
      return [{ points: Number((pixels * drawingLayout(level).millimetresPerPixel * POINTS_PER_MM).toFixed(1)), title: level.title }];
    }),
  );
  paper = chosen;
  return sizes.sort((first, second) => first.points - second.points)[0];
}

function textSizeSentence(): string {
  const smallest = smallestTextOn(paper);
  if (!smallest) return '';
  const first = `Smallest text: ${smallest.points.toFixed(1)} points on ${paper}, on "${smallest.title}".`;
  if (smallest.points >= SMALL_TEXT_POINTS) return first;
  const advice = 'Advice: group the components into larger blocks.';
  if (paper === 'A3') return `${first} The text is small. ${advice}`;
  const larger = smallestTextOn('A3')!;
  return `${first} The text is small. It would be ${larger.points.toFixed(1)} points on A3.${larger.points < SMALL_TEXT_POINTS ? ` ${advice}` : ''}`;
}

const TO_PLACE_BLOCK = 'To place';

const inNaturalOrder = (first: string, second: string) => first.localeCompare(second, 'en', { numeric: true });

const inListOrder = (first: Block, second: Block) => Number(first.name === TO_PLACE_BLOCK) - Number(second.name === TO_PLACE_BLOCK) || inNaturalOrder(first.name, second.name);

interface BlockList {
  readonly name: string;
  readonly role: readonly RolePart[];
  readonly components: readonly Component[];
}

const ROLE_NOT_WRITTEN: RolePart = { text: 'Role not written', isAssumed: false };
const ROLE_TO_REREAD: RolePart = { text: '· To re-read', isAssumed: false };

function blockLists(level: Level, above: readonly string[]): BlockList[] {
  return [...level.blocks].sort(inListOrder).flatMap((block) => {
    const names = [...above, block.name];
    if (block.inside && block.inside.blocks.length > 0) return blockLists(block.inside, names);
    const written = block.roleParts ?? (block.name === TO_PLACE_BLOCK ? [] : [ROLE_NOT_WRITTEN]);
    const role = block.isRoleToReread ? [...written, ROLE_TO_REREAD] : written;
    return [{ name: names.join(' › '), role, components: [...block.components].sort((first, second) => inNaturalOrder(first.reference, second.reference)) }];
  });
}

const footprintText = (footprint: string | undefined) => footprint ?? 'No footprint';

const terminalKinds = () => new Map(Object.entries(view.board.terminals).flatMap(([kind, references]) => references.map((reference) => [reference, kind] as const)));

const notToOrderReasons = () => new Map(view.board.notToOrder.map(({ reference, reason }) => [reference, reason]));

function componentCells({ reference, value, footprint }: Component): readonly string[] {
  const terminal = terminalKinds().get(reference);
  if (terminal !== undefined) return [reference, value, `Not a part: ${terminal}`];
  const reason = notToOrderReasons().get(reference);
  return [reference, value, reason === undefined ? footprintText(footprint) : `${footprintText(footprint)} · not to order: ${reason}`];
}

const roleText = (role: readonly RolePart[]) => role.map(({ text, isAssumed }) => (isAssumed ? `${text} ? assumption` : text)).join(' ');

function blockListHeight({ name, role, components }: BlockList): number {
  const heading = lineCount(name, contentWidth(), HEADING_CHARACTER_MM) * HEADING_LINE_MM;
  const roleHeight = role.length === 0 ? 0 : BLOCK_LIST_GAP_MM + lineCount(roleText(role), contentWidth(), LIST_CHARACTER_MM) * LIST_LINE_MM;
  const rows = components.length === 0 ? NOTE_MM : tableHeight(COMPONENT_COLUMNS, components.map(componentCells));
  return heading + roleHeight + BLOCK_LIST_GAP_MM + rows;
}

function roleParagraph(role: readonly RolePart[]): HTMLElement {
  const paragraph = element('p');
  paragraph.append(...role.flatMap(({ text, isAssumed }, index) => [index === 0 ? text : ` ${text}`, ...(isAssumed ? [' ', element('span', '? assumption', 'assumption-mark')] : [])]));
  return paragraph;
}

function blockListContent({ name, role, components }: BlockList): HTMLElement {
  const section = element('section', undefined, 'block-list');
  const rows = components.length === 0 ? element('p', 'No component') : tableOf(COMPONENT_COLUMNS, components.map(componentCells), 'file-list components');
  section.append(element('h2', name), ...(role.length === 0 ? [] : [roleParagraph(role)]), rows);
  return section;
}

function listedOnce(lists: readonly BlockList[]): BlockList[] {
  const listed = new Set<string>();
  return lists.map((list) => ({ ...list, components: list.components.filter(({ reference }) => !listed.has(reference) && listed.add(reference)) }));
}

function componentPages(lists: readonly BlockList[]): readonly FilePage[] {
  const parts = lists.flatMap((list) =>
    inPages(list.components, (components) => blockListHeight({ ...list, components })).map((components, index) => ({ ...list, components, role: index === 0 ? list.role : [] })),
  );
  const pages: BlockList[][] = [];
  for (const part of parts) {
    const page = pages.at(-1);
    if (page && fitsOnPage([TITLE_MM, ...[...page, part].map(blockListHeight), PAGE_NUMBER_MM])) page.push(part);
    else pages.push([part]);
  }
  return pages.map((page) => ({ title: 'Components by block', content: () => page.map(blockListContent) }));
}

const CHECK_LEVELS = ['Warning', 'Information', ''] as const;

const checkLevel = (line: SummaryLine): (typeof CHECK_LEVELS)[number] => (line.check === 'Found nothing' ? '' : isInformationLine(line) ? 'Information' : 'Warning');

type BlockPath = readonly string[];

interface CheckRow {
  readonly level: (typeof CHECK_LEVELS)[number];
  readonly point: string;
  readonly blocks: readonly BlockPath[];
}

const everyBlock = (level: Level): { readonly path: BlockPath; readonly block: Block }[] =>
  level.blocks.flatMap((block) => [{ path: [...level.path, block.name], block }, ...(block.inside ? everyBlock(block.inside) : [])]);

const nameOfPath = (path: BlockPath) => path.slice(1).join(' › ');

const blockCount = (count: number) => `${count} block${count === 1 ? '' : 's'}`;

function missingRoleRows(): readonly CheckRow[] {
  const blocks = everyBlock(view.board.root)
    .filter(({ block }) => block.name !== TO_PLACE_BLOCK && block.roleParts === undefined)
    .map(({ path }) => path)
    .sort((first, second) => inNaturalOrder(nameOfPath(first), nameOfPath(second)));
  return blocks.length === 0 ? [] : [{ level: 'Information', point: `Role not written: ${blockCount(blocks.length)} (${blocks.map(nameOfPath).join(', ')})`, blocks }];
}

function unknownSourceRows(): readonly CheckRow[] {
  return view.board.unknownSources.map(({ net, title, holders, usedBy }) => {
    const names = [...(usedBy ?? holders.map(({ block }) => block))].sort((first, second) => Number(first === TO_PLACE_BLOCK) - Number(second === TO_PLACE_BLOCK) || inNaturalOrder(first, second));
    const supply = net ?? title.replace(/^Unnamed power net: (.*)$/, 'the unnamed power net ($1)');
    return { level: 'Information', point: `Unknown source: nothing tells where ${supply} comes from, used by ${blockCount(names.length)} (${names.join(', ')})`, blocks: names.map((name) => [...view.board.root.path, name]) };
  });
}

function warningRow(text: string): CheckRow {
  const quoted = new Set([...text.matchAll(/"([^"]*)"/g)].map(([, name]) => name));
  return { level: 'Warning', point: text, blocks: everyBlock(view.board.root).filter(({ block }) => quoted.has(block.name)).map(({ path }) => path) };
}

function changeMarkRows(): readonly CheckRow[] {
  return everyBlock(view.board.root).flatMap(({ path, block }) => {
    const name = `"${nameOfPath(path)}"`;
    const added = block.components.filter(({ isNew }) => isNew).map(({ reference }) => reference).sort(inNaturalOrder);
    const points = [
      ...(added.length === 0 ? [] : [`New: ${referenceRanges(added)}, on ${name}`]),
      ...(block.changedIn ? [`Changed in the ${block.changedIn}: ${name}`] : []),
      ...(block.isRoleToReread ? [`To re-read: the role of ${name}`] : []),
    ];
    return points.map((point): CheckRow => ({ level: 'Warning', point, blocks: [path] }));
  });
}

function checkRows(): readonly CheckRow[] {
  return [
    ...view.board.summary.map((line): CheckRow => ({ level: checkLevel(line), point: line.text, blocks: line.blockPaths ?? (line.blockPath ? [line.blockPath] : []) })),
    ...changeMarkRows(),
    ...missingRoleRows(),
    ...unknownSourceRows(),
    ...view.board.textWarnings.map(warningRow),
  ].sort((first, second) => CHECK_LEVELS.indexOf(first.level) - CHECK_LEVELS.indexOf(second.level));
}

const checkCells = ({ level, point }: CheckRow, pages: string) => [level, point, pages];

function checkChunks(): readonly (readonly CheckRow[])[] {
  return inPages(checkRows(), (chunk) => tableHeight(CHECK_COLUMNS, chunk.map((row) => checkCells(row, ''))));
}

function checkPages(chunks: readonly (readonly CheckRow[])[], drawingPageOf: ReadonlyMap<string, number>): readonly FilePage[] {
  const pagesDrawing = (blocks: readonly BlockPath[]) =>
    [...new Set(blocks.flatMap((path) => drawingPageOf.get(JSON.stringify(path.slice(0, -1))) ?? []))].sort((first, second) => first - second).join(', ');
  return chunks.map((chunk) => ({ title: 'Checks', content: () => [tableOf(CHECK_COLUMNS, chunk.map((row) => checkCells(row, pagesDrawing(row.blocks))), 'file-list checks')] }));
}

const NUMBERED_REFERENCE = /^(.*?)(\d+)$/;

function followsInRange(previous: string, next: string): boolean {
  const [, prefix, number] = NUMBERED_REFERENCE.exec(previous) ?? [];
  const [, nextPrefix, nextNumber] = NUMBERED_REFERENCE.exec(next) ?? [];
  return prefix !== undefined && prefix === nextPrefix && Number(nextNumber) === Number(number) + 1;
}

function referenceRanges(references: readonly string[]): string {
  const runs: string[][] = [];
  for (const reference of references) {
    const run = runs.at(-1);
    if (run && followsInRange(run.at(-1)!, reference)) run.push(reference);
    else runs.push([reference]);
  }
  return runs.map((run) => (run.length > 2 ? `${run[0]} to ${run.at(-1)}` : run.join(', '))).join(', ');
}

function partRows(components: readonly Component[]): readonly (readonly string[])[] {
  const reasons = new Map<string, string>([...notToOrderReasons(), ...terminalKinds()]);
  const lines = new Map<string, Component[]>();
  for (const component of [...components].sort((first, second) => inNaturalOrder(first.reference, second.reference))) {
    if (reasons.has(component.reference)) continue;
    const key = [component.value, component.footprint ?? ''].join('\u0000');
    lines.set(key, [...(lines.get(key) ?? []), component]);
  }
  return [...lines.values()].map((parts) => [String(parts.length), referenceRanges(parts.map(({ reference }) => reference)), parts[0]!.value, footprintText(parts[0]!.footprint)]);
}

function inAnyOrder(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => JSON.stringify(inAnyOrder(item))).sort();
  if (typeof value !== 'object' || value === null) return value;
  return Object.entries(value).map(([key, item]) => [key, inAnyOrder(item)] as const).sort(([first], [second]) => first.localeCompare(second, 'en'));
}

function contentCode(): string {
  const { titleBlock, sheetTitleBlocks, purpose, isPurposeAssumed, componentCount, notToOrder, root, outsideBoxes, summary, textWarnings, unknownSources, signals } = view.board;
  const content = JSON.stringify(inAnyOrder({ titleBlock, sheetTitleBlocks, purpose, isPurposeAssumed, componentCount, notToOrder, root, outsideBoxes, summary, textWarnings, unknownSources, signals }));
  let hash = 0x811c9dc5;
  for (let index = 0; index < content.length; index += 1) hash = Math.imul(hash ^ content.charCodeAt(index), 0x01000193);
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

const UNSAFE_IN_A_FILE_NAME = /[^\p{Letter}\p{Number}._-]+/gu;

function csvFileName(): string {
  const { name, titleBlock } = view.board;
  return `${[name, titleBlock.revision, contentCode()].filter((part) => part !== '').join('-').replace(UNSAFE_IN_A_FILE_NAME, '-')}.csv`;
}

const PLAIN_NUMBER = /^[+-]?\d+([.,]\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

const csvCell = (cell: string) => `"${(FORMULA_START.test(cell) && !PLAIN_NUMBER.test(cell) ? `'${cell}` : cell).replaceAll('"', '""')}"`;

function partsCsv(): string {
  const components = listedOnce(blockLists(view.board.root, [])).flatMap((list) => list.components);
  const rows = [PART_COLUMNS.map(([title]) => title), ...partRows(components)];
  return `\uFEFF${rows.map((cells) => cells.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

function partsCsvLink(): HTMLAnchorElement {
  const link = element('a', 'Save the parts as CSV', 'playback-button');
  link.setAttribute('href', `data:text/csv;charset=utf-8,${encodeURIComponent(partsCsv())}`);
  link.setAttribute('download', csvFileName());
  return link;
}

function notToOrderLines(): readonly string[] {
  const reasons = [...new Set(view.board.notToOrder.map(({ reason }) => reason))];
  return reasons.map((reason) => `Not to order: ${referenceRanges(view.board.notToOrder.filter((part) => part.reason === reason).map(({ reference }) => reference))} (${reason})`);
}

function notPartsLines(): readonly string[] {
  const { input, output } = view.board.terminals;
  const groups = [[input, 'inputs'], [output, 'outputs']] as const;
  const named = groups.filter(([references]) => references.length > 0).map(([references, kind]) => `${referenceRanges(references)} (${references.length === 1 ? kind.slice(0, -1) : kind})`);
  return named.length === 0 ? [] : [`Not parts: ${named.join(', ')}`];
}

const noteHeight = (text: string) => lineCount(text, contentWidth(), LIST_CHARACTER_MM) * LIST_LINE_MM;

function partPages(components: readonly Component[]): readonly FilePage[] {
  const rows = partRows(components);
  const notes = [...notToOrderLines(), ...notPartsLines()];
  const tableOrNone = (chunk: readonly (readonly string[])[]) => (rows.length === 0 ? element('p', 'No part to order') : tableOf(PART_COLUMNS, chunk, 'file-list parts'));
  const chunks = [...inPages(rows, (chunk) => tableHeight(PART_COLUMNS, chunk))];
  const lastHeight = rows.length === 0 ? NOTE_MM : tableHeight(PART_COLUMNS, chunks.at(-1)!);
  if (notes.length > 0 && !fitsOnPage([TITLE_MM, lastHeight, ...notes.map(noteHeight), PAGE_NUMBER_MM])) chunks.push([]);
  return chunks.map((chunk, index) => ({
    title: 'Parts to order',
    content: () => [...(chunk.length === 0 && rows.length > 0 ? [] : [tableOrNone(chunk)]), ...(index === chunks.length - 1 ? notes.map((note) => element('p', note, 'part-note')) : [])],
  }));
}

const notSet = (field: string) => `${field} not set in ${view.board.isNetlist ? 'the netlist' : 'KiCad'}`;

function fieldLines(field: string, value: string): readonly string[] {
  if (value !== '') return [`${field} ${value}`];
  return [notSet(field)];
}

function sheetLines(): readonly string[] {
  return view.board.sheetTitleBlocks.map(({ sheet, revision, date, blockPaths }) => {
    const blocks = blockPaths.length > 1 ? ` (${blockPaths.map((blockPath) => blockPath.slice(1).join(' › ')).join(', ')})` : '';
    return `Sheet ${sheet}${blocks}: ${revision === '' ? 'no revision' : `revision ${revision}`}, ${date === '' ? 'no date' : `date ${date}`}`;
  });
}

function changeLines(): readonly string[] {
  const { firstFile, titleBlock } = view.board;
  if (!firstFile?.isChanged) return [];
  return [`Changed since the file of ${firstFile.date}, ${titleBlock.revision === '' ? 'still with no revision' : `revision still ${titleBlock.revision}`}`];
}

interface CoverItem {
  readonly node: HTMLElement;
  readonly height: number;
  readonly isInPageList?: boolean;
}

const coverLine = (node: HTMLElement, text: string): CoverItem => ({ node, height: lineCount(text, contentWidth(), COVER_CHARACTER_MM) * PRINTED_LINE_MM });

function coverContent(items: readonly CoverItem[]): readonly Node[] {
  const list = element('ul', undefined, 'page-list');
  const listed = items.filter(({ isInPageList }) => isInPageList);
  list.append(...listed.map(({ node }) => node));
  return [...items.filter(({ isInPageList }) => !isInPageList).map(({ node }) => node), ...(listed.length === 0 ? [] : [list])];
}

function coverPages(pageList: readonly string[]): readonly FilePage[] {
  const { title, revision, date, company } = view.board.titleBlock;
  const { purpose, componentSummary } = view.board;
  const fields = [
    ...(title === '' && !view.board.isNetlist ? [notSet('Title')] : []),
    ...fieldLines('Revision', revision),
    ...sheetLines(),
    ...changeLines(),
    ...fieldLines('Date', date),
    ...(company === '' ? [] : [`Company ${company}`]),
    `Exported on ${today()}`,
  ].map((line) => coverLine(element('p', line), line));
  const purposeNode = purpose === undefined ? element('p', 'Purpose not written') : purposeParagraph(view.levels[0]!.purpose);
  const items: readonly CoverItem[] = [
    ...fields,
    coverLine(purposeNode, purposeNode.textContent ?? ''),
    coverLine(element('p', componentSummary), componentSummary),
    { node: element('h2', 'Pages'), height: COVER_HEADING_MM },
    ...pageList.map((line) => ({ ...coverLine(element('li', line), line), isInPageList: true })),
  ];
  const heightOf = (chunk: readonly CoverItem[]) => {
    const listHeights = chunk.filter(({ isInPageList }) => isInPageList).map(({ height }) => height);
    return stacked([...chunk.filter(({ isInPageList }) => !isInPageList).map(({ height }) => height), ...(listHeights.length === 0 ? [] : [listHeights.reduce((total, height) => total + height)])]);
  };
  return inPages(items, heightOf).map((chunk, index) => ({ title: index === 0 ? title : COVER_CONTINUED, content: () => coverContent(chunk) }));
}

function filePages(): readonly FilePage[] {
  const lists = listedOnce(blockLists(view.board.root, []));
  const checked = checkChunks();
  const drawn = view.levels.map((placed) => ({ placed, pages: levelPages(placed) }));
  const components = [...componentPages(lists), ...partPages(lists.flatMap(({ components }) => components))];
  const fileWith = (coverCount: number): readonly FilePage[] => {
    const drawingPageOf = new Map<string, number>();
    let drawingPage = coverCount + checked.length + 1;
    for (const { placed, pages } of drawn) {
      if ('missing' in pages) continue;
      drawingPageOf.set(JSON.stringify(placed.path), drawingPage);
      drawingPage += pages.length;
    }
    const levels = [checkPages(checked, drawingPageOf), ...drawn.map(({ pages }) => pages), components];
    const coverTitles = ['Cover', ...Array.from({ length: coverCount - 1 }, () => COVER_CONTINUED)];
    let number = coverCount;
    const pageList = [...coverTitles.map((title, index) => `Page ${index + 1} · ${title}`), ...levels.flatMap((level) => ('missing' in level ? [level.missing] : level.map(({ title }) => `Page ${(number += 1)} · ${title}`)))];
    const covers = coverPages(pageList);
    return covers.length > coverCount ? fileWith(covers.length) : [...covers, ...levels.flatMap((level) => ('missing' in level ? [] : level))];
  };
  return fileWith(1);
}

function asPrinted<Built>(build: () => Built): Built {
  const onScreen = { selected, isSimulating, showsOrigin, currentStepKeys };
  [isPrinting, selected, isSimulating, showsOrigin, currentStepKeys] = [true, undefined, false, false, new Set()];
  try {
    return build();
  } finally {
    ({ selected, isSimulating, showsOrigin, currentStepKeys } = onScreen);
    isPrinting = false;
    markerScope = '';
  }
}

function buildBoardFile(): HTMLElement {
  const { width, height } = PAPERS[paper];
  const file = element('div', undefined, 'board-file');
  file.setAttribute('data-theme', 'light');
  file.append(element('style', `@page { size: ${paper} landscape; margin: 0; } .file-page { width: ${width}mm; height: ${height - ROUNDING_ROOM_MM}mm; }`));
  const pages = filePages();
  const code = contentCode();
  pages.forEach(({ title, content }, index) => {
    const page = element('section', undefined, 'file-page');
    markerScope = `page-${index + 1}-`;
    if (title !== '') page.append(element('h1', title));
    const footer = element('footer');
    footer.append(element('p', `Content code ${code}`, 'content-code'), element('p', `${index + 1} / ${pages.length}`, 'page-number'));
    page.append(...content(), footer);
    file.append(page);
  });
  return file;
}

function dropBoardFile(): void {
  boardFile?.remove();
  boardFile = undefined;
}

interface FirstFile {
  readonly revision: string;
  readonly date: string;
  readonly content: string;
}

const today = () => new Date().toLocaleDateString('en-CA');
const revisionName = (revision: string) => (revision === '' ? 'no revision' : `revision ${revision}`);

const FIRST_FILE_MESSAGE_ID = 'first-file-message';

function firstFileButton(text: string, action: () => void): HTMLButtonElement {
  const button = element('button', text, 'playback-button');
  button.type = 'button';
  button.id = `first-file-${text.toLowerCase()}`;
  button.addEventListener('click', action);
  return button;
}

function fillFirstFileArea(): void {
  if (firstFileQuestion && view.board.firstFile && view.board.titleBlock.revision === firstFileQuestion.revision) firstFileQuestion = undefined;
  const question = firstFileQuestion;
  const message = element('p', firstFileMessage?.text ?? (question ? 'Was the PDF saved?' : ''), 'first-file-message');
  message.id = FIRST_FILE_MESSAGE_ID;
  message.setAttribute('tabindex', '-1');
  if (firstFileMessage?.isFailure) message.setAttribute('role', 'alert');
  const answers = question
    ? [
        firstFileButton('Yes', () => void keepFirstFile(question)),
        firstFileButton('No', () => {
          firstFileQuestion = undefined;
          showFirstFileMessage({ text: 'Not kept as a first file.' });
        }),
      ]
    : [];
  firstFileArea?.replaceChildren(...(message.textContent ? [message, ...answers] : []));
}

function showFirstFileMessage(message: typeof firstFileMessage): void {
  firstFileMessage = message;
  fillFirstFileArea();
  document.getElementById(FIRST_FILE_MESSAGE_ID)?.focus();
}

async function keepFirstFile(first: FirstFile): Promise<void> {
  try {
    const response = await fetch('/api/first-file', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(first) });
    if (!response.ok) throw new Error(await response.text());
    await load();
  } catch (error) {
    return showFirstFileMessage({ text: `Not kept as the first file: ${(error as Error).message}. Was the PDF saved?`, isFailure: true });
  }
  firstFileQuestion = undefined;
  firstFileMessage = { text: `Kept as the first file of ${revisionName(first.revision)}.` };
  renderKeepingFocus();
  document.getElementById(FIRST_FILE_MESSAGE_ID)?.focus();
}

function makePdf(): void {
  endPlayback();
  dropBoardFile();
  boardFile = asPrinted(buildBoardFile);
  document.body.append(boardFile);
  const { titleBlock, content, firstFile } = view.board;
  const printed = { revision: titleBlock.revision, date: today(), content };
  window.print();
  const isFirstFileDamaged = view.board.summary.some(({ check }) => check === 'First file not read');
  firstFileQuestion = views || firstFile || isFirstFileDamaged ? undefined : printed;
  showFirstFileMessage(undefined);
}

const BOARD_FILE_ID = 'board-file-panel';
const BOARD_FILE_TOGGLE_ID = 'board-file-toggle';

function paperChoice(choice: Paper, onChosen: () => void): HTMLElement {
  const label = element('label');
  const radio = element('input');
  radio.type = 'radio';
  radio.name = 'paper';
  radio.value = choice;
  radio.checked = paper === choice;
  radio.addEventListener('change', () => {
    paper = choice;
    onChosen();
  });
  label.append(radio, ` ${choice}`);
  return label;
}

function boardFileControls(): HTMLElement[] {
  const toggle = element('button', 'Board file', 'board-file-toggle');
  toggle.type = 'button';
  toggle.id = BOARD_FILE_TOGGLE_ID;
  toggle.setAttribute('aria-controls', BOARD_FILE_ID);
  toggle.setAttribute('aria-expanded', String(showsBoardFile));
  toggle.addEventListener('click', () => {
    showsBoardFile = !showsBoardFile;
    render();
    document.getElementById(BOARD_FILE_TOGGLE_ID)?.focus();
  });
  if (!showsBoardFile) return [toggle];
  const panel = element('fieldset', undefined, 'board-file-panel');
  panel.id = BOARD_FILE_ID;
  const make = element('button', 'Make the PDF', 'playback-button');
  make.type = 'button';
  make.addEventListener('click', makePdf);
  const textSize = element('p', textSizeSentence(), 'text-size');
  textSize.setAttribute('role', 'status');
  const showTextSize = () => {
    textSize.textContent = textSizeSentence();
  };
  firstFileArea = element('div', undefined, 'first-file');
  fillFirstFileArea();
  panel.append(element('legend', 'Paper, landscape'), ...(Object.keys(PAPERS) as Paper[]).map((choice) => paperChoice(choice, showTextSize)), make, partsCsvLink(), textSize, firstFileArea);
  return [toggle, panel];
}

function logoMark(): SVGElement {
  const mark = svg('svg', { class: 'logo', role: 'img', 'aria-label': 'c4-ish' });
  mark.append(svg('use', { href: '#i-logo' }));
  return mark;
}

function renderBoardLevel(placed: PlacedLevel | undefined): void {
  const title = placed?.title ?? view.board.root.title;
  const main = element('main');
  const header = element('header');
  header.append(logoMark(), element('h1', title));
  if (placed) header.append(purposeParagraph(placed.purpose));
  if (projectNames.length > 1) header.append(projectPicker());
  const toggle = detailsToggle();
  header.append(originSwitch(), simulateSwitch(), ...removeAllButton(), ...playbackButtons(), ...boardFileControls(), toggle);
  main.append(header);
  const canvas = element('div', undefined, 'canvas');
  if (placed) canvas.append(columnsSection(placed), drawBoardLevel(placed));
  const { sprite, legend } = shapes(placed);
  main.append(stage(canvas, legend));
  const side = element('aside');
  const selection = placed && boardSelectionPanel(placed);
  if (selection) side.append(selection);
  if (selection) showsDetails = true;
  side.append(checks(view.board.root), ...[unknownSources()].filter((panel) => panel !== undefined));
  main.append(side);
  foldDetails(main, side, toggle);
  showPage(canvas, main, sprite);
  document.title = `${title} · c4-ish`;
}

function breadcrumb(level: Level): HTMLElement {
  const nav = element('nav');
  nav.setAttribute('aria-label', 'Level');
  const boardCrumb = element('button', view.levels.find((candidate) => candidate.path.length === 0)?.title ?? 'The board and its outside', 'crumb');
  boardCrumb.addEventListener('click', () => go([]));
  nav.append(boardCrumb, element('span', ' › ', 'separator'));
  level.path.forEach((name, index) => {
    if (index > 0) nav.append(element('span', ' › ', 'separator'));
    if (index === level.path.length - 1) {
      nav.append(element('strong', name));
      if (index === 0) nav.append(` · ${view.board.componentSummary}`);
      return;
    }
    const button = element('button', name, 'crumb');
    button.addEventListener('click', () => go(level.path.slice(0, index + 1)));
    nav.append(button);
  });
  return nav;
}

function selectionPanel(level: Level, placed: PlacedLevel | undefined): HTMLElement | undefined {
  const outside = placed?.links.find((candidate) => outsideKey(candidate.outside ?? '') === selected);
  const box = view.board.outsideBoxes.find((candidate) => candidate.reference === outside?.outside);
  if (outside && box) return signalsPanel(outside.blocks, box.selection);
  const link = level.links.find((candidate) => linkKey(candidate) === selected);
  if (link) return signalsPanel(link.blocks, link.selection);
  const shared = level.sharedSignals.find((candidate) => sharedSignalKey(candidate) === selected);
  if (shared) return signalsPanel(shared.blocks, [shared.signal]);
  const block = isSimulating ? level.blocks.find((candidate) => blockKeyOf(candidate) === selected) : undefined;
  return block && blockPanel(block);
}

const powerNetsOfBlock = (block: Block) => [...new Set([...block.powerNets, ...block.groundNets])];

function blockPanel(block: Block): HTMLElement {
  const own = new Set(block.components.map(({ reference }) => reference));
  const isOwn = (pin: string) => own.has(pin.slice(0, pin.lastIndexOf('.')));
  const supplies = powerNetsOfBlock(block).flatMap((net) =>
    view.board.signals.filter(({ names, pins }) => names.includes(net) && pins.some(isOwn)).map(({ pins }): Signal => ({ name: net, otherNames: [], pins })),
  );
  const panel = signalsPanel([block.name], [...block.innerSelection, ...supplies], (signal) => signal.pins.filter(isOwn));
  panel.append(...chipLines(block).map((line) => element('p', line)));
  return panel;
}

function chipLines(block: Block): string[] {
  const chips = new Map(view.board.chips.map((chip) => [chip.reference, chip]));
  const references = block.components.map(({ reference }) => reference).sort(inNaturalOrder);
  const simulated = references.flatMap((reference) => {
    const chip = chips.get(reference);
    return chip ? [`${reference} · behaves like ${chip.name} (${chip.isWritten ? 'written in the blocks text' : 'known by the tool'})`] : [];
  });
  const others = references.filter((reference) => reference.startsWith('U') && !chips.has(reference));
  return others.length === 0 ? simulated : [...simulated, `Not simulated: ${others.join(', ')}`];
}

function signalsPanel(blocks: readonly string[], signals: readonly Signal[], pinsOf = (signal: Signal) => signal.pins): HTMLElement {
  const panel = element('section', undefined, 'panel');
  panel.append(element('h2', blocks.join(' – ')));
  const table = element('table');
  const head = element('tr');
  head.append(element('th', 'Signal'), element('th', 'Pins'));
  if (isSimulating) head.append(element('th', 'State'), element('th', 'Why'));
  table.append(head);
  for (const signal of signals) table.append(signalRow(signal, pinsOf(signal)));
  panel.append(table);
  return panel;
}

const DETAIL_CLASSES: Readonly<Record<string, string | undefined>> = { power: 'power' };

const POPOVER_ID = 'block-popover';
const POPOVER_GAP = 10;
let hidesPopover: ReturnType<typeof setTimeout> | undefined;
let dismissedBlock: string | undefined;

function blockPopover(): HTMLElement {
  const existing = document.getElementById(POPOVER_ID);
  if (existing) return existing;
  const popover = Object.assign(element('div', undefined, 'block-popover'), { id: POPOVER_ID, popover: 'manual' });
  popover.setAttribute('role', 'tooltip');
  popover.addEventListener('mouseenter', () => clearTimeout(hidesPopover));
  popover.addEventListener('mouseleave', hidePopoverSoon);
  screen.append(popover);
  return popover;
}

const segmentNodes = (segments: NonNullable<PlacedBlock['details'][number]['segments']>) => segments.map(({ text, isMark }) => (isMark ? element('span', text, 'assumption-mark') : text));

function purposeParagraph({ text, kind, segments }: PlacedLevel['purpose']): HTMLParagraphElement {
  const className = `purpose is-${kind}`;
  if (segments === undefined) return element('p', text, className);
  const paragraph = element('p', undefined, className);
  paragraph.append(...segmentNodes(segments));
  return paragraph;
}

function detailItem(line: PlacedBlock['details'][number]): HTMLLIElement {
  const origin = line.origin === undefined ? '' : ` · ${line.origin}`;
  const className = DETAIL_CLASSES[line.kind];
  if (line.segments === undefined) return element('li', `${line.text}${origin}`, className);
  const item = element('li', undefined, className);
  item.append(...segmentNodes(line.segments), origin);
  return item;
}

function statedDetails(block: Block, lines: PlacedBlock['details']): PlacedBlock['details'] {
  const nets = powerNetsOfBlock(block).map((net) => `${net} · ${stateOfRail(net)}`);
  const inner = new Set(block.innerSelection.map((signal) => withState(signal.feedbackName ?? signal.name ?? '', signal)));
  const texts: Partial<Record<PlacedBlock['details'][number]['kind'], string>> = { power: `Power nets: ${nets.join(', ')}`, 'inner-signals': `Inner signals: ${[...inner].join(', ')}` };
  return lines.map((line) => ({ ...line, text: texts[line.kind] ?? line.text }));
}

function showBlockPopover(anchor: Element, title: string, lines: PlacedBlock['details'], hint: string | undefined): void {
  clearTimeout(hidesPopover);
  const popover = blockPopover();
  const list = element('ul');
  let members: HTMLElement | undefined;
  for (const line of lines) {
    const item = detailItem(line);
    if (line.kind === 'power-only-header') {
      members = element('ul');
      item.append(members);
      list.append(item);
    } else if (line.kind === 'power-only-component') members?.append(item);
    else list.append(item);
  }
  popover.replaceChildren(element('h2', title), list, ...(hint === undefined ? [] : [element('p', hint, 'hint')]));
  if (!popover.matches(':popover-open')) popover.showPopover();
  const box = anchor.getBoundingClientRect();
  const fitsRight = box.right + POPOVER_GAP + popover.offsetWidth <= innerWidth;
  const left = fitsRight ? box.right + POPOVER_GAP : Math.max(POPOVER_GAP, box.left - POPOVER_GAP - popover.offsetWidth);
  const top = Math.min(Math.max(POPOVER_GAP, box.top), innerHeight - popover.offsetHeight - POPOVER_GAP);
  popover.style.left = `${left}px`;
  popover.style.top = `${Math.max(POPOVER_GAP, top)}px`;
}

function hideBlockPopover(): void {
  clearTimeout(hidesPopover);
  const popover = document.getElementById(POPOVER_ID);
  if (popover?.matches(':popover-open')) popover.hidePopover();
}

function hidePopoverSoon(): void {
  clearTimeout(hidesPopover);
  hidesPopover = setTimeout(hideBlockPopover, 200);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hideBlockPopover();
});

function sheetNotes(level: Level): HTMLElement | undefined {
  const texts = [
    ...level.sheetNotes,
    ...level.blocks.flatMap((block) => (block.inside?.blocks.length === 0 ? block.inside.sheetNotes.map((note) => `${block.name}: ${note}`) : [])),
  ];
  if (texts.length === 0) return undefined;
  const panel = element('section', undefined, 'panel');
  const list = element('ul');
  for (const text of texts) list.append(element('li', `📝 ${text}`, 'note'));
  panel.append(element('h2', 'Sheet notes'), list);
  return panel;
}

function unknownSources(): HTMLElement | undefined {
  if (view.board.unknownSources.length === 0) return undefined;
  const panel = element('section', undefined, 'panel');
  const list = element('ul');
  for (const source of view.board.unknownSources) {
    const item = element('li', `ℹ️ ${source.title}`);
    if (source.holders.length > 0) {
      const holders = element('ul');
      for (const holder of source.holders) holders.append(element('li', `${holder.block}: ${holder.references.join(' ')}`));
      item.append(holders);
    }
    if (source.declaration) item.append(element('code', source.declaration));
    list.append(item);
  }
  panel.append(element('h2', 'Unknown source'), list);
  return panel;
}

const isInformationLine = ({ isInformation, text }: SummaryLine) => isInformation === true || text.includes('not checked');

function checks(level: Level): HTMLElement {
  const panel = element('section', undefined, 'panel');
  panel.append(element('h2', 'Checks'));
  const list = element('ul');
  const summary = level.path.length === 1 ? view.board.summary : view.board.summary.filter((line) => line.check === 'No power' || line.checks?.includes('No power'));
  for (const line of summary) {
    const item = element('li');
    const marker = isInformationLine(line) ? 'ℹ️' : line.check === 'Found nothing' ? '✅' : '⚠️';
    item.append(`${marker} `);
    if (line.blockPath && levelAt(line.blockPath)) {
      const button = element('button', line.text, 'crumb');
      const target = line.blockPath;
      button.addEventListener('click', () => go(target));
      item.append(button);
    } else {
      item.append(line.text);
    }
    list.append(item);
  }
  for (const warning of [...view.board.marks, ...view.board.textWarnings]) list.append(element('li', `⚠️ ${warning}`));
  panel.append(list);
  return panel;
}

function statedExchange(exchanged: string, subject: ExchangeSubject): string {
  if ('net' in subject) return `${exchanged} · ${stateOfRail(subject.net)}`;
  const { names, folded } = statedSignals(subject);
  return [names.join(', '), ...folded].join(' ');
}

function exchangesTable(placed: PlacedLevel): HTMLElement {
  const folded = element('details', undefined, 'exchanges-fold');
  folded.append(element('summary', placed.exchangesCaption));
  const table = element('table', undefined, 'exchanges');
  const head = element('tr');
  head.append(element('th', 'Between'), element('th', 'Exchanged'), element('th', 'Kind'));
  if (showsOrigin) head.append(element('th', 'Origin'));
  table.append(head);
  for (const [index, row] of placed.exchanges.entries()) {
    const line = element('tr');
    line.append(element('td', row.between), element('td', isSimulating ? statedExchange(row.exchanged, placed.exchangeSubjects[index]!) : row.exchanged), element('td', row.kind));
    if (showsOrigin) line.append(element('td', row.origin));
    table.append(line);
  }
  folded.append(table);
  return folded;
}


const screen = element('div');
let drawn: { readonly level: string; readonly canvas: HTMLElement } | undefined;
const stepLine = element('p', '', 'step-line');
stepLine.setAttribute('role', 'status');

function showPage(canvas: HTMLElement, ...content: Node[]): void {
  const level = keyOf(path);
  const { scrollLeft = 0, scrollTop = 0 } = drawn?.level === level ? drawn.canvas : {};
  screen.replaceChildren(...content);
  if (!screen.isConnected) document.body.replaceChildren(screen, stepLine);
  Object.assign(canvas, { scrollLeft, scrollTop });
  drawn = { level, canvas };
  if (stepLine.textContent !== stepWords) stepLine.textContent = stepWords;
}

function render(): void {
  dropBoardFile();
  ({ states: signalStates, reasons: signalReasons } = isSimulating ? simulate(view.board, setStates) : { states: [], reasons: [] });
  if (path.length === 0) {
    const board = view.levels.find((candidate) => candidate.path.length === 0);
    replayLastChange(givenOutside(board));
    return renderBoardLevel(board);
  }
  const level = levelAt(path) ?? view.board.root;
  path = level.path;
  const placed = view.levels.find((candidate) => keyOf(candidate.path) === keyOf(level.path));
  replayLastChange([...givenInside(level), ...givenOutside(placed)]);
  const main = element('main');
  const header = element('header');
  header.append(logoMark(), element('h1', level.title), breadcrumb(level));
  if (placed) header.append(purposeParagraph(placed.purpose));
  if (projectNames.length > 1) header.append(projectPicker());
  const toggle = detailsToggle();
  header.append(originSwitch(), simulateSwitch(), ...removeAllButton(), ...playbackButtons(), ...boardFileControls(), toggle);
  if (level.path.length > 0) {
    const up = element('button', '‹ Up', 'up');
    up.addEventListener('click', () => go(level.path.slice(0, -1)));
    header.append(up);
  }
  main.append(header);
  const canvas = element('div', undefined, 'canvas');
  if (placed && level.blocks.length > 0) canvas.append(drawLevel(level, placed));
  else canvas.append(element('p', 'No block at this level.', 'empty'));
  if (level.notice) canvas.append(element('p', level.notice, 'notice'));
  if (placed && placed.exchanges.length > 0) canvas.append(exchangesTable(placed));
  else if (placed?.exchangesNotice) canvas.append(element('p', placed.exchangesNotice, 'notice'));
  const { sprite, legend } = shapes(placed);
  main.append(stage(canvas, legend));
  const side = element('aside');
  const selection = selectionPanel(level, placed);
  if (selection) side.append(selection);
  if (selection) showsDetails = true;
  side.append(checks(level), ...[unknownSources(), sheetNotes(level)].filter((panel) => panel !== undefined));
  main.append(side);
  foldDetails(main, side, toggle);
  showPage(canvas, main, sprite);
  document.title = `${level.title} · c4-ish`;
}

function projectPicker(): HTMLElement {
  const nav = element('nav', undefined, 'projects');
  nav.setAttribute('aria-label', 'Project');
  for (const name of projectNames) {
    if (name === shownProject) {
      nav.append(element('strong', name));
      continue;
    }
    const link = element('a', name);
    link.href = `?project=${encodeURIComponent(name)}`;
    nav.append(link);
  }
  return nav;
}

async function load(): Promise<void> {
  const loaded = views && shownProject !== undefined ? views[shownProject]! : ((await (await fetch('/api/view')).json()) as View);
  const formerSignals = view?.board.signals;
  view = loaded;
  if (formerSignals) followInputs(formerSignals);
}

if (!views) {
  new EventSource('/api/events').addEventListener('changed', () => void load().then(() => {
    endPlayback();
    renderKeepingFocus();
  }));
}
addEventListener('popstate', () => {
  endPlayback();
  path = levelInAddress();
  selected = undefined;
  render();
});
void load().then(() => {
  path = levelInAddress();
  render();
});
