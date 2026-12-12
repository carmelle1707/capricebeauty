'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';

interface Resource<T> {
  data: T | null;
  error: string | null;
  reload: () => Promise<void>;
  /** Remplace la donnée localement (après une mutation dont la réponse fait foi). */
  setData: (value: T) => void;
}

/** Charge une ressource de l'API au montage et permet de la recharger. */
export function useApiResource<T>(path: string): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Chargement impossible.');
    }
  }, [path]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { data, error, reload, setData };
}
