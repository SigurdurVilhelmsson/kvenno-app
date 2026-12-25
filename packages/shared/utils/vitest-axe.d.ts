/**
 * Tells TypeScript about jest-axe's matcher. `@types/jest-axe` declares it on Jest's own
 * matchers, which Vitest reads no longer since version 5.
 */
import 'vitest';

declare module 'vitest' {
  // Merged declarations must name the same type parameters, used or not.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R, T> {
    toHaveNoViolations(): R;
  }
}
