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
const freshUuids = (text: string) =>
  text.replace(/\(uuid "[^"]*"\)/g, () => `(uuid "11111111-0000-4000-8000-${String((uuidCounter += 1)).padStart(12, '0')}")`);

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
