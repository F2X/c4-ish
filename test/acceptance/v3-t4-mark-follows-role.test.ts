import { describe, it } from 'node:test';

describe('the assumption mark on a role, wherever the role is shown', () => {
  it.todo('should show "? assumption" twice in the details of "Alimentation négative", once after each assumed sentence, when its role in complex_hierarchy has three lines, the first and the third marked as assumptions · REQ-VUE-bd72');

  it.todo('should still show "? assumption" after the "…" in the box of "Alimentation négative" when its role in complex_hierarchy is longer than 80 characters and its last line is marked as an assumption · REQ-VUE-3x8d');

  it.todo('should show the role whole in the details of "Alimentation négative", with "? assumption" after the assumed sentence, when its role in complex_hierarchy is longer than 80 characters and its last line is marked as an assumption · REQ-VUE-bd72');

  it.todo('should read "Name: ▲ written · Role: ▲ written · ? assumption · Category: ■ read · Components: ■ read · Supply: ■ read" on the last line of the box of "Alimentation négative" when "Show origin" is on and the line role -VAA is about -5 V is marked as an assumption · REQ-VUE-0x36');

  it.todo('should show "? assumption" nowhere in the box of "Régulateur 5 V", which has no marked line, when "Show origin" is on and a role line of "Alimentation négative" is marked as an assumption · REQ-VUE-0x36');

  it.todo('should still show "? assumption" after the "…" in the box of "Alimentation négative" when its role in complex_hierarchy is longer than 80 characters, its first line is marked as an assumption and the cut falls in the part that is not · REQ-VUE-3x8d');
});
