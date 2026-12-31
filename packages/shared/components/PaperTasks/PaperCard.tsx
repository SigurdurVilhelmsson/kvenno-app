import { MenuCard } from '../GameMenu';
import { PAPER_TITLE } from './task';

/** The menu's card for Leystu á blaði: after the practices, before the class's lab. */
export function PaperCard({ onClick }: { onClick: () => void }) {
  return (
    <MenuCard
      tone="aefing"
      icon="📝"
      data-level-card="blad"
      onClick={onClick}
      title={PAPER_TITLE}
      subtitle="Þú þarft blað, blýant og reiknivél"
      description="Reiknaðu, teiknaðu og útskýrðu eins og á prófi. Berðu svo blaðið saman við lausn."
    />
  );
}
