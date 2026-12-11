'use client';

import type { SessionUser } from '@caprice/types';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, ApiError } from './api';

type SessionState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'authenticated'; user: SessionUser };

interface SessionContextValue {
  state: SessionState;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Charge l'utilisateur connecté (`GET /auth/me`) pour l'espace de gestion.
 * Sans session valide, renvoie vers la connexion en mémorisant la page demandée.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      const user = await api<SessionUser>('/auth/me');
      setState({ status: 'authenticated', user });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(`/connexion?suivant=${encodeURIComponent(pathname)}`);
        return;
      }
      setState({
        status: 'error',
        message: err instanceof ApiError ? err.message : 'Impossible de charger votre session.',
      });
    }
  }, [pathname, router]);

  useEffect(() => {
    // Chargement initial de la session au montage de l'espace.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST', noRefresh: true });
    } finally {
      router.replace('/connexion');
    }
  }, [router]);

  const value = useMemo(() => ({ state, reload, logout }), [state, reload, logout]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession doit être utilisé dans <SessionProvider>.');
  return ctx;
}
