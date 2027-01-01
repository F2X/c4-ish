import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openNetlist } from '../../src/command/project-folder.ts';
import { csvRows, drawingsOf, linesOf, makePdf, pagesOf, pagesTitled, rowsOf, savedCsv } from '../support/board-file.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { classOf } from '../support/simulated-page.ts';

const COUNT = '5 components, 3 inputs, 2 outputs';

async function openedFullAdder(levelPath: readonly string[] = [], edit: (netlist: string) => string = (netlist) => netlist): Promise<ShownNode> {
  const netlist = await readFile(join(import.meta.dirname, '..', 'fixtures', 'netlists', 'forged', 'full-adder.net'), 'utf8');
  const path = join(await mkdtemp(join(tmpdir(), 'c4-ish-forged-')), 'full-adder.net');
  await writeFile(path, edit(netlist));
  return shownPage(await openNetlist(path), levelPath);
}

const partRowsOf = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(rowsOf);
const partLines = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(linesOf);
const coverLines = (file: ShownNode) => linesOf(pagesOf(file)[0]!);

describe('V5 T14 · logic circuits', () => {
  it('should order the 5 gates only, then read "Not parts: A, B, Cin (inputs), S, Cout (outputs)", when the file of "Full adder" is made · REQ-DOC-fss3', async () => {
    const page = await openedFullAdder();

    const file = makePdf(page);

    assert.deepEqual(partRowsOf(file).map(([quantity, references, value]) => [quantity, references, value]), [['2', 'U1, U2', 'XOR'], ['2', 'U3, U4', 'AND'], ['1', 'U5', 'OR']]);
    assert.equal(partLines(file).at(-1), 'Not parts: A, B, Cin (inputs), S, Cout (outputs)');
    const csv = csvRows(savedCsv(await openedFullAdder()).text).slice(1);
    assert.deepEqual(csv.map((row) => row[2]), ['XOR', 'AND', 'OR']);
  });

  it('should keep a component of value Input as a part when the netlist was not made by ForgED · REQ-DOC-fss3', async () => {
    const page = await openedFullAdder([], (netlist) => netlist.replace('(tool "ForgED 0.0.0")', '(tool "Eeschema 9.0.0")'));

    const file = makePdf(page);

    assert.deepEqual(partRowsOf(file).find((row) => row[2] === 'Input')?.slice(0, 2), ['3', 'A, B, Cin']);
    assert.deepEqual(partLines(file).filter((line) => line.startsWith('Not parts')), []);
    assert.ok(coverLines(file).includes('10 components'));
  });

  it('should read "5 components, 3 inputs, 2 outputs" on the cover when the file of "Full adder" is made · REQ-DOC-9mh1', async () => {
    const page = await openedFullAdder();

    const file = makePdf(page);

    assert.ok(coverLines(file).includes(COUNT), `the cover reads ${coverLines(file).join(' / ')}`);
  });

  it('should read "5 components, 3 inputs, 2 outputs" in the board box of the first level when "Full adder" is opened · REQ-VUE-0kdr', async () => {
    const page = await openedFullAdder();

    const [box] = drawingsOf(page)[0]!.findAll((node) => node.tag === 'g' && (classOf(node) ?? '').startsWith('block'));

    assert.ok(box!.findAll((node) => node.tag === 'text').some((node) => node.text === COUNT), `the board box reads ${box!.text}`);
  });

  it('should give "5 components, 3 inputs, 2 outputs" next to the name of the board on its blocks level when "Full adder" is opened · REQ-VUE-rd74', async () => {
    const page = await openedFullAdder(['full-adder']);

    const [path] = page.findAll((node) => node.tag === 'nav' && node.attributes.get('aria-label') === 'Level');

    assert.ok(path!.text.endsWith(`full-adder · ${COUNT}`), `the level reads ${path!.text}`);
  });
});
