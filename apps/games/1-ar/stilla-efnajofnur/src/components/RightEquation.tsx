import { EquationText } from '@shared/components';

/** The balanced equation, printed once the second try is spent. */
export function RightEquation({ equation }: { equation: string }) {
  return (
    <>
      {' Rétt jafna: '}
      <EquationText equation={equation} />
    </>
  );
}
