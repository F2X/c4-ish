import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function copyFixture(name: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), `c4-ish-${name}-`));
  await cp(join(import.meta.dirname, '..', 'fixtures', name), folder, { recursive: true, filter: (source) => !/(\.blocks|\.c4-ish)$/.test(source) });
  return folder;
}

function symbolSpan(source: string, reference: string): [number, number] {
  const property = source.indexOf(`(property "Reference" "${reference}"`);
  if (property < 0) throw new Error(`No symbol ${reference}`);
  const start = source.lastIndexOf('\n\t(symbol\n', property) + 1;
  let depth = 0;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === '(') depth += 1;
    if (source[index] === ')' && (depth -= 1) === 0) return [start, index + 1];
  }
  throw new Error(`Unclosed symbol ${reference}`);
}

let uuidCounter = 0;
const freshUuid = () => `11111111-0000-4000-8000-${String((uuidCounter += 1)).padStart(12, '0')}`;
const freshUuids = (text: string) => text.replace(/\(uuid "[^"]*"\)/g, () => `(uuid "${freshUuid()}")`);

async function editSheet(folder: string, file: string, edit: (source: string) => string): Promise<void> {
  const path = join(folder, file);
  await writeFile(path, edit(await readFile(path, 'utf8')));
}

export const addCopyOf = (folder: string, file: string, reference: string, newReference: string) =>
  editSheet(folder, file, (source) => {
    const [start, end] = symbolSpan(source, reference);
    const copy = freshUuids(source.slice(start, end).replaceAll(`"${reference}"`, `"${newReference}"`));
    return `${source.slice(0, end)}\n\t${copy}${source.slice(end)}`;
  });

export const renumber = (folder: string, file: string, renames: Readonly<Record<string, string>>) =>
  editSheet(folder, file, (source) => {
    const spans = Object.keys(renames).map((reference) => [reference, ...symbolSpan(source, reference)] as const).sort((a, b) => b[1] - a[1]);
    let edited = source;
    for (const [reference, start, end] of spans) {
      edited = `${edited.slice(0, start)}${edited.slice(start, end).replaceAll(`"${reference}"`, `"${renames[reference]}"`)}${edited.slice(end)}`;
    }
    return edited;
  });

export const removeSymbol = (folder: string, file: string, reference: string) =>
  editSheet(folder, file, (source) => {
    const [start, end] = symbolSpan(source, reference);
    return `${source.slice(0, start)}${source.slice(end + 1)}`;
  });

export const changeValue = (folder: string, file: string, reference: string, value: string) =>
  editSheet(folder, file, (source) => {
    const [start, end] = symbolSpan(source, reference);
    const symbol = source.slice(start, end).replace(/\(property "Value" "[^"]*"/, `(property "Value" "${value}"`);
    return `${source.slice(0, start)}${symbol}${source.slice(end)}`;
  });

export const changeValueOfEveryUnit = (folder: string, file: string, value: string, former: string) =>
  editSheet(folder, file, (source) => source.replaceAll(`(property "Value" "${former}"`, `(property "Value" "${value}"`));

function everySymbolOf(source: string, reference: string): [number, number][] {
  const spans: [number, number][] = [];
  for (let from = 0; source.indexOf(`(property "Reference" "${reference}"`, from) >= 0; from = spans.at(-1)![1]) {
    const [start, end] = symbolSpan(source.slice(from), reference);
    spans.push([from + start, from + end]);
  }
  if (spans.length === 0) throw new Error(`No symbol ${reference}`);
  return spans;
}

const editEveryUnitOf = (folder: string, file: string, reference: string, edit: (symbol: string) => string) =>
  editSheet(folder, file, (source) =>
    everySymbolOf(source, reference).reverse().reduce((edited, [start, end]) => `${edited.slice(0, start)}${edit(edited.slice(start, end))}${edited.slice(end)}`, source),
  );

export const revalueComponent = (folder: string, file: string, reference: string, value: string) =>
  editEveryUnitOf(folder, file, reference, (symbol) => symbol.replace(/\(property "Value" "[^"]*"/, `(property "Value" "${value}"`));

export const renumberComponent = (folder: string, file: string, reference: string, newReference: string) =>
  editEveryUnitOf(folder, file, reference, (symbol) => symbol.replaceAll(`"${reference}"`, `"${newReference}"`));

export const markDoNotPopulate = (folder: string, file: string, reference: string) =>
  editEveryUnitOf(folder, file, reference, (symbol) => symbol.replace('(dnp no)', '(dnp yes)'));

const editSymbol = (folder: string, file: string, reference: string, edit: (symbol: string) => string) =>
  editSheet(folder, file, (source) => {
    const [start, end] = symbolSpan(source, reference);
    return `${source.slice(0, start)}${edit(source.slice(start, end))}${source.slice(end)}`;
  });

export const changeFootprint = (folder: string, file: string, reference: string, footprint: string) =>
  editSymbol(folder, file, reference, (symbol) => symbol.replace(/\(property "Footprint" "[^"]*"/, `(property "Footprint" "${footprint}"`));

export const mirror = (folder: string, file: string, reference: string) =>
  editSymbol(folder, file, reference, (symbol) => symbol.replace(/\(at [^)]*\)/, (at) => `${at}\n\t\t(mirror x)`));

export async function moveSideways(folder: string, file: string, reference: string, by: number, pins: readonly (readonly [number, number])[]): Promise<void> {
  await editSymbol(folder, file, reference, (symbol) => symbol.replace(/\(at ([\d.]+) /, (_, x: string) => `(at ${(Number(x) + by).toFixed(2)} `));
  const wires = pins.map(([x, y]) => `\t(wire\n\t\t(pts\n\t\t\t(xy ${x} ${y}) (xy ${(x + by).toFixed(2)} ${y})\n\t\t)\n\t\t(uuid "${freshUuid()}")\n\t)\n`).join('');
  await editSheet(folder, file, (source) => source.replace('\t(symbol\n', () => `${wires}\t(symbol\n`));
}

export const setRevision = (folder: string, file: string, revision: string) =>
  editSheet(folder, file, (source) => source.replace(/\(rev "[^"]*"\)/, `(rev "${revision}")`));

function topElements(source: string, head: string): string[] {
  return source.match(new RegExp(`\\n\\t\\(${head}\\n[\\s\\S]*?\\n\\t\\)(?=\\n)`, 'g')) ?? [];
}

function theOnly<T>(found: readonly T[], what: string): T {
  if (found.length !== 1) throw new Error(`${found.length} found for ${what}`);
  return found[0]!;
}

const sheetNamed = (source: string, name: string) => theOnly(topElements(source, 'sheet').filter((sheet) => sheet.includes(`(property "Sheetname" "${name}"`)), `sheet ${name}`);
const uuidOf = (element: string) => /\(uuid "([^"]*)"\)/.exec(element)![1]!;
const rootPathOf = (source: string) => `/${uuidOf(source)}`;

const editSheetSymbol = (folder: string, file: string, name: string, edit: (sheet: string) => string) =>
  editSheet(folder, file, (source) => {
    const sheet = sheetNamed(source, name);
    return source.replace(sheet, () => edit(sheet));
  });

export const markSheetDoNotPopulate = (folder: string, file: string, name: string) =>
  editSheetSymbol(folder, file, name, (sheet) => sheet.replace('(dnp no)', '(dnp yes)'));

export const excludeSheetFromBom = (folder: string, file: string, name: string) =>
  editSheetSymbol(folder, file, name, (sheet) => sheet.replace('(in_bom yes)', '(in_bom no)'));

export async function nestSheet(folder: string, rootFile: string, name: string): Promise<void> {
  const source = await readFile(join(folder, rootFile), 'utf8');
  const sheet = sheetNamed(source, name);
  const innerFile = /\(property "Sheetfile" "([^"]*)"/.exec(sheet)![1]!;
  const outerPath = `${rootPathOf(source)}/${uuidOf(sheet)}`;
  const innerUuid = freshUuid();
  const inner = sheet.replace(uuidOf(sheet), innerUuid).replace(`"${name}"`, '"inner"').replace(`(path "${rootPathOf(source)}"`, `(path "${outerPath}"`);
  const version = /\(version \d+\)/.exec(source)![0];
  await writeFile(join(folder, 'middle.kicad_sch'), `(kicad_sch\n\t${version}\n\t(uuid "${freshUuid()}")\n\t(lib_symbols)${inner}\n)\n`);
  await editSheet(folder, rootFile, (root) => root.replace(sheet, () => sheet.replace(`"${innerFile}"`, '"middle.kicad_sch"')));
  await editSheet(folder, innerFile, (child) => child.replaceAll(`(path "${outerPath}"`, `(path "${outerPath}/${innerUuid}"`));
}

const unitOf = (source: string, reference: string, unit: number) =>
  theOnly(topElements(source, 'symbol').filter((symbol) => symbol.includes(`(reference "${reference}")`) && symbol.includes(`\n\t\t(unit ${unit})`)), `unit ${unit} of ${reference}`);

const instanceAt = (symbol: string, path: string) => theOnly([...symbol.matchAll(/\n\t{4}\(path "([^"]*)"[\s\S]*?\n\t{4}\)/g)].filter((found) => found[1] === path), `instance ${path}`)[0];

export async function giveUnitToOtherUse(folder: string, rootFile: string, file: string, reference: string, unit: number, from: string, to: string): Promise<void> {
  const root = await readFile(join(folder, rootFile), 'utf8');
  const [fromPath, toPath] = [from, to].map((name) => `${rootPathOf(root)}/${uuidOf(sheetNamed(root, name))}`) as [string, string];
  await editSheet(folder, file, (source) => {
    const symbol = unitOf(source, reference, unit);
    const [fromInstance, toInstance] = [instanceAt(symbol, fromPath), instanceAt(symbol, toPath)];
    const edited = symbol
      .replace(fromInstance, () => fromInstance.replace(`"${reference}"`, '"U901"'))
      .replace(toInstance, () => toInstance.replace(/\(reference "[^"]*"\)/, `(reference "${reference}")`));
    return source.replace(symbol, () => edited);
  });
}

export async function moveUnitToRoot(folder: string, rootFile: string, file: string, reference: string, unit: number, from: string): Promise<void> {
  const root = await readFile(join(folder, rootFile), 'utf8');
  const source = await readFile(join(folder, file), 'utf8');
  const symbol = unitOf(source, reference, unit);
  const instance = instanceAt(symbol, `${rootPathOf(root)}/${uuidOf(sheetNamed(root, from))}`);
  const library = /\(lib_id "([^"]*)"\)/.exec(symbol)![1]!;
  const definition = new RegExp(`\\n\\t\\t\\(symbol "${library}"[\\s\\S]*?\\n\\t\\t\\)(?=\\n)`).exec(source)![0];
  const moved = freshUuids(symbol).replace(/\(instances[\s\S]*\n\t\t\)/, () => `(instances\n\t\t\t(project "${rootFile.replace('.kicad_sch', '')}"\n\t\t\t\t(path "${rootPathOf(root)}"\n\t\t\t\t\t(reference "${reference}")\n\t\t\t\t\t(unit ${unit})\n\t\t\t\t)\n\t\t\t)\n\t\t)`);
  const firstSheet = topElements(root, 'sheet')[0]!;
  await editSheet(folder, file, (child) => child.replace(symbol, () => symbol.replace(instance, '')));
  await editSheet(folder, rootFile, (parent) =>
    parent.replace('(lib_symbols', () => `(lib_symbols${parent.includes(`(symbol "${library}"`) ? '' : definition}`).replace(firstSheet, () => `${moved}${firstSheet}`),
  );
}

export const addArea = (folder: string, file: string, corners: readonly (readonly [number, number])[], { dnp = true, inBom = true } = {}) =>
  editSheet(folder, file, (source) => {
    const points = corners.map(([x, y]) => `(xy ${x} ${y})`).join(' ');
    const area = `\t(rule_area\n\t\t(exclude_from_sim no)\n\t\t(in_bom ${inBom ? 'yes' : 'no'})\n\t\t(on_board yes)\n\t\t(dnp ${dnp ? 'yes' : 'no'})\n\t\t(polyline\n\t\t\t(pts ${points})\n\t\t\t(uuid "${freshUuid()}")\n\t\t)\n\t)\n`;
    return source.replace('\t(symbol\n', () => `${area}\t(symbol\n`);
  });

export const rectangle = (left: number, top: number, right: number, bottom: number): [number, number][] => [[left, top], [right, top], [right, bottom], [left, bottom]];
