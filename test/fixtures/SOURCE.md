# Test fixtures

KiCad demos copied unchanged from the KiCad repository: the three of the V1 test set, and `sonde xilinx`, whose placed
symbols carry a `lib_name`.

| Item | Value |
|---|---|
| Repository | https://gitlab.com/kicad/code/kicad |
| Branch | `10.0` |
| Commit | `c6933ec7a11c63fbde24d7aaa3bf7f2a41179fd4` (2026-12-15) |
| Folders | `demos/complex_hierarchy`, `demos/ecc83`, `demos/pic_programmer`, `demos/sonde xilinx` (here `sonde_xilinx`, its `.kicad_sch` and `.kicad_pro` only) |
| Licence | CC BY-SA 4.0, "All the demo files provided in demos/*" (see `LICENSE.README`) |

Never edit these files: a test that needs another situation builds it in a temporary copy.

## Netlists

`netlists/ecc83-pp.net`: the push-pull amplifier `ecc83-pp` drawn in circuitikz and converted by ForgED
(`forged convert ecc83-pp.tex -o ecc83-pp.net`, ForgED commit `7097243`), the V2 test set. It is a KiCad netlist in the
`kicadsexpr` format, with no schematic and no project next to it. Never edit it either.

`netlists/kicad-cli/ecc83-pp.net`: the netlist `kicad-cli` 10.0.9 exports from the V1 demo `ecc83/ecc83-pp.kicad_sch`
(`kicad-cli sch export netlist --format kicadsexpr`, 2026-12-22). One change after the export: the `source` line holds
the file name, not the absolute path of the machine that ran it.

`netlists/kicad-cli/pic_programmer.net`: the netlist `kicad-cli` 10.0.9 exports from the V1 fixture
`pic_programmer/pic_programmer.kicad_sch` (same command, 2026-12-22): 56 components on `/`, 7 on `/pic_sockets/`.
Same one change after the export: the `source` line holds the file name.

`netlists/kicad-cli/complex_hierarchy.net`: the netlist `kicad-cli` 10.0.9 exports from the V1 fixture
`complex_hierarchy/complex_hierarchy.kicad_sch` (same command, 2027-01-02), whose sheet `ampli_ht` is used twice.
Same one change after the export: the `source` line holds the file name.

`netlists/kicad-cli/ecc83-pp-xml.net`: the netlist `kicad-cli` 10.0.9 exports from `ecc83/ecc83-pp.kicad_sch` in the XML
format (`--format kicadxml`, 2026-12-22), kept as a file that is not a netlist in the s-expression format. Same one
change after the export: the `source` element holds the file name.

## `netlists/forged/regulated-5v-supply.net`

The example "Regulated 5 V supply" of ForgED (`F2X/forged`), exported on 2027-01-01 by its own netlist export at
commit `bc6596f`. No component has a package, so the netlist holds no footprint.

`netlists/forged/full-adder.net` and `netlists/forged/4-bit-adder.net`: the examples "Full adder" and "4-bit adder",
exported the same way, at the same commit. Their inputs and outputs are components of value `Input` and `Output`.
