import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { linkAt } from '../support/placed-links.ts';

const U2 = 'U2 · 74HC125';
const J1 = 'J1 · DB9-FEMAL';

describe('T35 · write a connector carrying both ways', () => {
  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with an arrowhead at each end and no warning when `connector J1 both` is written under J1 in pic_programmer · REQ-VUE-mn9p', async () => {
    const board = await editedBoard('pic_programmer', under(`block "${J1}" proposed`, 'connector J1 both'));

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual([...link.arrowheads].sort(), [J1, U2].sort());
    assert.deepEqual(board.textWarnings, []);
  });

  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with an arrowhead at each end and no warning when `connector U2 both` and `connector J1 both` are both written · REQ-VUE-mn9p', async () => {
    const board = await editedBoard('pic_programmer', (text) => under(`block "${J1}" proposed`, 'connector J1 both')(under(`block "${U2}" proposed`, 'connector U2 both')(text)));

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual([...link.arrowheads].sort(), [J1, U2].sort());
    assert.deepEqual(board.textWarnings, []);
  });

  it('should draw the link of U2 · 74HC125 and J1 · DB9-FEMAL with no arrowhead and warn "Directions disagree" when `connector U2 in` and `connector J1 both` are both written · REQ-VUE-egqs', async () => {
    const board = await editedBoard('pic_programmer', (text) => under(`block "${J1}" proposed`, 'connector J1 both')(under(`block "${U2}" proposed`, 'connector U2 in')(text)));

    const link = await linkAt(board, 'Outside sub-sheets', U2, J1);

    assert.deepEqual(link.arrowheads, []);
    assert.deepEqual(board.textWarnings, [`Directions disagree: "${U2}" — "${J1}" (U2 in, J1 both)`]);
  });
});
