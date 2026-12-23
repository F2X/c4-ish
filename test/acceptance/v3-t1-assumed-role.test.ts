import { describe, it } from 'node:test';

describe('a role line marked as an assumption', () => {
  it.todo('should show "? assumption" in a dashed frame after "-VAA is about -5 V" and nothing after the first sentence, with "Show origin" off, when the role of "Alimentation négative" holds the line ? role -VAA is about -5 V · REQ-VUE-0kwf');

  it.todo('should mark the role of "Alimentation négative" "To re-read" and still show "? assumption" after its second sentence when C105 went from 10uF to 22uF since the user last saved the text · REQ-VUE-478w');

  it.todo('should show the role "Makes -VAA from VCC with a charge pump -VAA is about -5 V" in the box of "Alimentation négative" when its second role line is ? role -VAA is about -5 V · REQ-VUE-3ajt');

  it.todo('should keep the sentence "-VAA is about -5 V" without "? assumption" when the user removes the ? from its line and reopens complex_hierarchy · REQ-VUE-478w');

  it.todo('should show no "? assumption" in the box of "Régulateur 5 V" when only "Alimentation négative" holds a marked line · REQ-VUE-0kwf');

  it.todo('should leave the line ? role -VAA is about -5 V as written in complex_hierarchy.blocks when the folder is opened twice with no change · REQ-VUE-478w');
});
