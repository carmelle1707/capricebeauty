import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** Adresse e-mail normalisée (minuscules, sans espaces autour). */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Adresse e-mail invalide.' }).max(254));

/**
 * Politique de mot de passe (recommandations NIST/ANSSI) : la longueur prime,
 * pas de règles de composition arbitraires.
 */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    error: `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`,
  })
  .max(PASSWORD_MAX_LENGTH, { error: 'Le mot de passe est trop long.' })
  .refine((value) => new Set(value).size >= 5, {
    error: 'Le mot de passe est trop répétitif.',
  });

export const loginSchema = z.object({
  email: emailSchema,
  // Pas de politique ici : on vérifie, on ne valide pas la forme d'un ancien mot de passe.
  password: z.string().min(1, { error: 'Mot de passe requis.' }).max(PASSWORD_MAX_LENGTH),
  /** « Se souvenir de moi ». L'écran de connexion l'envoie toujours ; absent, la session reste persistante. */
  rememberMe: z.boolean().default(true),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: 'Mot de passe actuel requis.' }),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    error: 'Le nouveau mot de passe doit être différent de l’actuel.',
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const resetPasswordConfirmSchema = z.object({
  token: z.string().min(32).max(128),
  newPassword: passwordSchema,
});
export type ResetPasswordConfirmInput = z.infer<typeof resetPasswordConfirmSchema>;

/** Vérifie qu'un mot de passe ne contient pas l'identifiant de l'adresse e-mail. */
export function passwordContainsEmail(password: string, email: string): boolean {
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  return local.length >= 4 && password.toLowerCase().includes(local);
}
