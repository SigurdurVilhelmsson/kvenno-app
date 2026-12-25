import type { ChecklistChapter, ChecklistItem, HandIn, Lab } from '../../data/labs';
import { byRule } from '../groups';
import { MARK_LABELS } from '../words';

/** The chapters of a lab that one hand-in holds, in the report's order. */
export function chaptersOf(lab: Lab, handIn: HandIn): ChecklistChapter[] {
  return lab.chapters.filter((chapter) => handIn.chapters.includes(chapter.id));
}

function Item({ item }: { item: ChecklistItem }) {
  return (
    <li className="text-warm-800">
      {item.text}
      {item.judgedBy === 'teacher' && (
        <span className="text-warm-600"> ({MARK_LABELS.teacher.toLowerCase()})</span>
      )}
      {item.note && <span className="block text-sm text-warm-600">{item.note}</span>}
      {item.reference && (
        <span className="block text-sm text-warm-600">
          Á vinnuseðlinum: {item.reference.join(', ')}.
        </span>
      )}
    </li>
  );
}

/**
 * What a hand-in is read against, as a list: the same criteria, in the same words, as the
 * checklist that is printed with the worksheet.
 */
export function Checklist({ lab, handIn }: { lab: Lab; handIn: HandIn }) {
  return (
    <div className="space-y-5">
      {chaptersOf(lab, handIn).map((chapter) => (
        <section key={chapter.id} aria-labelledby={`gatlisti-${chapter.id}`}>
          <h3 id={`gatlisti-${chapter.id}`} className="mb-2 font-heading font-bold text-warm-900">
            {chapter.title}
          </h3>
          <ul className="list-disc space-y-2 pl-5">
            {byRule(chapter.items).map((group) =>
              group.rule ? (
                <li key={group.rule.id} className="text-warm-800">
                  {group.rule.text}
                  {group.rule.note && (
                    <span className="block text-sm text-warm-600">{group.rule.note}</span>
                  )}
                  <ul className="mt-1 list-[circle] space-y-1 pl-5">
                    {group.items.map((item) => (
                      <Item key={item.id} item={item} />
                    ))}
                  </ul>
                </li>
              ) : (
                group.items.map((item) => <Item key={item.id} item={item} />)
              )
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}
