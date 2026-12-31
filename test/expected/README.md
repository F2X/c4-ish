# Expected nets

The nets KiCad itself computes for each demo of `test/fixtures`, used as the oracle of the net reader.

| Item | Value |
|---|---|
| Tool | `kicad-cli sch export netlist --format kicadsexpr`, KiCad 10.0.8 |
| Run on | 2026-12-15, on copies of the fixtures (commit `c6933ec7` of the KiCad `10.0` branch) |
| `sonde xilinx` | Same command, KiCad 10.0.9, run on 2026-12-31 on a copy of the fixture (same commit) |
| Shape | One entry per net: KiCad's net name and its pins as `<reference>.<pin number>`, sorted |

Regenerate only when the fixtures change; never edit by hand.
