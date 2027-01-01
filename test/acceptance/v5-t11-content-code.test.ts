import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { makePdf, pagesOf, savedCsv } from '../support/board-file.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { shownPage, type ShownNode } from '../support/shown-page.ts';
import { classOf } from '../support/simulated-page.ts';

async function opened(fixture: string, project: string, today?: string): Promise<ShownNode> {
  const board = await openProject(await copyFixture(fixture), project, fixture === 'pic_programmer' ? LIVING_DOC_PIC_PROGRAMMER_TEXT : undefined);
  return shownPage(board, [], today === undefined ? {} : { today });
}

const picProgrammer = (today?: string) => opened('pic_programmer', 'pic_programmer', today);

const codesOf = (file: ShownNode) => pagesOf(file).map((page) => page.findAll((node) => classOf(node) === 'content-code').map(({ text }) => text).join(''));

function codeOf(file: ShownNode): string {
  const codes = codesOf(file);
  const [, code] = /^Content code ([0-9A-F]{8})$/.exec(codes[0]!) ?? [];
  assert.ok(code, `no content code on the cover: "${codes[0]}"`);
  assert.deepEqual([...new Set(codes)], [codes[0]]);
  return code;
}

const ownText = (node: ShownNode) => [node.textContent ?? '', ...node.children.filter((child) => typeof child === 'string')].join('');
const writtenOut = (file: ShownNode) => file.findAll(() => true).map((node) => [node.tag, classOf(node), [...node.attributes].join(), ownText(node)].join(' | '));

describe('V5 T11 · the content code', () => {
  it('should print the same code on each page on A4 and on A3 when the file of pic_programmer is made twice · REQ-DOC-n00z', async () => {
    const first = await picProgrammer();
    const second = await picProgrammer();

    const codes = [codeOf(makePdf(first, 'A4')), codeOf(makePdf(second, 'A3'))];

    assert.equal(codes[0], codes[1]);
  });

  it('should print another code when the file of ecc83-pp_v2 is made after the one of ecc83-pp · REQ-DOC-n00z', async () => {
    const former = codeOf(makePdf(await opened('ecc83', 'ecc83-pp')));
    const page = await opened('ecc83', 'ecc83-pp_v2');

    const code = codeOf(makePdf(page));

    assert.notEqual(code, former);
  });

  it('should keep the code when the file is made on another day · REQ-DOC-n00z', async () => {
    const former = codeOf(makePdf(await picProgrammer('2027-01-01T12:00:00')));
    const page = await picProgrammer('2027-03-15T12:00:00');

    const code = codeOf(makePdf(page));

    assert.equal(code, former);
  });

  it('should give two identical files, apart from the creation date, when the file of pic_programmer is made twice · REQ-VUE-99vm', async () => {
    const first = writtenOut(makePdf(await picProgrammer('2027-01-01T12:00:00')));
    const page = await picProgrammer('2027-03-15T12:00:00');

    const second = writtenOut(makePdf(page));

    const differing = second.flatMap((line, index) => (line === first[index] ? [] : [[first[index]!.split(' | ').at(-1), line.split(' | ').at(-1)]]));
    assert.equal(second.length, first.length);
    assert.deepEqual(differing, [['Exported on 2027-01-01', 'Exported on 2027-03-15']]);
  });

  it('should name the CSV file with ecc83-pp, 0.1 and the content code when the parts of ecc83-pp are saved · REQ-DOC-nnkc', async () => {
    const code = codeOf(makePdf(await opened('ecc83', 'ecc83-pp')));
    const page = await opened('ecc83', 'ecc83-pp');

    const { name } = savedCsv(page);

    assert.equal(name, `ecc83-pp-0.1-${code}.csv`);
  });

  it('should name the CSV file with the board and the content code only when the parts of complex_hierarchy, which has no revision, are saved · REQ-DOC-nnkc', async () => {
    const code = codeOf(makePdf(await opened('complex_hierarchy', 'complex_hierarchy')));
    const page = await opened('complex_hierarchy', 'complex_hierarchy');

    const { name } = savedCsv(page);

    assert.equal(name, `complex_hierarchy-${code}.csv`);
  });
});
