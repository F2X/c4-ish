# Plan: V2

Spec: specs/vue.md
Demo review: a slice ends when its demo can be played in the product itself, not only in tests. Stop there and show it to the PM; the next slice starts after their reply.
Tests: each test reads what the user gets (the screen, the file, the command's output), never a function that only tests call.

## T1 · Open a converted netlist and see its blocks

Demo: The engineer opens `ecc83-pp.net`, converted from a circuitikz drawing, on its own without KiCad, and sees its drafted blocks with their components; `ecc83-pp.blocks` is drafted next to it and the netlist is left unchanged.
Depends on: none
Delivers: [REQ-VUE-ec0v], [REQ-VUE-zqnc], [REQ-VUE-saz9], [REQ-VUE-me43], [REQ-VUE-rcm5], [REQ-VUE-pv4z], [REQ-VUE-eqgn], [REQ-VUE-yxxx]

## T2 · See the links of a netlist

Demo: The engineer sees the links between the blocks of the netlist; an unnamed signal shows by its pins, never as `Net-(…)`.
Depends on: T1
Delivers: [REQ-VUE-g46d], [REQ-VUE-dea6], [REQ-VUE-367c], [REQ-VUE-180t], [REQ-VUE-kpnk]

## T3 · Correct the blocks of a netlist, then reopen it

Demo: The engineer renames a block and moves `C2` into it in `ecc83-pp.blocks`, reopens the netlist and finds her corrections.
Depends on: T1
Delivers: [REQ-VUE-ymes], [REQ-VUE-j9t0], [REQ-VUE-841f]

## T4 · A netlist spread over sheets

Demo: The engineer opens the `pic_programmer` netlist on its own, sees the block `pic_sockets` next to the root blocks, opens it and goes back up.
Depends on: T1
Delivers: [REQ-VUE-ygzz], [REQ-VUE-d8dv], [REQ-VUE-vabx], [REQ-VUE-0dmc]

## T5 · A file refused, a reference unknown

Demo: A `kicadxml` file or a cut-off netlist shows a full-page message; a reference of the blocks text the netlist does not hold is pointed out as "Not in the netlist".
Depends on: T1
Delivers: [REQ-VUE-dzs8], [REQ-VUE-kw2t], [REQ-VUE-c7rh]

## T6 · The supplies of a netlist

Demo: In the `pic_programmer` netlist, `VCC` is drawn as a rail from the block of `U3`, `power VPP` makes `VPP` a power net, and the "No power" check and its summary line apply.
Depends on: T2
Delivers: [REQ-VUE-d667], [REQ-VUE-rrwq], [REQ-VUE-6kys], [REQ-VUE-9f2s], [REQ-VUE-ke4h], [REQ-VUE-jb6x], [REQ-VUE-kr0n], [REQ-VUE-q88z], [REQ-VUE-ttzp], [REQ-VUE-ygs9]

## T7 · Reopen a netlist after a change

Demo: After the netlist is exported again, `C10` is marked "New", `R21` renumbered to `R30` is pointed out, and in a converted netlist `R2` and `R3` swapped are marked "Changed in the netlist".
Depends on: T3
Delivers: [REQ-VUE-q24c], [REQ-VUE-sqkm], [REQ-VUE-a40w], [REQ-VUE-1vgf], [REQ-VUE-nf7g], [REQ-VUE-yqsr], [REQ-VUE-qenv], [REQ-VUE-9020]

## T8 · One folder, several files

Demo: A folder holding a KiCad project and its netlist opens the project; the netlist opened alone shares its blocks text; a deleted blocks text is pointed out.
Depends on: T3
Delivers: [REQ-VUE-4a47], [REQ-VUE-yc5g], [REQ-VUE-gxa0], [REQ-VUE-q4q3], [REQ-VUE-r3xq], [REQ-VUE-fvax], [REQ-VUE-ex5f]
