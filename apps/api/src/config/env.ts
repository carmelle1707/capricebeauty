import { z } from 'zod';

const booleanFromEnv = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

/**
 * Variables d'environnement de l'API, validées au démarrage :
 * une configuration incomplète arrête le processus immédiatement.
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    DATABASE_APP_URL: z.url({ protocol: /^postgres(ql)?$/ }),

    /** Secret de signature des jetons d'accès (au moins 32 caractères aléatoires). */
    JWT_ACCESS_SECRET: z.string().min(32, { error: 'Au moins 32 caractères requis.' }),
    ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
    /**
     * Validité des liens de mot de passe émis par un responsable (activation d'un compte,
     * réinitialisation). Transmis par WhatsApp, ils doivent rester utilisables dans la journée.
     */
    PASSWORD_LINK_TTL_HOURS: z.coerce.number().int().min(1).max(72).default(24),
    /** Tentatives de connexion autorisées par minute et par adresse IP. */
    LOGIN_RATE_LIMIT: z.coerce.number().int().min(1).default(10),
    /** Requêtes autorisées par minute et par adresse IP, toutes routes confondues. */
    GLOBAL_RATE_LIMIT: z.coerce.number().int().min(1).default(300),
    PUBLIC_FORM_RATE_LIMIT: z.coerce.number().int().min(1).default(5),
    /** Cookies `Secure` : activé par défaut en production. */
    COOKIE_SECURE: booleanFromEnv,
    /**
     * Nombre de relais de confiance devant l'API, pour retrouver l'adresse IP réelle de la
     * visiteuse (limitation de débit, journal) : 1 en local (le relais Next.js), 2 quand le
     * site et l'API sont chez deux hébergeurs (relais du site + répartiteur de l'hébergeur).
     */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  })
  .transform((env) => ({
    ...env,
    COOKIE_SECURE: env.COOKIE_SECURE ?? env.NODE_ENV === 'production',
  }));

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Configuration invalide :\n${issues}`);
  }
  if (result.data.NODE_ENV === 'production' && !result.data.COOKIE_SECURE) {
    throw new Error(
      'Configuration invalide : COOKIE_SECURE ne peut pas être désactivé en production.',
    );
  }
  return result.data;
}
