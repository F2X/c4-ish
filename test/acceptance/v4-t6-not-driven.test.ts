import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawnSignals, set, setIn, signalsOnLink, simulating, sondeXilinx, stateOf, touchingSharedLabels } from '../support/simulated-page.ts';

const J1 = 'J1 · DB25MALE';

const RESISTORS_APART_TEXT = `block "Probe"
  U1 U2 R2 R14 C2 C3 C4 C5
block "Output resistors"
  R11 R12 R13
block "Target"
  J2 P1 D2
`;

const simulatedSonde = () => simulating(sondeXilinx());

const drawnOf = (drawn: string[], names: string[]) => names.map((name) => [...new Set(drawn.filter((signal) => signal.startsWith(`${name} · `)))].join(' | '));

describe('a signal that nothing drives any more', () => {
  it('should read "not driven: U1.6 cut off by CTRL-D3" on TDI-DIN, and name U1.8 on TCK-CCLK and U1.11 on TMS-PROG, when CTRL-D3 is set to 1 in sonde xilinx · REQ-SIM-xbwb', async () => {
    const page = await simulatedSonde();

    setIn(page, J1, 'CTRL-D3', 1);

    const states = ['TDI-DIN', 'TCK-CCLK', 'TMS-PROG'].map((name) => stateOf(page, name));
    assert.deepEqual(states, ['not driven: U1.6 cut off by CTRL-D3', 'not driven: U1.8 cut off by CTRL-D3', 'not driven: U1.11 cut off by CTRL-D3']);
  });

  it('should read "not driven" on TDI-DIN, TCK-CCLK and TMS-PROG when TDI-DIN-D0 and CTRL-D3 are set to 1 in sonde xilinx · REQ-SIM-528f', async () => {
    const page = await simulatedSonde();
    setIn(page, J1, 'TDI-DIN-D0', 1);

    setIn(page, J1, 'CTRL-D3', 1);

    assert.deepEqual(drawnOf(drawnSignals(page), ['TDI-DIN', 'TCK-CCLK', 'TMS-PROG']), ['TDI-DIN · not driven', 'TCK-CCLK · not driven', 'TMS-PROG · not driven']);
  });

  it('should read "not driven" on the signal between U1.6 and R11.2 when CTRL-D3 is set to 1 in sonde xilinx, with R11, R12 and R13 in a block of their own · REQ-SIM-528f', async () => {
    const page = await simulating(sondeXilinx(RESISTORS_APART_TEXT));

    setIn(page, 'To place', 'CTRL-D3', 1);

    const carried = signalsOnLink(page, 'Probe', 'Output resistors');
    assert.ok(carried.includes('C2.1 – R11.2 – U1.6 · not driven'), carried.join(' | '));
  });

  it('should read 1 with the word "set" on TDI-DIN and "not driven" on TCK-CCLK when CTRL-D3 and TDI-DIN are set to 1 in sonde xilinx · REQ-SIM-528f', async () => {
    const page = await simulatedSonde();
    setIn(page, J1, 'CTRL-D3', 1);

    set(page, 'TDI-DIN', 1);

    assert.deepEqual(drawnOf(drawnSignals(page), ['TDI-DIN', 'TCK-CCLK']), ['TDI-DIN · 1 (set)', 'TCK-CCLK · not driven']);
  });

  it('should keep the labels of TCK-CCLK and TMS-PROG apart on the drawing when CTRL-D3 is set to 1 in sonde xilinx · REQ-SIM-ypq5', async () => {
    const page = await simulatedSonde();

    setIn(page, J1, 'CTRL-D3', 1);

    assert.deepEqual(touchingSharedLabels(page), []);
  });
});
