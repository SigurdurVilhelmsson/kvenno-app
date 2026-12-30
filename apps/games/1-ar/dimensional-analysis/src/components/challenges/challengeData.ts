import type { TieredHints } from '@shared/types';

export interface Challenge {
  id: string;
  type: 'equivalence' | 'factor_building' | 'cancellation' | 'orientation';
  title: string;
  instruction: string;
  hints: TieredHints;
  /** "Af hverju?" explanation shown after solving */
  whyExplanation: string;
}

export const challenges: Challenge[] = [
  {
    id: 'C1',
    type: 'equivalence',
    title: 'Jafngildi eininga',
    instruction: 'Hve margir lítrar eru sama rúmmál og 1000 mL? Bættu vatni í hægra glasið.',
    hints: {
      topic: 'Sama rúmmál má skrifa með mismunandi einingum.',
      strategy: 'Vogin er í jafnvægi þegar jafn mikið vatn er í báðum glösum.',
      method: 'Mundu: 1 L = 1000 mL.',
      solution: '1000 mL = 1 L. Stilltu á 1 lítra.',
    },
    whyExplanation:
      'Umreikningsstuðull jafngildir 1 vegna þess að teljari og nefnari tákna sama magn',
  },
  {
    id: 'C2',
    type: 'factor_building',
    title: 'Byggja umreikningsstuðul',
    instruction: 'Veldu tvö rúmmál í brotið, svo það verði jafnt og 1.',
    hints: {
      topic: 'Umreikningsstuðull er brot sem er jafnt og 1.',
      strategy: 'Stuðull jafngildir 1 þegar teljari og nefnari tákna sama magn.',
      method: 'Veldu tvö rúmmál sem eru jafn stór en hvort í sinni einingu.',
      solution: '1000 mL / 1 L = 1 eða 1 L / 1000 mL = 1',
    },
    whyExplanation:
      'Þegar brot jafngildir 1 getum við margfaldað með því án þess að breyta magninu',
  },
  {
    id: 'C3',
    type: 'cancellation',
    title: 'Einingar styttast út',
    instruction:
      'Veldu réttan stuðul til að breyta mL í L. Horfðu á hvernig einingarnar styttast út!',
    hints: {
      topic: 'Þetta snýst um hvernig einingar styttast út í einingagreiningu.',
      strategy: 'Einingin sem þú vilt losna við þarf að vera í nefnara stuðulsins.',
      method: 'mL í byrjunargildi þarf að para við mL í nefnara stuðulsins.',
      solution: 'Veldu (1 L / 1000 mL) þar sem mL er í nefnara og styttist út.',
    },
    whyExplanation: 'Einingin styttist út vegna þess að sama einingin er bæði í teljara og nefnara',
  },
  {
    id: 'C4',
    type: 'orientation',
    title: 'Snúningur stuðuls',
    instruction: 'Prófaðu báða stuðlana. Hvor þeirra breytir km í m?',
    hints: {
      topic: 'Þetta snýst um stefnu umreikningsstuðla.',
      strategy: 'Einingin sem á að hverfa þarf að vera í nefnara.',
      method: 'km er í byrjunargildi, svo km þarf að vera í nefnara stuðulsins.',
      solution: 'Veldu (1000 m / 1 km) þar sem km í nefnara styttist út með km í teljara.',
    },
    whyExplanation:
      'Rétt stefna tryggir að óæskilega einingin styttist út og æskilega einingin verði eftir',
  },
  {
    id: 'C5',
    type: 'cancellation',
    title: 'Tveir stuðlar í keðju',
    instruction: 'Notaðu tvo stuðla til að breyta mg í kg.',
    hints: {
      topic: 'Hér þarf tvo umreikningsstuðla, hvorn á eftir öðrum.',
      strategy: 'Fyrst mg → g, síðan g → kg. Fylgstu með hvernig einingarnar hverfa.',
      method: 'Í hverju skrefi þarf einingin sem á að hverfa að vera í nefnara.',
      solution: 'Skref 1: (1 g / 1000 mg), Skref 2: (1 kg / 1000 g)',
    },
    whyExplanation: 'Keðja er margir umreikningsstuðlar í röð, notuð þegar einn stuðull dugar ekki',
  },
  {
    id: 'C6',
    type: 'cancellation',
    title: 'Tveir stuðlar í keðju: tími',
    instruction: 'Byggðu keðjuna til að breyta 1 klukkustund í sekúndur. Veldu rétta stuðla!',
    hints: {
      topic: 'Hér þarf líka tvo umreikningsstuðla, nú með tímaeiningum.',
      strategy: 'Byrjaðu á klst → mín, síðan mín → s. Einingin sem á að hverfa fer í nefnara.',
      method: 'klst styttist út með klst í nefnara, mín styttist út með mín í nefnara.',
      solution: 'Skref 1: (60 mín / 1 klst), Skref 2: (60 s / 1 mín)',
    },
    whyExplanation: 'Sama regla gildir um tímaeiningar og allar aðrar einingar',
  },
];

/** Map challenge id to CancellationChallenge variant */
export const cancellationVariants: Record<string, 'mL-to-L' | 'mg-to-kg' | 'time-chain'> = {
  C3: 'mL-to-L',
  C5: 'mg-to-kg',
  C6: 'time-chain',
};

/** Success messages keyed by challenge type */
export const successMessages: Record<string, string> = {
  equivalence: 'Þú skildir að mismunandi tölur með mismunandi einingum geta táknað sama magn!',
  factor_building: 'Þú bjóst til stuðul sem jafngildir 1. Öll einingagreining notar slíka stuðla.',
  cancellation: 'Þú sást hvernig einingarnar styttast út þegar þær eru eins!',
  orientation: 'Þú lærðir að einingin sem á að hverfa þarf að vera í nefnara!',
};
