/**
 * Durée de cache d'une lecture de l'API qui a échoué : nouvel essai au bout de 30 s.
 *
 * Next exclut des pages précalculées les caches de moins de 5 minutes d'expiration (profil
 * « seconds ») : sans API au moment du build (CI), la page entière échouerait. Avec une
 * expiration de 10 minutes, la page reste précalculée et se met à jour dès que l'API répond.
 */
export const RETRY_SOON = { stale: 30, revalidate: 30, expire: 600 } as const;
