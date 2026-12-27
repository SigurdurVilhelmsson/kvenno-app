/**
 * A sentence with powers in it, printed as they are written by hand. The text holds a power as
 * `10^(0,20)` or `10^(pH − pKa)`: superscript digits cannot write a decimal comma, and a student
 * reads the caret and its brackets as a thing to type. Here the exponent is raised, and the power
 * stays on one line. A screen reader hears the words between the two.
 */
const POWER = /(\S+\^\([^)]*\))/;

export function Powers({ text }: { text: string }) {
  return (
    <>
      {text.split(POWER).map((part, index) => {
        // The split leaves the powers at the odd places.
        if (index % 2 === 0) return part;
        const [base, exponent] = part.slice(0, -1).split('^(');
        return (
          <span key={index} className="whitespace-nowrap">
            {base}
            <span className="sr-only"> í veldinu </span>
            <sup>{exponent}</sup>
          </span>
        );
      })}
    </>
  );
}

/** The same sentence as a screen reader or a test reads it. */
export const powersText = (text: string) => text.replace(/\^\(([^)]*)\)/g, ' í veldinu $1');
