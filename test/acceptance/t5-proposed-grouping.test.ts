import { describe, it } from 'node:test';

describe('receive a proposed grouping', () => {
  it.todo("should show blocks, one per function of the board when a single-sheet board of 300 components with no group is opened · REQ-VUE-dhm0");
  it.todo("should draft blocks from the connections, for the user to correct in the blocks text when a single-sheet board of 300 components with no group is opened · REQ-VUE-saz9");
  it.todo("should name each block after the reference and value of its component with the most pins when the tool proposes 4 blocks on a single-sheet board of 30 components with no group · REQ-VUE-x8qv");
  it.todo("should take neither power nets nor ground into account when the tool proposes a grouping on a sheet of 30 components that all touch ground and mostly 3.3 V · REQ-VUE-vzy6");
  it.todo("should place each component connected only to power nets or ground in \"Ungrouped\" when the tool proposes a grouping on a sheet of 30 components that all touch ground · REQ-VUE-296b");
  it.todo("should gather those components under \"Power only (n)\" in \"Ungrouped\" and let the user move them when the proposal of a sheet of 30 components that all touch ground is shown · REQ-VUE-ysd7");
  it.todo("should keep the three units of U1 in the same block when the tool proposes a grouping by connections for ecc83, whose U1 has three units on the single sheet · REQ-VUE-296e");
  it.todo("should make VCC and GND enter the block when a proposed block of pic_programmer holds D9 and R14, with pins on VCC and GND and the power symbols drawn elsewhere · REQ-VUE-wcq0");
  it.todo("should propose no grouping and show the component list when the user opens pic_sockets of pic_programmer, a sheet block with neither sub-sheet nor group · REQ-VUE-43pv");
  it.todo("should propose a grouping of its components marked \"Proposed\" when the user opens \"Outside sub-sheets\" of a root sheet with 3 sub-sheets and 40 components placed on it · REQ-VUE-ke63");
  it.todo("should show U1 · ECC83 marked \"Proposed\" and drop the mark once the user removes it from the text when ecc83-pp is opened for the first time · REQ-VUE-j9t0");
  it.todo("should invent no signal name when the tool proposes 4 blocks on a single-sheet board of 30 components with no group · REQ-VUE-180t");
});
