import { describe, it } from 'node:test';

describe('see the links of a netlist', () => {
  it.todo('should draw one link between "Grid resistor" and "Amplifier" carrying 2 signals when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-g46d');
  it.todo('should show R1.1 – U1.1 – U1.7 on the link and never Net-(U1A-G) when the netlist kicad-cli exports from ecc83-pp is opened alone with R1 in "Grid resistor" and the other components in "Amplifier" · REQ-VUE-kpnk');
  it.todo('should show no Net-(…) name in the details of "U1 · ECC83" and no unconnected-(…) name in those of "To place" when the converted ecc83-pp.net is opened alone with no blocks text · REQ-VUE-kpnk');
  it.todo('should show C2.2 – R1.2 – U1.8 and R1.1 – U1.1 – U1.7 on the link when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-dea6');
  it.todo('should list both unnamed signals with the reference and pin number of each pin when the link between "Grid resistor" and "Amplifier" of the converted ecc83-pp.net is selected · REQ-VUE-367c');
  it.todo('should carry no signal name on the link when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-180t');
});
