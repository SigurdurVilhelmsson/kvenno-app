/**
 * The steps to a Lewis formula, as the book takes them (ch. 7): under the part 2 board, and
 * what the worked example before it goes through one at a time.
 */
export function DrawingSteps() {
  return (
    <ol className="text-sm text-warm-600 space-y-1 list-decimal list-inside">
      <li>
        Teldu gildisrafeindirnar. Í neikvæðri jón bætast við jafnmargar rafeindir og hleðslan segir
        til um. Í jákvæðri jón dragast þær frá.
      </li>
      <li>
        Finndu miðatómið. Það er oftast atómið sem vantar flestar rafeindir upp á áttuhvolf, því að
        það myndar flest tengi. H er aldrei miðatóm.
      </li>
      <li>Tengdu hvert ytra atóm við miðatómið með eintengi.</li>
      <li>Settu rafeindirnar sem eftir eru í ótengd pör: fyrst á ytri atómin, svo á miðatómið.</li>
      <li>
        Athugaðu átturegluna. Vanti miðatómið rafeindir má breyta ótengdu pari ytra atóms í tengi,
        svo að úr verði tví- eða þrítengi.
      </li>
    </ol>
  );
}
