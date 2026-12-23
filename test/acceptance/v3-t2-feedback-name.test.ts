import { describe, it } from 'node:test';

describe('a signal declared as a feedback', () => {
  it.todo('should read "S_OUT+ ↩ feedback" among the inner signals of ampli_ht_vertical, and no other inner signal with that word, when the blocks text of complex_hierarchy holds feedback S_OUT+ · REQ-VUE-cte4');

  it.todo('should read "12Vext ↩ feedback · power · in" on the link that P102 brings from outside when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-cte4');

  it.todo('should read "S_OUT+ ↩ feedback" among the inner signals of ampli_ht_horizontal too when the blocks text of complex_hierarchy holds the single line feedback S_OUT+ · REQ-VUE-kg1c');

  it.todo('should read "VPP-MCLR ↩ feedback" on the link of pic_sockets when the blocks text of pic_programmer holds feedback VPP/MCLR, the name on the root sheet · REQ-VUE-qtn4');

  it.todo('should follow no name with "↩ feedback" when the blocks text of pic_programmer holds feedback S_OUT+ · REQ-VUE-kg1c');

  it.todo('should follow no name with "↩ feedback" when the blocks text of ecc83-pp holds feedback S_OUT+ · REQ-VUE-kg1c');

  it.todo('should read "VPP-MCLR ↩ feedback" in the selected link when the blocks text of pic_programmer holds feedback VPP/MCLR and its link is selected · REQ-VUE-cte4');

  it.todo('should read "12Vext ↩ feedback" in the row of 12Vext of the exchanges table when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-cte4');
});
