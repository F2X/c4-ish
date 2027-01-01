import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blockPanel, detailsOf, picProgrammer, rowIn, set, simulating, sondeXilinx, stateAndReason } from '../support/simulated-page.ts';

const simulatedProgrammer = () => simulating(picProgrammer());

describe('V4 T7 why a signal is unknown', () => {
  it('should name Q1, Q2 and RV1 in the details of VPP, which reads "unknown", when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-z6qy', async () => {
    const page = await simulatedProgrammer();

    const row = rowIn(blockPanel(page, 'U4 · LT1373'), 'VPP');

    assert.deepEqual(stateAndReason(row), ['unknown', 'stopped by Q1, Q2, RV1']);
  });

  it('should name Q2, U5 and U6 in the details of VPP/MCLR, which reads "unknown", when VPP_ON is set to 1 in pic_programmer · REQ-SIM-z6qy', async () => {
    const page = await simulatedProgrammer();
    set(page, 'VPP_ON', 1);

    const row = detailsOf(page, 'VPP-MCLR = VPP/MCLR');

    assert.deepEqual(stateAndReason(row), ['unknown', 'stopped by Q2, U5, U6']);
  });

  it('should name JP1, Q3, U1, U5 and U6 in the details of VCC_PIC, which reads "unknown", when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-z6qy', async () => {
    const page = await simulatedProgrammer();

    const row = rowIn(blockPanel(page, 'pic_sockets'), 'VCC_PIC');

    assert.deepEqual(stateAndReason(row), ['unknown', 'stopped by JP1, Q3, U1, U5, U6']);
  });

  it('should name no part in the details of TD0-DONE, which reads "unknown", when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-z6qy', async () => {
    const page = await simulating(sondeXilinx());

    const row = detailsOf(page, 'TD0-DONE');

    assert.deepEqual(stateAndReason(row), ['unknown', '']);
  });
});
