const SITE = 'Námsvefur Kvennó';

/** The same words as the front page's own `index.html`. */
export const FRONT_TITLE = `${SITE} - Efnafræði og íslenska`;

const NAMES: Record<string, string> = {
  '/efnafraedi': 'Efnafræði',
  '/efnafraedi/1-ar': 'Efnafræði, 1. ár',
  '/efnafraedi/2-ar': 'Efnafræði, 2. ár',
  '/efnafraedi/3-ar': 'Efnafræði, 3. ár',
  '/efnafraedi/nidurstodur': 'Mínar niðurstöður',
  '/efnafraedi/val': 'Valgreinar í efnafræði',
  '/efnafraedi/f-bekkir': 'Efnafræði fyrir félags- og hugvísindabraut',
};

/** What a browser tab and a bookmark call a page, so that two open years can be told apart. */
export function pageTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, '').replace(/-ar\/games$/, '-ar');
  if (path === '') return FRONT_TITLE;
  return `${NAMES[path] ?? 'Síðan fannst ekki'} - ${SITE}`;
}
