import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type ShownNode } from '../support/shown-page.ts';
import { classOf, picProgrammer, set, simulating, stateOf, turnSimulateOn } from '../support/simulated-page.ts';

const PROGRAMMING_VOLTAGE_TEXT = `block "Buffer"
  U2 R1 R2 R8
block "Programming voltage"
  Q1 Q2 R7 R9 R11 R17 R18
block "Light"
  D8
block "Converter"
  U4 R15 R16
block "Trimmer"
  RV1
`;

const VPP_MCLR = 'VPP-MCLR = VPP/MCLR';

const simulatedPicProgrammer = () => simulating(picProgrammer({ blocksText: PROGRAMMING_VOLTAGE_TEXT }));

function railLabel(page: ShownNode, net: string): string {
  const label = page.findAll((node) => classOf(node) === 'supply-label').find((candidate) => candidate.findAll((node) => classOf(node) === 'supply-name').some((name) => name.text === net));
  assert.ok(label, `no rail ${net} is drawn`);
  return label.text;
}

describe('a simulation that a part the tool does not simulate stops', () => {
  it('should read "unknown" on VPP/MCLR when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc', async () => {
    const page = await simulatedPicProgrammer();

    set(page, 'VPP_ON', 1);

    assert.equal(stateOf(page, VPP_MCLR), 'unknown');
  });

  it('should read "unknown" on the signal between R9 and D8, one resistor after Q2, when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc', async () => {
    const page = await simulatedPicProgrammer();

    set(page, 'VPP_ON', 1);

    assert.equal(stateOf(page, { pins: 'D8.2, R9.2' }), 'unknown');
  });

  it('should read "unknown" on the signal between R15 and the potentiometer RV1 when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-nwnc', async () => {
    const page = await simulatedPicProgrammer();

    const state = stateOf(page, { pins: 'R15.1, RV1.1' });

    assert.equal(state, 'unknown');
  });

  it('should read 1 with the word "deduced" on the signal between R8 and Q1 when VPP_ON is set to 1 in pic_programmer · REQ-SIM-nwnc', async () => {
    const page = await simulatedPicProgrammer();

    set(page, 'VPP_ON', 1);

    assert.equal(stateOf(page, { pins: 'Q1.2, R8.2' }), '1 (deduced)');
  });

  it('should read 1 with the word "set" on VPP/MCLR when it is set to 1 in pic_programmer · REQ-SIM-nwnc', async () => {
    const page = await simulatedPicProgrammer();

    set(page, VPP_MCLR, 1);

    assert.equal(stateOf(page, VPP_MCLR), '1 (set)');
  });

  it('should read 1 with the word "supply" on VCC, although it touches Q3, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-nwnc', async () => {
    const page = await picProgrammer();

    turnSimulateOn(page);

    assert.equal(railLabel(page, 'VCC'), 'VCC · power · 1 (supply)');
  });

  it('should read 1 with the word "deduced" on the signal between R9 and D8 when VPP/MCLR is set to 1 in pic_programmer · REQ-SIM-pq1x', async () => {
    const page = await simulatedPicProgrammer();

    set(page, VPP_MCLR, 1);

    assert.equal(stateOf(page, { pins: 'D8.2, R9.2' }), '1 (deduced)');
  });
});
