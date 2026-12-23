import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const BLOCK = 'Alimentation négative';
const MARK = '? assumption';
const PROTOTYPE_ROLE = '  role Makes -VAA from VCC with a charge pump\n';
const SURE = 'Makes -VAA from VCC with a charge pump';
const OTHER_SURE = 'It feeds only the negative rail of the two amplifier channels';
const ASSUMED = '-VAA is about -5 V';
const OTHER_ASSUMED = 'It draws only a few milliamps from VCC';

const sure = (sentence: string) => `  role ${sentence}`;
const assumed = (sentence: string) => `  ? role ${sentence}`;

const openedPage = (roleLines: readonly string[]) => openedWith(PROTOTYPE_TEXT.replace(PROTOTYPE_ROLE, `${roleLines.join('\n')}\n`));

async function openedWith(blocksText: string): Promise<ShownNode> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(join(folder, 'complex_hierarchy.blocks'), blocksText);
  const board = await startProject(folder);
  return shownPage(board, [board.root.title]);
}

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function boxOf(page: ShownNode, name: string): ShownNode {
  const [box] = page.findAll((node) => node.tag === 'g' && classOf(node).startsWith('block ') && node.attributes.get('aria-label') === name);
  assert.ok(box, `${name} is not drawn`);
  return box;
}

const linesOf = (page: ShownNode, name = BLOCK) =>
  boxOf(page, name)
    .findAll((node) => classOf(node).startsWith('block-line'))
    .map((node) => ({ kind: classOf(node).replace('block-line is-', ''), text: node.text }));

const textsOf = (lines: ReturnType<typeof linesOf>, kind: string) => lines.filter((line) => line.kind === kind).map((line) => line.text);

function showOrigin(page: ShownNode): void {
  const [box] = page.findAll((node) => node.tag === 'input');
  Object.assign(box!, { checked: true });
  box!.fire('change');
}

function roleInDetails(page: ShownNode): ShownNode {
  boxOf(page, BLOCK).fire('mouseenter');
  const [role] = page.findAll((node) => node.tag === 'li' && node.text.startsWith('Role: '));
  assert.ok(role, 'the details show no role');
  return role;
}

const marksIn = (node: ShownNode) => node.findAll((child) => child.className === 'assumption-mark').map((child) => child.text);

function assertCutBeforeMark(page: ShownNode, role: string): void {
  const lines = linesOf(page);
  const end = lines.findLastIndex((line) => line.kind === 'role');
  assert.ok(role.length > 80);
  assert.equal(textsOf(lines, 'role').join(' '), `${role.slice(0, 80).trimEnd()}…`);
  assert.deepEqual(lines[end + 1], { kind: 'assumption', text: MARK });
  assert.equal(textsOf(lines, 'assumption').length, 1);
}

describe('the assumption mark on a role, wherever the role is shown', () => {
  it('should show "? assumption" twice in the details of "Alimentation négative", once after each assumed sentence, when its role in complex_hierarchy has three lines, the first and the third marked as assumptions · REQ-VUE-bd72', async () => {
    const page = await openedPage([assumed(ASSUMED), sure(SURE), assumed(OTHER_ASSUMED)]);
    const style = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');

    const role = roleInDetails(page);

    assert.equal(role.text, `Role: ${ASSUMED} ${MARK} ${SURE} ${OTHER_ASSUMED} ${MARK}`);
    assert.deepEqual(marksIn(role), [MARK, MARK]);
    assert.match(style, /\.assumption-mark\s*\{[^}]*border:[^;}]*dashed/);
  });

  it('should still show "? assumption" after the "…" in the box of "Alimentation négative" when its role in complex_hierarchy is longer than 80 characters and its last line is marked as an assumption · REQ-VUE-3x8d', async () => {
    const page = await openedPage([sure(SURE), sure(OTHER_SURE), assumed(ASSUMED)]);

    assertCutBeforeMark(page, `${SURE} ${OTHER_SURE} ${ASSUMED}`);
  });

  it('should show the role whole in the details of "Alimentation négative", with "? assumption" after the assumed sentence, when its role in complex_hierarchy is longer than 80 characters and its last line is marked as an assumption · REQ-VUE-bd72', async () => {
    const page = await openedPage([sure(SURE), sure(OTHER_SURE), assumed(ASSUMED)]);

    const role = roleInDetails(page);

    assert.equal(role.text, `Role: ${SURE} ${OTHER_SURE} ${ASSUMED} ${MARK}`);
    assert.deepEqual(marksIn(role), [MARK]);
  });

  it('should read "Name: ▲ written · Role: ▲ written · ? assumption · Category: ■ read · Components: ■ read · Supply: ■ read" on the last line of the box of "Alimentation négative" when "Show origin" is on and the line role -VAA is about -5 V is marked as an assumption · REQ-VUE-0x36', async () => {
    const page = await openedPage([sure(SURE), assumed(ASSUMED)]);

    showOrigin(page);
    const lines = linesOf(page);

    assert.equal(textsOf(lines, 'origin').join(' · '), `Name: ▲ written · Role: ▲ written · ${MARK} · Category: ■ read · Components: ■ read · Supply: ■ read`);
    assert.equal(lines.at(-1)!.kind, 'origin');
  });

  it('should show "? assumption" nowhere in the box of "Régulateur 5 V", which has no marked line, when "Show origin" is on and a role line of "Alimentation négative" is marked as an assumption · REQ-VUE-0x36', async () => {
    const page = await openedPage([sure(SURE), assumed(ASSUMED)]);

    showOrigin(page);
    const lines = linesOf(page, 'Régulateur 5 V');

    assert.ok(textsOf(lines, 'origin').join(' · ').includes('Role: ▲ written'));
    assert.equal(lines.some((line) => line.text.includes(MARK)), false);
  });

  it('should still show "? assumption" after the "…" in the box of "Alimentation négative" when its role in complex_hierarchy is longer than 80 characters, its first line is marked as an assumption and the cut falls in the part that is not · REQ-VUE-3x8d', async () => {
    const page = await openedPage([assumed(ASSUMED), sure(SURE), sure(OTHER_SURE)]);

    assertCutBeforeMark(page, `${ASSUMED} ${SURE} ${OTHER_SURE}`);
  });

  it('should read "Name: ▲ written · Role: ▲ written · Components: ■ read · Supply: ▲ written · ? assumption" on the origins line of the box of "Entrée haute tension" when "Show origin" is on and the blocks text of complex_hierarchy holds ? supplies HT under it · REQ-VUE-0x36', async () => {
    const page = await openedWith(PROTOTYPE_TEXT.replace('  supplies HT\n', '  ? supplies HT\n'));

    showOrigin(page);
    const lines = linesOf(page, 'Entrée haute tension');

    assert.equal(textsOf(lines, 'origin').join(' · '), `Name: ▲ written · Role: ▲ written · Components: ■ read · Supply: ▲ written · ${MARK}`);
  });
});
