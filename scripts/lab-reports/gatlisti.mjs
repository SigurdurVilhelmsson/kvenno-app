#!/usr/bin/env node
/**
 * Prints one lab's criteria as a checklist in Markdown.
 *
 *   pnpm lab-reports:gatlisti                      the labs and the hand-ins
 *   pnpm lab-reports:gatlisti orka                 the whole report, for a student
 *   pnpm lab-reports:gatlisti orka --skil drog-fraedikafla
 *   pnpm lab-reports:gatlisti orka --kennari       with the teacher's reference and the rows
 */
import { checklist } from './checklist.mjs';
import { loadAll } from './load.mjs';

const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};
const labId = args.find((arg, i) => !arg.startsWith('--') && args[i - 1] !== '--skil');

const { standard, labs } = loadAll();

if (!labId) {
  console.log('Tilraunir:');
  for (const lab of labs)
    console.log(`  ${lab.id}  (${lab.year}. ár, tilraun ${lab.number}: ${lab.title})`);
  console.log('Skil:');
  for (const handIn of standard.handIns) console.log(`  ${handIn.id}  (${handIn.title})`);
  process.exit(0);
}

const lab = labs.find((x) => x.id === labId);
if (!lab) {
  console.error(`No lab "${labId}". The labs are: ${labs.map((x) => x.id).join(', ')}`);
  process.exit(1);
}
try {
  process.stdout.write(
    checklist(standard, lab, { handIn: flag('--skil'), teacher: args.includes('--kennari') })
  );
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
