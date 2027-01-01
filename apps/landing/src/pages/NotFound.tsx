import { Link } from 'react-router-dom';

/** An address that leads nowhere: a mistyped or an old one. */
export function NotFound() {
  return (
    <div className="pt-4 md:pt-5">
      <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900">
        Síðan fannst ekki
      </h1>
      <p className="mt-2 max-w-2xl text-warm-600">
        Engin síða er á þessari slóð. Athugaðu hvort slóðin sé rétt skrifuð.
      </p>
      <ul className="mt-4 flex flex-wrap gap-x-6">
        {[
          ['/', 'Forsíða'],
          ['/efnafraedi', 'Efnafræði'],
        ].map(([to, name]) => (
          <li key={to}>
            <Link
              to={to}
              className="inline-flex min-h-11 items-center font-semibold text-kvenno-orange-700 underline underline-offset-4"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
