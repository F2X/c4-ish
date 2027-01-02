import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { picProgrammer, set, simulating, sondeXilinx, stateOf, turnSimulateOn } from '../support/simulated-page.ts';

const R6_WITH_U1_TEXT = `block "PC side"
  J1
block "Probe"
  U1 U2 R6 R2 R14 C3 R4
block "Target side"
  J2 P1
`;

describe('a simulation where a resistor pulls a signal', () => {
  it('should read 0 with the word "deduced" on DATA-RB7, through U2, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-kkkb', async () => {
    const page = await picProgrammer();

    turnSimulateOn(page);

    assert.equal(stateOf(page, 'DATA-RB7'), '0 (deduced)');
  });

  it('should read 0 with the word "deduced" on PC-DATA-OUT, pulled by R4, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-kkkb', async () => {
    const page = await picProgrammer();

    turnSimulateOn(page);

    assert.equal(stateOf(page, 'PC-DATA-OUT'), '0 (deduced)');
  });

  it('should read 1 with the word "deduced" on TD0-DONE, pulled by R2 through R14, when TD0-PROG-D4 is set to 1 in sonde xilinx · REQ-SIM-kkkb', async () => {
    const page = await simulating(sondeXilinx(R6_WITH_U1_TEXT));

    set(page, 'TD0-PROG-D4', 1);

    assert.equal(stateOf(page, 'TD0-DONE'), '1 (deduced)');
  });

  it('should read 0 with the word "deduced" on TD0-DONE, against R2, when TD0-PROG-D4 is set to 0 in sonde xilinx · REQ-SIM-hgwf', async () => {
    const page = await simulating(sondeXilinx(R6_WITH_U1_TEXT));

    set(page, 'TD0-PROG-D4', 0);

    assert.equal(stateOf(page, 'TD0-DONE'), '0 (deduced)');
  });
});
