# Board file

Intent: As someone who designs a board, I want its complete file, made from my KiCad project or my ForgED netlist and from the text I write next to it, so that others understand the board, review it and assemble it without opening the drawing tool.
Projection: adding the drawn schematic, then the board layout (PCB), then review comments and questions put to an AI.
MVP intent (V5): I open `pic_programmer`, or the 5 V supply exported from ForgED, and get a PDF: a cover, one page per level, the components by block, and the checks. The drawn schematic, the PCB, prices and stocks, comments, AI and Flux files are left out.

## Case: print the board level for a design review

An electronics engineer prepares the design review of `pic_programmer`. She opens its board level, 7
blocks and 4 boxes outside the board, saves it as a PDF, prints it and puts it on the table. Her
colleagues only have the sheet: they cannot click or zoom. On the drawing, the link between "Serial
port" and "Level buffers" reads `VPP_ON, PC-DATA-OUT, PC-CLOCK-OUT +1`; the list after it also gives
`PC-DATA-IN`. On A4 the smallest text of this level is 4.7 points high, on A3 it is 7.2 points: the
tool says so, and she may still keep A4. Her screen is in the dark theme, "Serial port" is selected
and `PC-DATA-OUT` is set to 1 in the simulation: none of it shows on the sheet.

| Rule | Priority |
|---|---|
| REQ-DOC-g7kg After the drawing of a level, the PDF lists each link of that level with all its signals, without "+N". | |
| REQ-DOC-1bt8 Before the PDF of a level is made, the tool gives the size of the smallest text on the chosen paper; under 6 points it says the text is small and gives the size on A3; the user can keep their choice. | |
| REQ-DOC-scnx The page of a level shows that level only: no button, no panel, no selection and no simulation state. | |
| REQ-DOC-ee89 The PDF is on a light background, whatever the theme of the screen. | |
| [REQ-VUE-q33v] | |
| [REQ-VUE-56e0] | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-f0mg] | |
