import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const MARK = '? assumption';
const PURPOSE = 'Amplifies two commands to high voltage to drive two piezo actuators.';
const ASSUMED_PURPOSE = [`purpose ${PURPOSE}\n`, `? purpose ${PURPOSE}\n`] as const;
const ASSUMED_OUTSIDE = ['  outside P101 "Source haute tension"\n', '  ? outside P101 "Source haute tension"\n'] as const;

async function openedBoard([sure, assumed]: readonly [string, string]) {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(join(folder, 'complex_hierarchy.blocks'), PROTOTYPE_TEXT.replace(sure, assumed));
  return startProject(folder);
}

async function openedPage(marked: readonly [string, string], ...inside: string[]): Promise<ShownNode> {
  const board = await openedBoard(marked);
  return shownPage(board, [board.root.title, ...inside]);
}

const openedFirstLevel = async (marked: readonly [string, string]) => shownPage(await openedBoard(marked), []);

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function showOrigin(page: ShownNode): void {
  const [box] = page.findAll((node) => node.tag === 'input');
  Object.assign(box!, { checked: true });
  box!.fire('change');
}

function purposeOf(page: ShownNode): string {
  const [purpose] = page.findAll((node) => node.tag === 'p' && node.className.startsWith('purpose '));
  assert.ok(purpose, 'no purpose is shown under the title');
  return purpose.text;
}

const textsOf = (box: ShownNode, isWanted: (kind: string) => boolean) => box.findAll((node) => isWanted(classOf(node))).map((node) => node.text);

function outsideBoxOf(page: ShownNode, reference: string): ShownNode {
  const [box] = page.findAll((node) => classOf(node) === 'block is-outside' && node.findAll((line) => line.text === `On connector ${reference}`).length > 0);
  assert.ok(box, `no outside box of ${reference} is drawn`);
  return box;
}

const nameAndMarkOf = (box: ShownNode) => textsOf(box, (kind) => kind === 'block-name' || kind === 'block-line is-assumption').join(' ');


describe('a purpose or an outside name given by a line marked as an assumption', () => {
  it('should read "Source haute tension ? assumption" and the origins line "Name: ▲ written · ? assumption · Connector: ■ read" on the outside box of P101 of the blocks level when "Show origin" is on and the blocks text of complex_hierarchy holds ? outside P101 "Source haute tension" · REQ-VUE-q7jq', async () => {
    const page = await openedPage(ASSUMED_OUTSIDE);

    showOrigin(page);
    const box = outsideBoxOf(page, 'P101');

    assert.equal(nameAndMarkOf(box), `Source haute tension ${MARK}`);
    assert.equal(textsOf(box, (kind) => kind === 'block-line is-origin').join(' · '), `Name: ▲ written · ${MARK} · Connector: ■ read`);
  });

  it('should end the purpose under the title of ampli_ht_vertical with "piezo actuators. ? assumption" when the blocks text of complex_hierarchy holds ? purpose Amplifies two commands to high voltage to drive two piezo actuators. · REQ-VUE-xpvq', async () => {
    const page = await openedPage(ASSUMED_PURPOSE, 'ampli_ht_vertical');

    const purpose = purposeOf(page);

    assert.equal(purpose, `${PURPOSE} ${MARK}`);
  });

  it('should end the purpose under the title of the first level with "piezo actuators. ? assumption" when the blocks text of complex_hierarchy holds ? purpose Amplifies two commands to high voltage to drive two piezo actuators. · REQ-VUE-xpvq', async () => {
    const page = await openedFirstLevel(ASSUMED_PURPOSE);

    const purpose = purposeOf(page);

    assert.equal(purpose, `${PURPOSE} ${MARK}`);
  });

  it('should read "Source haute tension ? assumption" on the outside box of P101 of the first level when the blocks text of complex_hierarchy holds ? outside P101 "Source haute tension" · REQ-VUE-q7jq', async () => {
    const page = await openedFirstLevel(ASSUMED_OUTSIDE);

    const box = outsideBoxOf(page, 'P101');

    assert.equal(nameAndMarkOf(box), `Source haute tension ${MARK}`);
  });

  it('should read "Source haute tension ? assumption" on the outside box of P101 of the blocks level when the blocks text of complex_hierarchy holds ? outside P101 "Source haute tension" · REQ-VUE-q7jq', async () => {
    const page = await openedPage(ASSUMED_OUTSIDE);

    const box = outsideBoxOf(page, 'P101');

    assert.equal(nameAndMarkOf(box), `Source haute tension ${MARK}`);
  });

  it('should read "Alimentation 12 V", with no mark, on the outside box of P102 whose outside line is not marked when the blocks text of complex_hierarchy holds ? outside P101 "Source haute tension" · REQ-VUE-q7jq', async () => {
    const page = await openedPage(ASSUMED_OUTSIDE);

    const box = outsideBoxOf(page, 'P102');

    assert.equal(nameAndMarkOf(box), 'Alimentation 12 V');
    assert.equal(box.text.includes(MARK), false);
  });
});
