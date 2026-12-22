import { describe, it } from 'node:test';

describe('reopen a netlist exported again after a change', () => {
  it.todo('should keep R30 in D12 · YELLOW-LED without the mark New when R21 is renumbered to R30 in the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-q24c');
  it.todo('should mark R2 Changed in the netlist: 1.5K → 100K and R3 Changed in the netlist: 100K → 1.5K when R2 and R3 are swapped in ecc83-pp.net converted again after the user saved the blocks text · REQ-VUE-qenv');
  it.todo('should warn Renumbered in the netlist: R21 is now R30, on "D12 · YELLOW-LED" when R21 is renumbered to R30 in the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-sqkm');
  it.todo('should show Changed in the netlist and not Changed in the schematic on the card of U3 · 7805 when C10, copied from C2, is added to the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-sqkm');
  it.todo('should mark C10 New and only U3 · 7805 changed when C10, copied from C2, is added to the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-a40w');
  it.todo('should keep the warning Renumbered in the netlist at the next opening and drop it once the text names R30 when R21 is renumbered to R30 in the pic_programmer netlist · REQ-VUE-nf7g');
  it.todo('should mark U1 · ECC83 changed and R5 New when R2 becomes R5 in ecc83-pp.net converted again after the user saved the blocks text · REQ-VUE-1vgf');
  it.todo('should mark nothing New nor changed when C10 is added to the pic_programmer netlist before the user ever saved the blocks text · REQ-VUE-yqsr');
});
