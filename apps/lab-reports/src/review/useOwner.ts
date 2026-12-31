import { useMsal } from '@azure/msal-react';

/**
 * The signed-in account a saved review belongs to: its id in the school's directory, which says
 * nothing of who it is. Empty where there is no sign-in, as in development.
 */
export function useOwner(): string {
  const { accounts } = useMsal();
  return accounts[0]?.localAccountId ?? '';
}

/** The name on the signed-in account, to fill in for the author of a report. */
export function useOwnName(): string {
  const { accounts } = useMsal();
  return accounts[0]?.name ?? '';
}
