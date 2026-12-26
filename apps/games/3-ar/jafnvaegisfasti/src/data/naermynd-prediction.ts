import { equationOf } from '@shared/engine/equilibrium';
import { formatDecimal } from '@shared/utils';

import { K, PARTICLES_PER_M, REACTION, T_MAX, countsAt, type FlaskId } from '../engine/naermynd';

/**
 * The one prediction asked before Nærmynd's two flasks, on every opening: what a flask
 * started from the products alone holds at equilibrium. The slips it is for are that a
 * reaction runs only from left to right, so nothing happens, and that it runs all the way
 * back. Never counted, never stored. Every number comes from `engine/naermynd.ts`.
 */

const FLASK: FlaskId = 'myndefni';
const end = countsAt(FLASK, T_MAX);
const celsius = REACTION.constant?.temperatureC;
if (celsius == null) throw new Error('Nærmynd needs the temperature of its reaction');

export const PREDICTION = {
  setup: `Í lokaða flösku við ${celsius} °C eru aðeins sett myndefni vatnsgashvarfsins, CO₂ og H₂, jafnmikið af hvoru:`,
  /** Ends the setup. A phone shows it alone, since the picture says the rest. */
  equation: `${equationOf(REACTION)}.`,
  question: 'Hvað er í flöskunni þegar jafnvægi hefur náðst?',
  options: [
    { id: 'myndefni', label: 'Aðeins CO₂ og H₂, eins og í byrjun' },
    { id: 'oll', label: 'Öll fjögur efnin' },
    { id: 'hvarfefni', label: 'Aðeins CO og H₂O' },
  ],
  outcome: 'oll',
  /** The flask asked about, and the time its picture is drawn at. */
  flask: FLASK,
  time: T_MAX,
  caption: `Ein ögn = ${formatDecimal(1 / PARTICLES_PER_M, 3)} M.`,
  explanation: `Hvarfið gengur líka til vinstri: CO₂ og H₂ hvarfast og mynda CO og H₂O þar til Q = K = ${formatDecimal(K, 2)}. Þá eru ${end.CO} CO, ${end['H₂O']} H₂O, ${end['CO₂']} CO₂ og ${end['H₂']} H₂ á myndinni, sama blanda og fæst þegar byrjað er á hvarfefnunum. Hvörfin hætta ekki við jafnvægi: þau ganga jafnhratt í báðar áttir. Á næsta skjá sérðu leiðina þangað.`,
};
