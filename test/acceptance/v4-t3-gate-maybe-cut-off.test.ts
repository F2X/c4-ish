import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { set, simulating, sondeXilinx, stateOf } from '../support/simulated-page.ts';

describe('a simulation where a gate may be cut off', () => {
  it('should read "unknown" on TD0-DONE, although R2 pulls it, when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-pket', async () => {
    const page = await simulating(sondeXilinx());

    const state = stateOf(page, 'TD0-DONE');

    assert.equal(state, 'unknown');
  });

  it('should read 0 with the word "set" on TD0-DONE when it is set to 0 in sonde xilinx and TD0-PROG-D4 is not set · REQ-SIM-pket', async () => {
    const page = await simulating(sondeXilinx());

    set(page, 'TD0-DONE', 0);

    assert.equal(stateOf(page, 'TD0-DONE'), '0 (set)');
  });
});
