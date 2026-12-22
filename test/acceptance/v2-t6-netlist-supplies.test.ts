import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { openNetlist } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import { railsAt } from '../support/placed-rails.ts';

const PIC_PROGRAMMER = fileURLToPath(new URL('../fixtures/netlists/kicad-cli/pic_programmer.net', import.meta.url));
const CONVERTED = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const ROOT_LEVEL = 'pic_programmer';

async function picOpenedAlone(edit: (draft: string) => string = (draft) => draft): Promise<Board> {
  const draft = draftBlocksText(await openNetlist(PIC_PROGRAMMER));
  const text = edit(draft);
  return openNetlist(PIC_PROGRAMMER, text === draft ? undefined : text);
}

function withSupplies(block: string, net: string): (draft: string) => string {
  return (draft) => {
    const header = `block "${block}" proposed\n`;
    assert.ok(draft.includes(header), `${block} is not in the draft`);
    return draft.replace(header, `${header}  supplies ${net}\n`);
  };
}

const blockOf = (board: Board, name: string) => {
  const block = board.root.blocks.find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not a block`);
  return block;
};
const hasNoPower = (board: Board, name: string) => blockOf(board, name).flags.some((flag) => flag.check === 'No power');
const shape = (rails: Awaited<ReturnType<typeof railsAt>>) => rails.map(({ text, sources, receivers }) => ({ text, sources, receivers }));

describe('see the supplies of a netlist opened on its own', () => {
  it('should ignore the line power VBAT and warn Not in the netlist: VBAT when it is written in pic_programmer.blocks and the pic_programmer netlist is opened alone · REQ-VUE-9f2s', async () => {
    const board = await picOpenedAlone((draft) => `${draft}power VBAT\n`);

    assert.ok(board.textWarnings.includes('Not in the netlist: VBAT'), board.textWarnings.join('\n'));
    assert.ok(!board.root.blocks.some((block) => block.powerNets.includes('VBAT')));
  });
  it('should make VPP a power net when supplies VPP is written under the block U4 · LT1373 and the pic_programmer netlist is opened alone · REQ-VUE-6kys', async () => {
    const board = await picOpenedAlone(withSupplies('U4 · LT1373', 'VPP'));

    assert.ok(blockOf(board, 'U4 · LT1373').powerNets.includes('VPP'));
  });
  it('should draw a rail VPP from U4 · LT1373 reaching U2 · 74HC125, marked Declared when Show origin is on, when supplies VPP is written under the block U4 · LT1373 and the pic_programmer netlist is opened alone · REQ-VUE-ygs9', async () => {
    const board = await picOpenedAlone(withSupplies('U4 · LT1373', 'VPP'));

    const [rails, withOrigin] = [await railsAt(board, ROOT_LEVEL, 'VPP'), await railsAt(board, ROOT_LEVEL, 'VPP', true)];

    assert.deepEqual(shape(rails), [{ text: 'VPP · power', sources: ['U4 · LT1373'], receivers: ['U2 · 74HC125'] }]);
    assert.deepEqual(withOrigin.map(({ text }) => text), ['VPP · power · Declared']);
  });
  it('should make VCC a power net entering U2 · 74HC125 and U4 · LT1373, and /pic_sockets/VCC_PIC one entering pic_sockets, when the pic_programmer netlist is opened alone · REQ-VUE-d667', async () => {
    const board = await picOpenedAlone();

    assert.ok(blockOf(board, 'U2 · 74HC125').powerNets.includes('VCC'));
    assert.ok(blockOf(board, 'U4 · LT1373').powerNets.includes('VCC'));
    assert.ok(blockOf(board, 'pic_sockets').powerNets.includes('/pic_sockets/VCC_PIC'));
  });
  it('should draw a rail VCC from U2 · 74HC125, the block of U3, reaching U4 · LT1373 when the pic_programmer netlist is opened alone · REQ-VUE-q88z', async () => {
    const board = await picOpenedAlone();

    const rails = await railsAt(board, ROOT_LEVEL, 'VCC');

    assert.ok(blockOf(board, 'U2 · 74HC125').components.some((component) => component.reference === 'U3'));
    assert.deepEqual(shape(rails), [{ text: 'VCC · power', sources: ['U2 · 74HC125'], receivers: ['U4 · LT1373'] }]);
  });
  it('should draw no rail /pic_sockets/VCC_PIC and keep it in the power nets of pic_sockets when the pic_programmer netlist is opened alone · REQ-VUE-kr0n', async () => {
    const board = await picOpenedAlone();

    const rails = await railsAt(board, ROOT_LEVEL, '/pic_sockets/VCC_PIC');

    assert.deepEqual(rails, []);
    assert.ok(blockOf(board, 'pic_sockets').powerNets.includes('/pic_sockets/VCC_PIC'));
  });
  it('should give pic_sockets the ground GND when the pic_programmer netlist is opened alone · REQ-VUE-ttzp', async () => {
    const board = await picOpenedAlone();

    assert.deepEqual(blockOf(board, 'pic_sockets').groundNets, ['GND']);
  });
  it('should flag J1 · DB9-FEMAL No power and not pic_sockets when the pic_programmer netlist is opened alone · REQ-VUE-ke4h', async () => {
    const board = await picOpenedAlone();

    assert.equal(hasNoPower(board, 'J1 · DB9-FEMAL'), true);
    assert.equal(hasNoPower(board, 'pic_sockets'), false);
  });
  it('should make VPP a power net of U2 · 74HC125 and U4 · LT1373 with no rail when power VPP is written in pic_programmer.blocks and the pic_programmer netlist is reopened · REQ-VUE-rrwq', async () => {
    const board = await picOpenedAlone((draft) => `${draft}power VPP\n`);

    const rails = await railsAt(board, ROOT_LEVEL, 'VPP');

    assert.ok(blockOf(board, 'U2 · 74HC125').powerNets.includes('VPP'));
    assert.ok(blockOf(board, 'U4 · LT1373').powerNets.includes('VPP'));
    assert.deepEqual(rails, []);
    assert.deepEqual(board.textWarnings, []);
  });
  it('should flag no block No power and state that the author marked no power when the converted ecc83-pp.net is opened alone · REQ-VUE-jb6x', async () => {
    const board = await openNetlist(CONVERTED);

    assert.ok(!board.root.blocks.some((block) => block.flags.some((flag) => flag.check === 'No power')));
    assert.ok(board.summary.some((line) => line.text === 'No power: not checked, the author marked no power net other than ground'));
  });
});
