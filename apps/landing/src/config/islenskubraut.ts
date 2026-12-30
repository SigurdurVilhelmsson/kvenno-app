/**
 * The cards of Íslenskubraut as the front page shows them, in the taught order. Íslenskubraut is
 * an app of its own, so what the front page needs of it is written here, and
 * `front-page-cards.test.ts` holds it to that app's data: every card on its own front page, the
 * same name, the same colour, and a picture that a person has approved.
 */
export interface IslenskubrautCard {
  id: string;
  name: string;
  /** The file of the ARASAAC pictogram, from `apps/islenskubraut/public/myndir/`. */
  picture: string;
  /** The card's own colour, made light. */
  ground: string;
}

export const ISLENSKUBRAUT_CARDS: IslenskubrautCard[] = [
  { id: 'dyr', name: 'Dýr', picture: '25654', ground: '#e2eae6' },
  { id: 'matur', name: 'Matur og drykkur', picture: '28339', ground: '#f6e4df' },
  { id: 'farartaeki', name: 'Farartæki', picture: '6935', ground: '#e1e5e7' },
  {
    id: 'manneskja',
    name: 'Manneskja',
    picture: '2456-skin-mulatto-hair-darkBrown',
    ground: '#ede1f6',
  },
  { id: 'stadir', name: 'Staðir og byggingar', picture: '6964', ground: '#f6dee0' },
  { id: 'klaednadur', name: 'Föt og klæðnaður', picture: '39395', ground: '#f3e7dd' },
  { id: 'skolinn', name: 'Skólinn', picture: '25191', ground: '#dfe6fa' },
];

/** ARASAAC's licence asks for this on every page that shows a pictogram. */
export const ARASAAC_CREDIT =
  'Myndtáknin eru eign héraðsstjórnar Aragóníu. Sergio Palao gerði þau fyrir ARASAAC (https://arasaac.org), sem dreifir þeim með Creative Commons-leyfinu BY-NC-SA.';
