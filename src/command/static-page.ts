import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import type { Board } from '../language/board.ts';
import { NETLIST_EXPORT_COMMAND } from '../language/netlist.ts';
import { type PlacedLevel, placeLevels } from './layout.ts';

export interface View {
  readonly board: Board;
  readonly levels: readonly PlacedLevel[];
}

export const PAGE_FOLDER = join(import.meta.dirname, '..', 'page');
const PAGE_SCRIPT = '<script type="module" src="/view.js"></script>';
const LATIN_EXTENDED = 'U+0100-024F,U+1E00-1EFF';
const FONT_FACES = [
  { family: 'Newsreader', weights: '200 800', file: 'Newsreader-latin.woff2' },
  { family: 'Hanken Grotesk', weights: '100 900', file: 'HankenGrotesk-latin.woff2' },
  { family: 'Newsreader', weights: '200 800', file: 'Newsreader-latin-ext.woff2', range: LATIN_EXTENDED },
  { family: 'Hanken Grotesk', weights: '100 900', file: 'HankenGrotesk-latin-ext.woff2', range: LATIN_EXTENDED },
];

export const viewOf = async (board: Board): Promise<View> => ({ board, levels: await placeLevels(board) });

async function fontFace({ family, weights, file, range }: (typeof FONT_FACES)[number]): Promise<string> {
  const data = await readFile(join(PAGE_FOLDER, 'fonts', file), 'base64');
  const unicodeRange = range === undefined ? '' : `;unicode-range:${range}`;
  return `@font-face{font-family:'${family}';font-weight:${weights};font-display:block;src:url(data:font/woff2;base64,${data}) format('woff2')${unicodeRange}}`;
}

export async function pageShell(): Promise<string> {
  const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
  const fonts = (await Promise.all(FONT_FACES.map(fontFace))).join('\n');
  return page.replace('<style>', () => `<style id="c4-ish-fonts">\n${fonts}\n</style>\n<style>`);
}

const strippedScript = async (fileName: string) => stripTypeScriptTypes(await readFile(join(PAGE_FOLDER, fileName), 'utf8'));

export async function pageScript(): Promise<string> {
  const simulation = (await strippedScript('simulation.ts')).replace(/^export /gm, '');
  const view = (await strippedScript('view.ts')).replace(/^import [^\n]* from '\.\/simulation\.ts';$/m, '');
  return `${simulation}${view}`;
}

const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function refusalPage(message: string): Promise<string> {
  const page = await pageShell();
  const text = escapeHtml(message).replace(NETLIST_EXPORT_COMMAND, (command) => `<code>${command}</code>`);
  return page.replace(/<body>[\s\S]*<\/body>/, () => `<body>\n<main class="refusal" role="alert"><h1>Not opened</h1><p>${text}</p></main>\n</body>`);
}

export async function staticPage(views: Readonly<Record<string, View>>): Promise<string> {
  const page = await pageShell();
  const data = JSON.stringify(views).replaceAll('<', '\\u003c');
  const inlined = `<script type="application/json" id="c4-ish-views">${data}</script>\n<script type="module">${await pageScript()}</script>`;
  return page.replace(PAGE_SCRIPT, () => inlined);
}
