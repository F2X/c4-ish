import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../../test/support/living-doc-text.ts';
import { PROTOTYPE_TEXT } from '../../test/support/prototype-text.ts';

const REPOSITORY = join(import.meta.dirname, '..', '..');
const OUT = join(REPOSITORY, 'site', 'public', 'demos');

interface Demo {
  readonly page: string;
  readonly fixture: string;
  readonly project: string;
  readonly text?: string;
}

const DEMOS: readonly Demo[] = [
  { page: 'pic_programmer.html', fixture: 'pic_programmer', project: 'pic_programmer', text: LIVING_DOC_PIC_PROGRAMMER_TEXT },
  { page: 'pic_programmer-draft.html', fixture: 'pic_programmer', project: 'pic_programmer' },
  { page: 'complex_hierarchy.html', fixture: 'complex_hierarchy', project: 'complex_hierarchy', text: PROTOTYPE_TEXT },
  { page: 'ecc83-pp.html', fixture: 'ecc83', project: 'ecc83-pp' },
];

await mkdir(OUT, { recursive: true });
for (const demo of DEMOS) {
  const folder = await mkdtemp(join(tmpdir(), `c4-ish-docs-${demo.project}-`));
  await cp(join(REPOSITORY, 'test', 'fixtures', demo.fixture), folder, { recursive: true, filter: (source) => !/(\.blocks|\.c4-ish)$/.test(source) });
  if (demo.text !== undefined) await writeFile(join(folder, `${demo.project}.blocks`), demo.text);
  execFileSync(process.execPath, [join(REPOSITORY, 'src', 'command', 'cli.ts'), folder, demo.project, '--static', join(OUT, demo.page)], { stdio: 'inherit' });
}
