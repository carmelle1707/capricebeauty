/** Format uniforme des erreurs renvoyées par l'API. */
export interface ApiErrorBody {
  error: {
    /** Code stable, exploitable par le front (ex. `APPOINTMENT_CONFLICT`). */
    code: string;
    message: string;
    details?: unknown;
  };
}

/** Réponse paginée par curseur. */
export interface Paginated<T> {
  data: T[];
  nextCursor: string | null;
}
