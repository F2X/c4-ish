import { describe, it } from 'node:test';

describe('read what comes in, what the board makes, what goes out', () => {
  it.todo('should list in "What comes in" each connector written `in` or `both` with the name of its outside box, its signals and its reference, 12Vext (P102), HT (P101) and PIEZO_IN (P201, P301), when `outside P102 "Alimentation 12 V"` and `outside P101 "Source haute tension"` are written with the blocks text of the prototype in complex_hierarchy · REQ-VUE-8txh');
  it.todo('should say in each empty column which line to write, "What comes in" and "What goes out" naming `connector <reference> in`, `out` or `both`, and guess nothing, "What it makes" still listing VCC, when pic_programmer is opened with no blocks text · REQ-VUE-mcs4');
  it.todo('should list in "What it makes" VCC with `U101 · 78L05` and -VAA with `U102 · ICL7660` on complex_hierarchy and VCC with `U3 · 7805` on pic_programmer, no declared rail among them, when no blocks text is written · REQ-VUE-gndm');
  it.todo('should list nothing in "What it makes" when ecc83-pp is opened, whose only power output is a PWR_FLAG · REQ-VUE-gndm');
  it.todo('should list in "What goes out" PIEZO_OUT (P202, P302) when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-mcgv');
  it.todo('should list J1 · DB9-FEMAL in "What comes in" with PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT and +1, and no unnamed signal, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-8txh');
  it.todo('should list J1 · DB9-FEMAL in "What goes out" with PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT and +1, and no unnamed signal, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-mcgv');
});
