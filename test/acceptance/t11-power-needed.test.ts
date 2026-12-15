import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { type Board, type Level, openBlock } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { writeProject } from '../support/kicad-schematic.ts';

const noPowerOf = (level: Level, name: string) => level.blocks.find((block) => block.name === name)?.flags.filter((flag) => flag.check === 'No power');
const summaryOf = (board: Board) => board.summary.filter((line) => line.check === 'No power');

async function boardWithSensor(symbol: 'POWERED' | 'GROUNDED'): Promise<Board> {
  return openProject(
    await writeProject('board', {
      sheets: [
        {
          name: 'Sensor',
          content: {
            components: [{ reference: 'U1', at: [0, 3.81], symbol }],
            powers: [{ name: 'GND', at: [0, 7.62] }],
            labels: [{ name: 'SENSE', at: [0, 0], kind: 'global_label' }],
          },
        },
        {
          name: 'Logic',
          content: {
            components: [{ reference: 'R1', at: [0, 3.81] }],
            powers: [{ name: '3V3', at: [0, 7.62] }],
            labels: [{ name: 'SENSE', at: [0, 0], kind: 'global_label' }],
          },
        },
      ],
    }),
  );
}

describe('T11 · warn about power only where it is needed', () => {
  it('should show "No power" on J1 · DB9-FEMAL as an information saying that no component is marked as needing power when pic_programmer is opened · REQ-VUE-s9nj', async () => {
    const board = await openProject(await copyFixture('pic_programmer'));

    const text = 'No power: no component of J1 · DB9-FEMAL is marked as needing power';
    assert.deepEqual(noPowerOf(openBlock(board.root, 'Outside sub-sheets'), 'J1 · DB9-FEMAL'), [{ check: 'No power', isInformation: true, text }]);
    assert.deepEqual(summaryOf(board).map((line) => [line.text, line.isInformation]), [[text, true]]);
  });

  it('should keep the "No power" warning on the Sensor block when it receives only ground and the VDD pin of U1 is a power input · REQ-VUE-s9nj', async () => {
    const board = await boardWithSensor('POWERED');

    assert.deepEqual(noPowerOf(board.root, 'Sensor'), [{ check: 'No power', text: 'No power: no power net enters Sensor' }]);
    assert.deepEqual(summaryOf(board).map((line) => line.isInformation), [undefined]);
  });

  it('should show "No power" on the Sensor block as an information when the only power input of U1 is wired to GND · REQ-VUE-s9nj', async () => {
    const board = await boardWithSensor('GROUNDED');

    assert.deepEqual(noPowerOf(board.root, 'Sensor'), [{ check: 'No power', isInformation: true, text: 'No power: no component of Sensor is marked as needing power' }]);
  });
});
