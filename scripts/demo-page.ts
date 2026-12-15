import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openProject, startProject } from '../src/command/project-folder.ts';
import { staticPage, viewOf } from '../src/command/static-page.ts';
import { addCopyOf, copyFixture } from '../test/support/kicad-edit.ts';

const REPOSITORY = join(import.meta.dirname, '..');
const OUT = join(REPOSITORY, 'build', 'demos.html');
const fixture = (name: string) => join(REPOSITORY, 'test', 'fixtures', name);

async function picProgrammerWithR22(): Promise<string> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const file = join(folder, 'pic_programmer.blocks');
  await writeFile(file, `${await readFile(file, 'utf8')}# checked\n`);
  await startProject(folder);
  await addCopyOf(folder, 'pic_programmer.kicad_sch', 'R14', 'R22');
  return folder;
}

const views = {
  pic_programmer: await viewOf(await openProject(fixture('pic_programmer'))),
  'pic_programmer · R22 added since the save': await viewOf(await startProject(await picProgrammerWithR22())),
  complex_hierarchy: await viewOf(await openProject(fixture('complex_hierarchy'))),
  'ecc83-pp': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp')),
  'ecc83-pp_v2': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp_v2')),
};

await mkdir(join(REPOSITORY, 'build'), { recursive: true });
await writeFile(OUT, await staticPage(views));
console.log(`demo page written to ${OUT}`);
