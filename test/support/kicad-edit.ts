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
