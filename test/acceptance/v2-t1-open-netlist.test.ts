import { describe, it } from 'node:test';

describe('open a converted netlist alone and see its blocks', () => {
  it.todo('should place R9 in "To place" with no link reaching it when a copy of the converted ecc83-pp.net holds R9 on no net · REQ-VUE-yxxx');
  it.todo('should draft blocks from the connections when the converted ecc83-pp.net is opened alone with no blocks text · REQ-VUE-saz9');
  it.todo('should put each of the 15 components in exactly one block when the converted ecc83-pp.net is opened alone · REQ-VUE-me43');
  it.todo('should list the components of the block holding U1 when it is selected, their number in its details and not in its box, when the converted ecc83-pp.net is opened alone · REQ-VUE-rcm5');
  it.todo('should open the netlist and write ecc83-pp.html with its blocks when c4-ish ecc83-pp.net --static ecc83-pp.html runs in a folder with no project, no schematic and no KiCad · REQ-VUE-ec0v');
  it.todo('should read it as a single-sheet schematic, one level and no sheet block, when all 15 components of the converted ecc83-pp.net sit on the root sheet / · REQ-VUE-zqnc');
  it.todo('should draft ecc83-pp.blocks next to the netlist when the converted ecc83-pp.net is opened for the first time with no blocks text · REQ-VUE-eqgn');
  it.todo('should leave ecc83-pp.net byte for byte unchanged when it is opened · REQ-VUE-pv4z');
});
