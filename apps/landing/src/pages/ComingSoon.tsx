import { Breadcrumbs } from '@kvenno/shared/components';
import type { BreadcrumbItem } from '@kvenno/shared/components';

type Track = 'val' | 'f-bekkir';

/**
 * The two parts of chemistry that have no games yet. Nothing on the site links here: the
 * chemistry page says in one line that the material is on its way. The addresses are old, so they
 * still answer.
 */
const PAGES: Record<Track, { breadcrumbLabel: string; title: string; text: string }> = {
  val: {
    breadcrumbLabel: 'Valgreinar',
    title: 'Valgreinar í efnafræði',
    text: 'Verkfæri fyrir valgreinar í efnafræði eru í undirbúningi. Hafðu samband við kennarann þinn ef þú hefur tillögur að verkfærum sem gætu hjálpað þér í námi.',
  },
  'f-bekkir': {
    breadcrumbLabel: 'F-bekkir',
    title: 'Efnafræði fyrir félags- og hugvísindabraut',
    text: 'Verkfæri fyrir efnafræði á félags- og hugvísindabraut eru í undirbúningi. Þar verður lögð áhersla á hagnýta efnafræði og tengsl hennar við daglegt líf og samfélag. Hafðu samband við kennara þinn ef þú hefur tillögur að verkfærum sem gætu hjálpað þér í námi.',
  },
};

export function ComingSoon({ track }: { track: Track }) {
  const { breadcrumbLabel, title, text } = PAGES[track];
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Heim', href: '/' },
    { label: 'Efnafræði', href: '/efnafraedi' },
    { label: breadcrumbLabel },
  ];

  return (
    <div className="pt-4 md:pt-5">
      <Breadcrumbs items={breadcrumbItems} />
      {/* wrap-break-word keeps "hugvísindabraut" inside a 320px screen. */}
      <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900 wrap-break-word md:wrap-normal">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-warm-600">{text}</p>
    </div>
  );
}
