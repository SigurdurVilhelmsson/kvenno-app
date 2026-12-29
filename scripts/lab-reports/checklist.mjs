/**
 * The criteria of one lab as a checklist in Markdown: what a student can be handed with the
 * worksheet, and, with `teacher`, the same list with the teacher's reference and the marking
 * sheet's rows. It prints what the tool judges by, so the three read the same criteria.
 */

const box = (item) => (item.judgedBy === 'teacher' ? '- [ ] (kennari metur)' : '- [ ]');

function chapterLines(chapter) {
  const lines = [`## ${chapter.title}`, ''];
  let openRule = null;
  for (const item of chapter.items) {
    if (item.rule) {
      // A lab's entries stand under the rule of the standard that they fill.
      if (openRule !== item.rule.id) {
        lines.push(`- ${item.rule.text}`);
        if (item.rule.note) lines.push(`  ${item.rule.note}`);
        openRule = item.rule.id;
      }
      lines.push(`  ${box(item)} ${item.text}`);
      if (item.note) lines.push(`    ${item.note}`);
      continue;
    }
    openRule = null;
    lines.push(`${box(item)} ${item.text}`);
    if (item.note) lines.push(`  ${item.note}`);
    if (item.reference) lines.push(`  Á vinnuseðlinum: ${item.reference.join(', ')}.`);
  }
  lines.push('');
  return lines;
}

function rowLines(standard, lab, handIn) {
  const lines = ['## Fyrirgjöf', ''];
  const here = standard.rows.filter((row) => row.teacherOnly || row.handIn === handIn.id);
  for (const row of here) {
    const levels = row.levels.map((level) => `${level.title} ${level.points}`).join(', ');
    const count = lab.rows.find((x) => x.id === row.id).items.length;
    const basis = row.teacherOnly
      ? 'kennari setur'
      : `byggist á ${count} ${count === 1 ? 'atriði' : 'atriðum'}`;
    lines.push(`- ${row.title}: ${levels} (${basis})`);
  }
  lines.push('');
  return lines;
}

/**
 * @param {object} standard what `loadStandard` returns
 * @param {object} lab one of what `loadLabs` returns
 * @param {{ handIn?: string, teacher?: boolean }} [options] the hand-in to print (the last one,
 *   the whole report, when left out) and whether to add what only a teacher reads
 */
export function checklist(standard, lab, { handIn: handInId, teacher = false } = {}) {
  const handIn = handInId
    ? standard.handIns.find((x) => x.id === handInId)
    : standard.handIns.at(-1);
  if (!handIn) {
    const ids = standard.handIns.map((x) => x.id).join(', ');
    throw new Error(`no hand-in "${handInId}": the hand-ins are ${ids}`);
  }
  const lines = [
    `# ${lab.title}: gátlisti fyrir skýrslu`,
    '',
    `${lab.course}, tilraun ${lab.number}. Vinnuseðill: ${lab.worksheet}.`,
    `Skil: ${handIn.title}.`,
    '',
  ];
  for (const chapter of lab.chapters)
    if (handIn.chapters.includes(chapter.id)) lines.push(...chapterLines(chapter));
  if (teacher) {
    lines.push(...rowLines(standard, lab, handIn));
    if (lab.teacherReference.length > 0) {
      lines.push('## Viðmið kennara', '');
      for (const line of lab.teacherReference) lines.push(`- ${line}`);
      lines.push('');
    }
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
