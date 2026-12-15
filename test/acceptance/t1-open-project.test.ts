import { describe, it } from 'node:test';

describe('T1 · open a project and see its sheet blocks', () => {
  it.todo("REQ-VUE-0jvk should show the blocks of each project of the fixed test set when it is opened on a machine without KiCad");
  it.todo("REQ-VUE-0cx8 should read the schematic when it was saved by KiCad 10 (complex_hierarchy, format 20260306)");
  it.todo("REQ-VUE-anfm should read the schematic like a KiCad 10 one, with no mark, when it was saved by KiCad 9 (ecc83, format 20250114)");
  it.todo("REQ-VUE-anfm should read the schematic and mark it \"Development version\" when it was saved by a development build that KiCad 10 opens (pic_programmer, format 20260101)");
  it.todo("REQ-VUE-41ey should name the top level ecc83-pp then ecc83-pp_v2 when the two projects of ecc83, both titled \"ECC Push-Pull\", are opened one after the other");
  it.todo("REQ-VUE-d8dv should show a block named pic_sockets when pic_programmer, whose root sheet has the sub-sheet pic_sockets, is opened");
  it.todo("REQ-VUE-vabx should show R14 in the block \"Outside sub-sheets\" when pic_programmer, where R14 sits on the root sheet, is opened");
  it.todo("REQ-VUE-0dmc should show the path pic_programmer › pic_sockets then return to the top level when the block pic_sockets is opened and the user goes back up one level");
  it.todo("REQ-VUE-rcm5 should display 5 and list its 5 components when the block pic_sockets of pic_programmer is selected");
  it.todo("REQ-VUE-me43 should show each component of the schematic in exactly one block when pic_programmer is opened");
  it.todo("REQ-VUE-w5w7 should neither count nor list the PWR_FLAG symbols when pic_programmer, which has PWR_FLAG on GND and on VPP, is opened");
  it.todo("REQ-VUE-ex5f should leave the KiCad files byte-identical and create only the blocks text and its state folder when ecc83-pp is opened for the first time");
});
