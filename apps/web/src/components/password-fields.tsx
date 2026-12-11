'use client';

import { passwordSchema } from '@caprice/validation';
import { Field } from '@/components/ui/form';

export const PASSWORD_HINT =
  'Au moins 12 caractères. Une phrase facile à retenir fonctionne très bien, par exemple quatre mots.';

/** Vérifie le nouveau mot de passe et sa confirmation ; renvoie les erreurs par champ. */
export function checkNewPassword(
  password: string,
  confirmation: string,
): { newPassword?: string; confirmation?: string } {
  const result = passwordSchema.safeParse(password);
  if (!result.success) return { newPassword: result.error.issues[0]?.message };
  if (password !== confirmation) return { confirmation: 'Les deux saisies ne correspondent pas.' };
  return {};
}

export function NewPasswordFields({
  errors,
}: {
  errors: { newPassword?: string; confirmation?: string };
}) {
  return (
    <>
      <Field
        label="Nouveau mot de passe"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
        hint={PASSWORD_HINT}
        error={errors.newPassword}
      />
      <Field
        label="Confirmation"
        name="confirmation"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmation}
      />
    </>
  );
}
