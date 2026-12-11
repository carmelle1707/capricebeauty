import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SessionProvider } from '@/lib/session';
import { SpaceShell } from './space-shell';

export const metadata: Metadata = {
  title: { default: 'Espace de gestion', template: '%s · Caprice Beauty' },
};

export default function SpaceLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <SpaceShell>{children}</SpaceShell>
    </SessionProvider>
  );
}
