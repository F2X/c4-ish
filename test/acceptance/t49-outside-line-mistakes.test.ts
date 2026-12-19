import { describe, it } from 'node:test';

describe('be told about wrong outside and connector lines', () => {
  it.todo('should read "12 V" on the box of P102, ignore the second `outside` line and warn with its line number when `connector P102 in`, `outside P102 "12 V"` and later `outside P102 "Alim"` are written in complex_hierarchy · REQ-VUE-n18s');
  it.todo('should draw no box for P101, show "HT" nowhere and warn "Outside name ignored" naming P101, the line number and the `connector P101 in`, `out` or `both` line to add, when `outside P101 "HT"` is written with no `connector` line in complex_hierarchy · REQ-VUE-r0at');
  it.todo('should ignore the line, draw no box for P102 and warn with the line number and the allowed words in, out and both when `connector P102 inward` is written in complex_hierarchy · REQ-VUE-1mt4');
  it.todo('should read "P102 · CONN_2" on the box and warn with the line number of the `outside` line when `connector P102 in` and `outside P102 ""` are written in complex_hierarchy · REQ-VUE-h6wn');
  it.todo('should ignore the line, draw no box and warn "Not a component" naming P5 and "U1 · ECC83", while P99 still gives "Not in the schematic", when `connector P5 in`, a mounting hole, is written in ecc83-pp · REQ-VUE-1wa6');
});
