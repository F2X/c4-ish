import { runInNewContext } from 'node:vm';
import { pageScript, viewOf } from '../../src/command/static-page.ts';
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
  matches() { return false; }
  showPopover() {}
  getBoundingClientRect() { return { left: 0, right: 0, top: 0 }; }
  focus() {}
  remove() {}
  querySelector() { return null; }
  querySelectorAll() { return []; }

  findAll(matches: (node: ShownNode) => boolean): ShownNode[] {
    const below = this.children.flatMap((child) => (typeof child === 'string' ? [] : child.findAll(matches)));
    return matches(this) ? [this, ...below] : below;
  }
}

export async function shownPage(board: Board, levelPath: readonly string[]): Promise<ShownNode> {
  const data = JSON.stringify({ [board.name]: await viewOf(board) });
  const body = new ShownNode('body');
  const shapes = { content: { cloneNode: () => ({ querySelector: () => new ShownNode('shapes') }) } };
  const document = {
    body,
    getElementById: (id: string) => (id === 'c4-ish-views' ? new ShownNode('script', data) : id === 'c4-ish-shapes' ? shapes : null),
    createElement: (tag: string) => new ShownNode(tag),
    createElementNS: (_: string, tag: string) => new ShownNode(tag),
    querySelector: () => null,
    addEventListener: () => {},
  };
  const location = { search: '', pathname: '/', hash: `#${levelPath.map(encodeURIComponent).join('/')}` };
  runInNewContext(await pageScript(), { document, location, URLSearchParams, history: { pushState: () => {} }, addEventListener: () => {}, clearTimeout: () => {}, innerWidth: 0, innerHeight: 0 });
  await new Promise((resolve) => setImmediate(resolve));
  return body;
}
