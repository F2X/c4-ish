import { describe, it } from 'node:test';

describe("T7 · see what the schematic changed", () => {
  it.todo("should mark R22 \"New\" and the blocks it connects to \"Changed in the schematic\" when the author added R22 to pic_programmer since the user last saved the text and the project is reopened · REQ-VUE-a40w");
  it.todo("should keep the marks at each opening until the user next saves the text when R22 was added on Tuesday and the project is opened again on Wednesday without saving the text · REQ-VUE-a40w");
  it.todo("should mark the block that named R14 \"Changed in the schematic\" when the author deleted R14 from pic_programmer while the text still names it and the project is reopened · REQ-VUE-1vgf");
});
