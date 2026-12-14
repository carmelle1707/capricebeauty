/** Erreurs de formulaire par champ (premier message retenu). */
export type FieldErrors = Record<string, string | undefined>;

export function issuesToErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): FieldErrors {
  const next: FieldErrors = {};
  for (const issue of issues) next[String(issue.path[0])] ??= issue.message;
  return next;
}

/** Montant ou quantité saisi librement (« 15 000 », « 15000 ») ; vide → null. */
export function parseAmount(raw: FormDataEntryValue | null): number | null {
  const digits = String(raw ?? '').replace(/[\s  ]/g, '');
  if (digits === '') return null;
  return Number(digits.replace(',', '.'));
}
