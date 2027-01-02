import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { PAGE_FOLDER, pageScript, viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';

export class ShownNode {
  readonly children: (ShownNode | string)[] = [];
  readonly attributes = new Map<string, string>();
  readonly #listeners = new Map<string, () => void>();
  readonly classList = { toggle: () => false };
  readonly style = {};
  readonly tag: string;
  textContent: string | undefined;
  className = '';
  id = '';
  disabled = false;
  isAskedIntoView = false;
  scrollLeft = 0;
  scrollTop = 0;
  #isPopoverOpen = false;
  onFocus: (() => void) | undefined;

  constructor(tag: string, textContent?: string) {
    this.tag = tag;
    this.textContent = textContent;
  }

  get tagName(): string { return this.tag; }

  get text(): string {
    return [this.textContent ?? '', ...this.children.map((child) => (typeof child === 'string' ? child : child.text))].join('');
  }

  append(...added: (ShownNode | string)[]) { this.children.push(...added); }
  replaceChildren(...added: (ShownNode | string)[]) { this.children.splice(0, this.children.length, ...added); }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
    if (name === 'id') this.id = value;
  }
  addEventListener(type: string, listener: () => void) { this.#listeners.set(type, listener); }
  click() { this.fire('click'); }
  fire(type: string) { this.#listeners.get(type)!(); }
  matches(selector: string) { return selector === ':popover-open' && this.#isPopoverOpen; }
  showPopover() { this.#isPopoverOpen = true; }
  hidePopover() { this.#isPopoverOpen = false; }
  getBoundingClientRect() { return { left: 0, right: 0, top: 0 }; }
  focus() {
    this.onFocus?.();
    this.#listeners.get('focus')?.();
  }
  remove() {}
  scrollIntoView() { this.isAskedIntoView = true; }
  querySelector() { return null; }
  querySelectorAll() { return []; }

  findAll(matches: (node: ShownNode) => boolean): ShownNode[] {
    const below = this.children.flatMap((child) => (typeof child === 'string' ? [] : child.findAll(matches)));
    return matches(this) ? [this, ...below] : below;
  }
}

function markupNodes(markup: string): (ShownNode | string)[] {
  const root = new ShownNode('template');
  const open = [root];
  for (const [, closing, tag, attributes, selfClosing, text] of markup.matchAll(/<(\/?)([\w-]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (text !== undefined) open.at(-1)!.append(text);
    else if (closing) open.pop();
    else {
      const node = new ShownNode(tag!);
      for (const [, name, value] of attributes!.matchAll(/([\w-]+)="([^"]*)"/g)) node.setAttribute(name!, value!);
      open.at(-1)!.append(node);
      if (!selfClosing) open.push(node);
    }
  }
  return root.children;
}

function legendOfTheTemplate(page: string): ShownNode {
  const legend = new ShownNode('section');
  legend.className = 'panel legend';
  const list = new ShownNode('ul');
  legend.append(new ShownNode('h2', 'Legend'), list);
  const entries = [...page.matchAll(/<li data-legend="([^"]+)">(.*?)<\/li>/g)].map(([, name, markup]) => {
    const entry = Object.assign(new ShownNode('li'), { dataset: { legend: name }, remove: () => void list.children.splice(list.children.indexOf(entry), 1) });
    entry.append(...markupNodes(markup!));
    return entry;
  });
  list.append(...entries);
  return Object.assign(legend, { querySelector: () => list.children[0] ?? null, querySelectorAll: () => [...list.children] });
}

interface Timer {
  readonly at: number;
  readonly action: () => void;
}

interface Driver {
  isTimeHeld: boolean;
  now: number;
  lastTimer: number;
  readonly timers: Map<number, Timer>;
  view: unknown;
  prints: number;
  changed?: () => void;
}

const focusedNodes = new WeakMap<ShownNode, ShownNode>();

export function focusedNode(page: ShownNode): ShownNode {
  const focused = focusedNodes.get(page);
  return focused && page.findAll((node) => node === focused).length > 0 ? focused : page;
}

const drivers = new WeakMap<ShownNode, Driver>();

const settled = () => new Promise((resolve) => setImmediate(resolve));

export const printCount = (page: ShownNode) => drivers.get(page)!.prints;

export function holdTime(page: ShownNode): void {
  drivers.get(page)!.isTimeHeld = true;
}

export function passTime(page: ShownNode, milliseconds: number): void {
  const driver = drivers.get(page)!;
  const until = driver.now + milliseconds;
  for (;;) {
    const [due] = [...driver.timers].filter(([, { at }]) => at <= until).sort(([, first], [, second]) => first.at - second.at);
    if (!due) break;
    const [id, { at, action }] = due;
    driver.timers.delete(id);
    driver.now = at;
    action();
  }
  driver.now = until;
}

export async function updateView(page: ShownNode, board: Board): Promise<void> {
  const driver = drivers.get(page)!;
  assert.ok(driver.changed, 'the page does not listen to updates of the view');
  driver.view = await viewOf(board);
  driver.changed();
  await settled();
}

interface ShownOptions {
  readonly isServed?: boolean;
  readonly today?: string;
}

export async function until(holds: () => boolean, what: string): Promise<void> {
  for (let turn = 0; turn < 500; turn += 1) {
    if (holds()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail(what);
}

export async function servedPage(url: string, { today }: Pick<ShownOptions, 'today'> = {}): Promise<ShownNode> {
  const markup = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
  const page = await runPage({ view: undefined, data: '', markup, script: await pageScript(), levelPath: [], isServed: true, today, server: url });
  await until(() => page.children.length > 0, 'the served page is not shown');
  return page;
}

export async function shownPage(board: Board, levelPath: readonly string[], { isServed = false, today }: ShownOptions = {}): Promise<ShownNode> {
  const view = await viewOf(board);
  const markup = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
  return runPage({ view, data: JSON.stringify({ [board.name]: view }), markup, script: await pageScript(), levelPath, isServed, today });
}

export function writtenPage(html: string): Promise<ShownNode> {
  const [, data] = html.match(/<script type="application\/json" id="c4-ish-views">(.*?)<\/script>/s)!;
  const [, script] = html.match(/<script type="module">(.*?)<\/script>/s)!;
  return runPage({ view: undefined, data: data!, markup: html, script: script!, levelPath: [], isServed: false });
}

interface Run {
  readonly view: unknown;
  readonly data: string;
  readonly markup: string;
  readonly script: string;
  readonly levelPath: readonly string[];
  readonly isServed: boolean;
  readonly today?: string | undefined;
  readonly server?: string;
}

const browserFetch = (server: string) => (route: string, init: RequestInit = {}) =>
  fetch(new URL(route, server), { ...init, headers: { ...(init.headers as Record<string, string> | undefined), origin: new URL(server).origin } });

const clockOn = (today: string) =>
  class extends Date {
    constructor() {
      super(today);
    }
  };

async function runPage({ view, data, markup, script, levelPath, isServed, today, server: url }: Run): Promise<ShownNode> {
  const driver: Driver = { isTimeHeld: false, now: 0, lastTimer: 0, timers: new Map(), view, prints: 0 };
  const body = new ShownNode('body');
  const shapes = { content: { cloneNode: () => ({ querySelector: (selector: string) => (selector === '.legend' ? legendOfTheTemplate(markup) : new ShownNode('shapes')) }) } };
  const created = (tag: string) => {
    const node = new ShownNode(tag);
    node.onFocus = () => void focusedNodes.set(body, node);
    return node;
  };
  const document = {
    body,
    get activeElement() { return focusedNode(body); },
    getElementById: (id: string) => (id === '' ? null : id === 'c4-ish-views' && !isServed ? new ShownNode('script', data) : id === 'c4-ish-shapes' ? shapes : (body.findAll((node) => node.id === id || node.attributes.get('id') === id)[0] ?? null)),
    createElement: created,
    createElementNS: (_: string, tag: string) => created(tag),
    getElementsByClassName: (name: string) => body.findAll((node) => (node.attributes.get('class') ?? node.className).split(' ').includes(name)),
    querySelector: () => null,
    querySelectorAll: (tag: string) => body.findAll((node) => node.tag === tag),
    addEventListener: () => {},
  };
  const location = { search: '', pathname: '/', hash: `#${levelPath.map(encodeURIComponent).join('/')}` };
  const setTimeout = (action: () => void, delay: number) => {
    if (!driver.isTimeHeld) return void action();
    driver.timers.set((driver.lastTimer += 1), { at: driver.now + delay, action });
    return driver.lastTimer;
  };
  const clearTimeout = (id: number) => void driver.timers.delete(id);
  const EventSource = class {
    addEventListener(_: string, listener: () => void) { driver.changed = listener; }
  };
  const request = url === undefined ? async () => ({ json: async () => structuredClone(driver.view) }) : browserFetch(url);
  drivers.set(body, driver);
  const server = isServed ? { EventSource, fetch: request } : {};
  const window = { print: () => void (driver.prints += 1) };
  const clock = today === undefined ? {} : { Date: clockOn(today) };
  runInNewContext(script, { ...clock, window, document, location, URLSearchParams, ...server, history: { pushState: () => {} }, addEventListener: () => {}, setTimeout, clearTimeout, innerWidth: 0, innerHeight: 0 });
  await settled();
  return body;
}
