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
  #isPopoverOpen = false;

  constructor(tag: string, textContent?: string) {
    this.tag = tag;
    this.textContent = textContent;
  }

  get text(): string {
    return [this.textContent ?? '', ...this.children.map((child) => (typeof child === 'string' ? child : child.text))].join('');
  }

  append(...added: (ShownNode | string)[]) { this.children.push(...added); }
  replaceChildren(...added: (ShownNode | string)[]) { this.children.splice(0, this.children.length, ...added); }
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  addEventListener(type: string, listener: () => void) { this.#listeners.set(type, listener); }
  click() { this.fire('click'); }
  fire(type: string) { this.#listeners.get(type)!(); }
  matches(selector: string) { return selector === ':popover-open' && this.#isPopoverOpen; }
  showPopover() { this.#isPopoverOpen = true; }
  hidePopover() { this.#isPopoverOpen = false; }
  getBoundingClientRect() { return { left: 0, right: 0, top: 0 }; }
  focus() { this.#listeners.get('focus')?.(); }
  remove() {}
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

export async function shownPage(board: Board, levelPath: readonly string[]): Promise<ShownNode> {
  const data = JSON.stringify({ [board.name]: await viewOf(board) });
  const body = new ShownNode('body');
  const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
  const shapes = { content: { cloneNode: () => ({ querySelector: (selector: string) => (selector === '.legend' ? legendOfTheTemplate(page) : new ShownNode('shapes')) }) } };
  const document = {
    body,
    getElementById: (id: string) => (id === 'c4-ish-views' ? new ShownNode('script', data) : id === 'c4-ish-shapes' ? shapes : (body.findAll((node) => node.id === id || node.attributes.get('id') === id)[0] ?? null)),
    createElement: (tag: string) => new ShownNode(tag),
    createElementNS: (_: string, tag: string) => new ShownNode(tag),
    querySelector: () => null,
    addEventListener: () => {},
  };
  const location = { search: '', pathname: '/', hash: `#${levelPath.map(encodeURIComponent).join('/')}` };
  runInNewContext(await pageScript(), { document, location, URLSearchParams, history: { pushState: () => {} }, addEventListener: () => {}, setTimeout: (action: () => void) => action(), clearTimeout: () => {}, innerWidth: 0, innerHeight: 0 });
  await new Promise((resolve) => setImmediate(resolve));
  return body;
}
