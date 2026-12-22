import { describe, it } from 'node:test';

describe('open a file that is not a netlist KiCad wrote', () => {
  it.todo('should say the file is not a KiCad netlist in the s-expression format, give the command kicad-cli sch export netlist --format kicadsexpr and show no block when the kicadxml export of ecc83-pp is opened · REQ-VUE-dzs8');
  it.todo('should say the netlist is cut off and show no block when a copy of ecc83-pp.net cut off halfway is opened · REQ-VUE-kw2t');
  it.todo('should say the netlist is empty and show no block when an empty .net file is opened · REQ-VUE-kw2t');
  it.todo('should leave U9 out of every block and warn Not in the netlist: U9 on "Push-pull stage" when U9 is added to "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-c7rh');
});
