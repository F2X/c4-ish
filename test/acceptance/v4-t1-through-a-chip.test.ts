import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { type ShownNode } from '../support/shown-page.ts';
import { classOf, detailsOf, labelOf, picProgrammer, set, simulating, sondeXilinx, stateOf, turnSimulateOn } from '../support/simulated-page.ts';

function railLabel(page: ShownNode, net: string): string {
  const label = page.findAll((node) => classOf(node) === 'supply-label').find((candidate) => candidate.findAll((node) => classOf(node) === 'supply-name').some((name) => name.text === net));
  assert.ok(label, `no rail ${net} is drawn`);
  return label.text;
}

const statesShown = (page: ShownNode) => page.findAll((node) => classOf(node) === 'signal-state' || labelOf(node).startsWith('Set ')).length;

describe('a simulation that goes through a logic chip', () => {
  it('should read "unknown" on the rail VCC_PIC when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-sd7q', async () => {
    const page = await picProgrammer({ blocksText: LIVING_DOC_PIC_PROGRAMMER_TEXT });

    turnSimulateOn(page);

    assert.equal(railLabel(page, 'VCC_PIC'), 'VCC_PIC · power · unknown');
  });

  it('should read 1 with the word "supply" on the rail VCC when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-sd7q', async () => {
    const page = await picProgrammer();

    turnSimulateOn(page);

    assert.equal(railLabel(page, 'VCC'), 'VCC · power · 1 (supply)');
  });

  it('should read "unknown" on TDI-DIN when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-ffkk', async () => {
    const page = await sondeXilinx();

    turnSimulateOn(page);

    assert.equal(stateOf(page, 'TDI-DIN'), 'unknown');
  });

  it('should read 0 on PC-DATA-IN when DATA-RB7 is set to 0 in pic_programmer · REQ-SIM-ffkk', async () => {
    const page = await simulating(picProgrammer());

    set(page, 'DATA-RB7', 0);

    assert.equal(stateOf(page, 'PC-DATA-IN'), '0 (deduced)');
  });

  it('should keep DATA-RB7 at "unknown" when PC-DATA-OUT is set to 1 in a copy of pic_programmer where U2 has the value 74HC125N · REQ-SIM-z592', async () => {
    const page = await simulating(picProgrammer({ u2: '74HC125N' }));

    set(page, 'PC-DATA-OUT', 1);

    assert.equal(stateOf(page, 'DATA-RB7'), 'unknown');
  });

  it('should read on DATA-RB7 the state set on PC-DATA-OUT when U2 has the value 74hc125, in lower case, in a copy of pic_programmer · REQ-SIM-z592', async () => {
    const page = await simulating(picProgrammer({ u2: '74hc125' }));

    set(page, 'PC-DATA-OUT', 1);

    assert.equal(stateOf(page, 'DATA-RB7'), '1 (deduced)');
  });

  it('should read on DATA-RB7 the state set on PC-DATA-OUT when U2 has the value 74LS125 in a copy of pic_programmer · REQ-SIM-26zs', async () => {
    const page = await simulating(picProgrammer({ u2: '74LS125' }));

    set(page, 'PC-DATA-OUT', 1);

    assert.equal(stateOf(page, 'DATA-RB7'), '1 (deduced)');
  });

  it('should show no state when pic_programmer opens, then the states once "Simulate" is turned on · REQ-SIM-6amv', async () => {
    const page = await picProgrammer();
    detailsOf(page, 'PC-DATA-OUT');
    const atOpening = [railLabel(page, 'VCC'), statesShown(page)];

    turnSimulateOn(page);

    assert.deepEqual(atOpening, ['VCC · power', 0]);
    assert.deepEqual([railLabel(page, 'VCC'), stateOf(page, 'PC-DATA-OUT')], ['VCC · power · 1 (supply)', '0 (deduced)']);
  });

  it('should read 1 on PC-DATA-OUT when the engineer sets it to 1 in pic_programmer · REQ-SIM-cnpn', async () => {
    const page = await simulating(picProgrammer());

    set(page, 'PC-DATA-OUT', 1);

    assert.match(stateOf(page, 'PC-DATA-OUT'), /^1 /);
  });

  it('should say "set" on PC-DATA-OUT and "deduced" on DATA-RB7 when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-3ms0', async () => {
    const page = await simulating(picProgrammer());

    set(page, 'PC-DATA-OUT', 1);

    assert.deepEqual([stateOf(page, 'PC-DATA-OUT'), stateOf(page, 'DATA-RB7')], ['1 (set)', '1 (deduced)']);
  });

  it('should read 0 on DATA-RB7, through R3 and R12, when PC-DATA-OUT is set to 0 in pic_programmer · REQ-SIM-pq1x', async () => {
    const page = await simulating(picProgrammer());

    set(page, 'PC-DATA-OUT', 0);

    assert.equal(stateOf(page, 'DATA-RB7'), '0 (deduced)');
  });

  it('should bring DATA-RB7 to 0 with no other action when PC-DATA-OUT goes from 1 to 0 in pic_programmer · REQ-SIM-vrtb', async () => {
    const page = await simulating(picProgrammer());
    set(page, 'PC-DATA-OUT', 1);
    detailsOf(page, 'PC-DATA-OUT');

    set(page, 'PC-DATA-OUT', 0);

    assert.equal(stateOf(page, 'DATA-RB7'), '0 (deduced)');
  });

  it('should read "unknown", never 0, on R7.1 – U1.5 when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-5s26', async () => {
    const page = await sondeXilinx();

    turnSimulateOn(page);

    assert.equal(stateOf(page, { pins: 'R7.1, U1.5' }), 'unknown');
  });

  it('should read 1 on DATA-RB7 although D4 and D5 touch the path when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-96cb', async () => {
    const page = await simulating(picProgrammer());

    set(page, 'PC-DATA-OUT', 1);

    assert.equal(stateOf(page, 'DATA-RB7'), '1 (deduced)');
  });
});
