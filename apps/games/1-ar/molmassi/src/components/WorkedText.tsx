import { Fragment } from 'react';

/** A number in staðalform with its power, `1,51 × 10²⁴`. */
const POWER = /(\d[\d,]* × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/;

/** Worked lines as they are written, with each number in staðalform kept on one line. */
export function WorkedText({ text }: { text: string }) {
  return (
    <>
      {text.split(POWER).map((part, index) =>
        index % 2 === 0 ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <span key={index} className="whitespace-nowrap">
            {part}
          </span>
        )
      )}
    </>
  );
}
