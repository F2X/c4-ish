import { describe, it } from 'node:test';

describe('open alone the netlist of a board spread over sheets', () => {
  it.todo('should show a block pic_sockets holding C6 C7 P2 P3 U1 U5 U6 when the pic_programmer netlist, with 7 components on /pic_sockets/, is opened alone · REQ-VUE-ygzz');
  it.todo('should name the sheet block exactly pic_sockets, as the author named the sheet, when the pic_programmer netlist is opened alone · REQ-VUE-d8dv');
  it.todo('should place the 56 root-sheet components in proposed blocks of the root level next to pic_sockets, with no block "Outside sub-sheets", when the pic_programmer netlist is opened alone · REQ-VUE-vabx');
  it.todo('should end the path with pic_sockets and lead back up to pic_programmer when the block pic_sockets of the pic_programmer netlist is opened · REQ-VUE-0dmc');
});
