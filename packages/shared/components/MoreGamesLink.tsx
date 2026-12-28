export interface MoreGamesLinkProps {
  /** The year's list of games, e.g. `/efnafraedi/2-ar/games/` */
  href: string;
  className?: string;
}

/**
 * The visible way from a game's menu to the other games, under its Námsleiðin line. The header
 * links to the same list, but on a phone that link is only an arrow.
 */
export function MoreGamesLink({ href, className = '' }: MoreGamesLinkProps) {
  return (
    <div className={`mt-3 text-center ${className}`.trim()}>
      <a
        href={href}
        className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-kvenno-orange-700 underline underline-offset-4 hover:text-kvenno-orange-800 pointer-coarse:min-h-11"
      >
        Fleiri viðfangsefni
      </a>
    </div>
  );
}
