import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Position = readonly [number, number];

export interface SheetDraft {
  readonly title?: string;
  readonly revision?: string;
  readonly date?: string;
  readonly notes?: readonly { readonly text: string; readonly at: Position }[];
  readonly components?: readonly { readonly reference: string; readonly at: Position; readonly symbol?: 'R' | 'IC' | 'Q' | 'POWERED' | 'GROUNDED' | 'BUFFERS'; readonly value?: string; readonly unit?: number }[];
  readonly powers?: readonly { readonly name: string; readonly at: Position }[];
  readonly noConnects?: readonly Position[];
  readonly wires?: readonly (readonly [number, number, number, number])[];
  readonly junctions?: readonly Position[];
  readonly labels?: readonly { readonly name: string; readonly at: Position; readonly kind?: 'label' | 'global_label' | 'hierarchical_label' }[];
  readonly sheets?: readonly SubSheetDraft[];
}

export interface SubSheetDraft {
  readonly name: string;
  readonly pins?: readonly { readonly name: string; readonly at: Position }[];
  readonly content: SheetDraft;
}

const LIBRARY = `(symbol "test:R"
      (symbol "R_1_1"
        (pin passive line (at 0 3.81 270) (length 1.27) (name "~") (number "1"))
        (pin passive line (at 0 -3.81 90) (length 1.27) (name "~") (number "2"))))
    (symbol "test:IC"
      (symbol "IC_1_1"
        (pin passive line (at 0 3.81 270) (length 1.27) (name "IN") (number "1"))
        (pin no_connect line (at 5.08 2.54 180) (length 1.27) (name "NC") (number "2"))
        (pin no_connect line (at 5.08 0 180) (length 1.27) (name "NC") (number "3"))
        (pin no_connect line (at 5.08 -2.54 180) (length 1.27) (name "NC") (number "4"))))
    (symbol "test:Q"
      (symbol "Q_1_1"
        (pin passive line (at 0 3.81 270) (length 1.27) (name "~") (number "1"))
        (pin passive line (at 0 -3.81 90) (length 1.27) (name "~") (number "2"))
        (pin passive line (at 5.08 0 180) (length 1.27) (name "~") (number "3"))))
    (symbol "test:POWERED"
      (symbol "POWERED_1_1"
        (pin power_in line (at 0 3.81 270) (length 1.27) (name "VDD") (number "1"))
        (pin power_in line (at 0 -3.81 90) (length 1.27) (name "VSS") (number "2"))))
    (symbol "test:GROUNDED"
      (symbol "GROUNDED_1_1"
        (pin passive line (at 0 3.81 270) (length 1.27) (name "OUT") (number "1"))
        (pin power_in line (at 0 -3.81 90) (length 1.27) (name "VSS") (number "2"))))
    (symbol "test:BUFFERS"
      (symbol "BUFFERS_1_1"
        (pin passive line (at 0 -2.54 0) (length 1.27) (name "1OE") (number "1"))
        (pin passive line (at 0 -5.08 0) (length 1.27) (name "1A") (number "2"))
        (pin passive line (at 0 -7.62 0) (length 1.27) (name "1Y") (number "3"))
        (pin passive line (at 0 -10.16 0) (length 1.27) (name "2OE") (number "4"))
        (pin passive line (at 0 -12.7 0) (length 1.27) (name "2A") (number "5"))
        (pin passive line (at 0 -15.24 0) (length 1.27) (name "2Y") (number "6"))))
    (symbol "test:PWR" (power)
      (symbol "PWR_0_1"
        (pin power_in line (at 0 0 90) (length 0) (hide yes) (name "~") (number "1"))))`;

let uuidCounter = 0;
const nextUuid = () => `00000000-0000-4000-8000-${String((uuidCounter += 1)).padStart(12, '0')}`;

function sheetSource(draft: SheetDraft, uuid: string, instancePath: string, project: string, files: Map<string, string>): string {
  const lines: string[] = [`(kicad_sch (version 20260306) (generator "test") (uuid "${uuid}")`, `  (lib_symbols ${LIBRARY})`];
  const titleBlock = Object.entries({ title: draft.title, date: draft.date, rev: draft.revision }).flatMap(([field, value]) => (value === undefined ? [] : [`(${field} "${value}")`]));
  if (titleBlock.length > 0) lines.push(`  (title_block ${titleBlock.join(' ')})`);
  for (const note of draft.notes ?? []) lines.push(`  (text "${note.text}" (at ${note.at[0]} ${note.at[1]} 0) (uuid "${nextUuid()}"))`);
  for (const component of draft.components ?? []) {
    lines.push(`  (symbol (lib_id "test:${component.symbol ?? 'R'}") (at ${component.at[0]} ${component.at[1]} 0) (unit ${component.unit ?? 1}) (uuid "${nextUuid()}")
    (property "Reference" "${component.reference}") (property "Value" "${component.value ?? 'R'}")
    (instances (project "${project}" (path "${instancePath}" (reference "${component.reference}") (unit ${component.unit ?? 1})))))`);
  }
  (draft.powers ?? []).forEach((power, index) => {
    const reference = `#PWR${String(index + 1).padStart(2, '0')}`;
    lines.push(`  (symbol (lib_id "test:PWR") (at ${power.at[0]} ${power.at[1]} 0) (unit 1) (uuid "${nextUuid()}")
    (property "Reference" "${reference}") (property "Value" "${power.name}")
    (instances (project "${project}" (path "${instancePath}" (reference "${reference}") (unit 1)))))`);
  });
  for (const [x, y] of draft.noConnects ?? []) lines.push(`  (no_connect (at ${x} ${y}) (uuid "${nextUuid()}"))`);
  for (const [x1, y1, x2, y2] of draft.wires ?? []) lines.push(`  (wire (pts (xy ${x1} ${y1}) (xy ${x2} ${y2})) (uuid "${nextUuid()}"))`);
  for (const [x, y] of draft.junctions ?? []) lines.push(`  (junction (at ${x} ${y}) (uuid "${nextUuid()}"))`);
  for (const label of draft.labels ?? []) lines.push(`  (${label.kind ?? 'label'} "${label.name}" (at ${label.at[0]} ${label.at[1]} 0) (uuid "${nextUuid()}"))`);
  for (const sheet of draft.sheets ?? []) {
    const sheetUuid = nextUuid();
    const fileName = `${sheet.name}.kicad_sch`;
    const pins = (sheet.pins ?? []).map((pin) => `(pin "${pin.name}" input (at ${pin.at[0]} ${pin.at[1]} 0) (uuid "${nextUuid()}"))`).join(' ');
    lines.push(`  (sheet (at 0 0) (size 10 10) (uuid "${sheetUuid}")
    (property "Sheetname" "${sheet.name}") (property "Sheetfile" "${fileName}") ${pins})`);
    files.set(fileName, sheetSource(sheet.content, nextUuid(), `${instancePath}/${sheetUuid}`, project, files));
  }
  lines.push(')');
  return lines.join('\n');
}

export async function writeProject(project: string, root: SheetDraft): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-'));
  const files = new Map<string, string>();
  const rootUuid = nextUuid();
  files.set(`${project}.kicad_sch`, sheetSource(root, rootUuid, `/${rootUuid}`, project, files));
  files.set(`${project}.kicad_pro`, '{}');
  await Promise.all([...files].map(([file, source]) => writeFile(join(folder, file), source)));
  return folder;
}
