import { describe, it } from 'node:test';

describe('correct the blocks of a netlist, then reopen it', () => {
  it.todo('should name the block "Push-pull stage" with C2 in it when the block holding U1 is renamed "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-ymes');
  it.todo('should hold R1 alone in "Grid resistor" when R1 is moved into a new block "Grid resistor" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-ymes');
  it.todo('should show "Push-pull stage" no longer marked "Proposed" and "To place" still marked "Proposed" when proposed is removed from "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-j9t0');
  it.todo('should show no "To place" block when P5 to P8 are moved into "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-841f');
});
