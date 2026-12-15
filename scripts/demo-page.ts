import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openProject, startProject } from '../src/command/project-folder.ts';
import { draftBlocksText } from '../src/language/blocks-text.ts';
import { staticPage, viewOf } from '../src/command/static-page.ts';
import { addCopyOf, changeValue, copyFixture } from '../test/support/kicad-edit.ts';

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

async function picProgrammerWithSupplies(): Promise<string> {
  const draft = draftBlocksText(await openProject(fixture('pic_programmer')));
  return draft
    .replace('block "U4 · LT1373" proposed\n', '$&  supplies VPP\n')
    .replace('block "U2 · 74HC125" proposed\n', '$&  supplies VCC_PIC VCC\n')
    .replace('block "U3 · 7805" proposed\n', '$&  supplies VPP\n');
}

async function picProgrammerWithRoles(): Promise<string> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const file = join(folder, 'pic_programmer.blocks');
  const draft = await readFile(file, 'utf8');
  await writeFile(file, `${draft
    .replace('block "U4 · LT1373" proposed\n', '$&  role Makes the 13 V programming voltage\n')
    .replace('block "U3 · 7805" proposed\n', '$&  role Makes the 5 V supply\n')}block "pic_sockets"\n  role Holds the chip to program\n`);
  await startProject(folder);
  await changeValue(folder, 'pic_programmer.kicad_sch', 'R16', '68K');
  return folder;
}

const views = {
  pic_programmer: await viewOf(await openProject(fixture('pic_programmer'))),
  'pic_programmer · R22 added since the save': await viewOf(await startProject(await picProgrammerWithR22())),
  'pic_programmer · supplies declared': await viewOf(await openProject(fixture('pic_programmer'), undefined, await picProgrammerWithSupplies())),
  'pic_programmer · roles, R16 changed since the save': await viewOf(await startProject(await picProgrammerWithRoles())),
  complex_hierarchy: await viewOf(await openProject(fixture('complex_hierarchy'))),
  'ecc83-pp': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp')),
  'ecc83-pp_v2': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp_v2')),
};

await mkdir(join(REPOSITORY, 'build'), { recursive: true });
await writeFile(OUT, await staticPage(views));
console.log(`demo page written to ${OUT}`);
