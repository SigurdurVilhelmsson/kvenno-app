import type { PredictionOption } from '@shared/components';
import type { Rule } from '@shared/components/Sections';

export const KANNA_TITLE = 'Keðjan lokast';

/** Each number is the book's: the mixture of the two forms in water (chapter 25.5). */
export const SHARE = { α: 37, β: 63 } as const;

export const IN_WATER = {
  setup:
    'Glúkósi er oft teiknaður sem keðja með sex kolefnum. Á kolefni 1 er C=O og á hinum eru OH-hópar. Nú er hann leystur í vatni.',
  question: 'Hvernig eru flestar sameindirnar í lausninni?',
  options: [
    { id: 'kedja', label: 'Opnar keðjur' },
    { id: 'jafnt', label: 'Jafnmargar keðjur og hringir' },
    { id: 'hringur', label: 'Lokaðir hringir' },
  ] satisfies PredictionOption[],
  outcome: 'hringur',
  explanation:
    'Kolefnið í C=O er rafsækið og súrefnið í OH-hópi er kjarnsækið. Keðjan sveigist, hóparnir ná saman og sameindin hvarfast við sjálfa sig. Innan við ein sameind af hverjum hundrað er opin keðja.',
};

/** The angle a carbon with four single bonds has when nothing holds it, in degrees. */
export const FREE_ANGLE = 109.5;
/** The angle in a flat ring of this many atoms. */
export const flatAngle = (atoms: number): number => 180 - 360 / atoms;

export const SEARCH = {
  heading: 'Hvaða OH-hópur lokar hringnum?',
  body: 'Ýttu á kolefni til að láta OH-hópinn á því ráðast á kolefni 1. Prófaðu að minnsta kosti þrjú kolefni og skoðaðu hornin í hringnum.',
  question: 'Hvaða hringir verða helst til?',
  rules: [
    {
      id: 'thriggja',
      text: 'Þriggja atóma, því að þar er styst á milli',
      reply:
        'Hornin yrðu aðeins 60°. Þau eru um 109,5° þegar kolefni með fjögur tengi er óþvingað.',
    },
    {
      id: 'fimmsex',
      text: 'Fimm og sex atóma, því að þar eru hornin næst 109,5°',
      reply: null,
    },
    {
      id: 'sjo',
      text: 'Sjö atóma, því að þar er rýmst',
      reply:
        'Hornin eru lengra frá 109,5° en í minni hring og lengra er á milli hópanna sem þurfa að hittast.',
    },
  ] satisfies Rule[],
  found:
    'Kolefni með fjögur tengi hefur helst um {109,5°} horn. Fimm atóma hringur er nálægt því og sex atóma hringur bognar svolítið svo að hornin minnka úr 120°. Í glúkósa er það oftast OH-hópurinn á {kolefni 5} sem lokar hringnum. Þá eru í honum fimm kolefni og eitt súrefni.',
};

export const NEW_GROUP = {
  setup:
    'Hringurinn er lokaður og hér er hann teiknaður flatur. Kolefni 1 bar C=O en fær nú nýjan OH-hóp. Hinir hóparnir eru kyrrir.',
  question: 'Hvorum megin við hringinn lendir nýi OH-hópurinn?',
  options: [
    { id: 'uppi', label: 'Alltaf fyrir ofan hann' },
    { id: 'nidri', label: 'Alltaf fyrir neðan hann' },
    { id: 'badum', label: 'Ýmist fyrir ofan eða neðan' },
  ] satisfies PredictionOption[],
  outcome: 'badum',
  explanation:
    'Tengin á kolefninu í C=O liggja í einum fleti, svo að OH-hópurinn getur ráðist á það frá báðum hliðum. Formin heita α, þar sem nýi hópurinn vísar niður, og β, þar sem hann vísar upp. Hringirnir opnast og lokast á víxl í vatninu.',
};

export const SUMMARY =
  'Glúkósi er oftast hringur. OH-hópur í keðjunni ræðst á C=O og nýi OH-hópurinn lendir niðri, í α, eða uppi, í β. Sá munur virðist lítill, en hann ræður því hvort til verður sterkja eða tré þegar hringirnir tengjast.';
