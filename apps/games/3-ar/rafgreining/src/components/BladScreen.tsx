import { PaperSection } from '@shared/components/PaperTasks';

import { BRADID, PAPER_TASKS } from '../data/bladaverkefni';
import { MOLTEN_SALT } from './colors';
import { RafkerPicture } from './RafkerPicture';

const FIGURES = {
  [BRADID.id]: (
    <RafkerPicture
      left={{ kind: 'carbon', half: 'afoxun' }}
      right={{ kind: 'carbon', half: 'oxun', gas: 'Cl₂' }}
      minus="left"
      signs
      electrons
      reading="5 V"
      liquid={MOLTEN_SALT}
      ions={[
        { text: 'Ca²⁺', to: 'left' },
        { text: 'Cl⁻', to: 'right' },
      ]}
      label="Rafker með bráðnu CaCl₂. Katóðan er vinstra megin og tengd við mínus, anóðan hægra megin og tengd við plús. Ca²⁺ fer til vinstri og Cl⁻ til hægri, og klórgas stígur upp við anóðuna."
    />
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
