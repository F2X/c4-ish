import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { type ShownNode } from '../support/shown-page.ts';
import { blockPanel, buttonsIn, classOf, drawnSignals, exchangedBetween, goUp, hover, isTooltipOpen, leave, namesIn, openLevel, picProgrammer, set, setIn, signalsOnLink, simulating, sondeXilinx, stateIn, tooltipOf } from '../support/simulated-page.ts';

const J1 = 'J1 · DB25MALE';
const U1 = 'U1 · 74LS125';
const U2 = 'U2 · 74HC125';

const SPLIT_SOCKETS_TEXT = `block "Socket 18"
  U1
block "Others"
  U5 U6 P2 P3
block "PC port"
  J1 R2 R4 R6
block "Buffer"
  U2 R12 R13
`;

function railLabel(page: ShownNode, net: string): string {
  const label = page.findAll((node) => classOf(node) === 'supply-label').find((candidate) => candidate.findAll((node) => classOf(node) === 'supply-name').some((name) => name.text === net));
  assert.ok(label, `no rail ${net} is drawn`);
  return label.text;
}

const simulatedSonde = () => simulating(sondeXilinx());
const simulatedProgrammer = () => simulating(picProgrammer());
const simulatedSplitSockets = () => simulating(picProgrammer({ blocksText: SPLIT_SOCKETS_TEXT }));

describe('a simulation set and read everywhere in the view', () => {
  it('should read "R7.1 – U1.5 · 1 (deduced)" on the link between J1 and U1 when TDI-DIN-D0 is set to 1 in the details of the block J1 of sonde xilinx · REQ-SIM-ypq5', async () => {
    const page = await simulatedSonde();

    setIn(page, J1, 'TDI-DIN-D0', 1);

    assert.ok(signalsOnLink(page, J1, U1).includes('R7.1 – U1.5 · 1 (deduced)'), signalsOnLink(page, J1, U1).join(' | '));
  });

  it('should read VCC at 1 with the word "supply" and GND at 0 with the word "ground" in the details of the block U2, and "VCC_PIC · unknown" in the tooltip of pic_sockets, when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-ypq5', async () => {
    const page = await simulatedProgrammer();

    const states = [stateIn(page, U2, 'VCC'), stateIn(page, U2, 'GND')];
    const tooltip = tooltipOf(page, 'pic_sockets');

    assert.deepEqual(states, ['1 (supply)', '0 (ground)']);
    assert.ok(tooltip.includes('VCC_PIC · unknown'), tooltip);
  });

  it('should give no button to VCC and GND in the details of the block U2 when "Simulate" is on in pic_programmer · REQ-SIM-cnpn', async () => {
    const page = await simulatedProgrammer();

    const buttons = [buttonsIn(page, U2, 'VCC'), buttonsIn(page, U2, 'GND')];

    assert.deepEqual(buttons, [[], []]);
  });

  it('should read "VCC_PIC · power · 1 (set)" on the rail VCC_PIC when it is set to 1 in the details of a block of pic_programmer · REQ-SIM-xet7', async () => {
    const page = await simulating(picProgrammer({ blocksText: LIVING_DOC_PIC_PROGRAMMER_TEXT }));

    setIn(page, 'VCC_PIC switch', 'VCC_PIC', 1);

    assert.equal(railLabel(page, 'VCC_PIC'), 'VCC_PIC · power · 1 (set)');
  });

  it('should read 1 with the word "set" on TDI-DIN-D0 when its button 1 is pressed in the details of the block J1 of sonde xilinx · REQ-SIM-xet7', async () => {
    const page = await simulatedSonde();

    setIn(page, J1, 'TDI-DIN-D0', 1);

    assert.equal(stateIn(page, J1, 'TDI-DIN-D0'), '1 (set)');
  });

  it('should read "R7.1 – U1.5 · 1 (deduced)" in the row of J1 and U1 of the exchanges table when TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-ypq5', async () => {
    const page = await simulatedSonde();

    setIn(page, J1, 'TDI-DIN-D0', 1);

    const exchanged = exchangedBetween(page, `${J1} — ${U1}`);
    assert.ok(exchanged.includes('R7.1 – U1.5 · 1 (deduced)'), exchanged);
  });

  it('should read "unknown" on VCC_SENSE-ERROR* in the details of the block J1 when "Simulate" is on in sonde xilinx and nothing is set · REQ-SIM-ypq5', async () => {
    const page = await simulatedSonde();

    const state = stateIn(page, J1, 'VCC_SENSE-ERROR*');

    assert.equal(state, 'unknown');
  });

  it('should read 1 then 0 with the word "deduced" on TDI-DIN when CTRL-D3 is set to 0 and TDI-DIN-D0 to 1 then to 0 in sonde xilinx · REQ-SIM-pq1x', async () => {
    const page = await simulatedSonde();
    setIn(page, J1, 'CTRL-D3', 0);
    const read: string[] = [];

    for (const value of [1, 0] as const) {
      setIn(page, J1, 'TDI-DIN-D0', value);
      read.push(...new Set(drawnSignals(page).filter((signal) => signal.startsWith('TDI-DIN · '))));
    }

    assert.deepEqual(read, ['TDI-DIN · 1 (deduced)', 'TDI-DIN · 0 (deduced)']);
  });

  it('should read 1 with the word "deduced" on DATA-RB7 between the two blocks of pic_sockets when PC-DATA-OUT is set to 1 on the board of pic_programmer · REQ-SIM-z0gc', async () => {
    const page = await simulatedSplitSockets();
    set(page, 'PC-DATA-OUT', 1);

    openLevel(page, 'pic_sockets');

    const carried = signalsOnLink(page, 'Socket 18', 'Others');
    assert.ok(carried.includes('DATA-RB7 · 1 (deduced)'), carried.join(' | '));
  });

  it('should read 0 with the word "set" on DATA-RB7 and 0 with the word "deduced" on PC-DATA-IN when DATA-RB7 is set to 0 inside pic_sockets, with PC-DATA-OUT at 1 on the board of pic_programmer · REQ-SIM-z0gc', async () => {
    const page = await simulatedSplitSockets();
    set(page, 'PC-DATA-OUT', 1);
    openLevel(page, 'pic_sockets');
    set(page, 'DATA-RB7', 0);

    goUp(page);

    const drawn = drawnSignals(page);
    assert.ok(drawn.includes('DATA-RB7 · 0 (set)') && drawn.includes('PC-DATA-IN · 0 (deduced)'), drawn.join(' | '));
  });

  it('should list the 6 inner signals of the block J1 in the side panel when J1 is clicked, with "Simulate" on in sonde xilinx · REQ-SIM-y0wy', async () => {
    const page = await simulatedSonde();

    const panel = blockPanel(page, J1);

    const inner = namesIn(panel).filter((name) => !['GND', 'VCC_SENSE-ERROR*'].includes(name));
    assert.deepEqual(inner, ['CLK-D1', 'CTRL-D3', 'DONE-SELECT*', 'TD0-PROG-D4', 'TDI-DIN-D0', 'TMS-PROG-D2']);
  });

  it('should close the tooltip of the block J1 when J1 is clicked, and open it on the next hover, with "Simulate" on in sonde xilinx · REQ-SIM-y0wy', async () => {
    const page = await simulatedSonde();
    hover(page, J1);
    const seen = [isTooltipOpen(page)];

    blockPanel(page, J1);
    hover(page, J1);
    seen.push(isTooltipOpen(page));
    leave(page, J1);
    hover(page, J1);
    seen.push(isTooltipOpen(page));

    assert.deepEqual(seen, [true, false, true]);
  });
});
