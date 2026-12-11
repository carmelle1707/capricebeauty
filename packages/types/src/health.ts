export interface HealthResponse {
  status: 'ok';
  /** Durée de fonctionnement du processus, en secondes. */
  uptimeSeconds: number;
}

export interface ReadinessResponse {
  status: 'ok';
  database: 'up';
}
