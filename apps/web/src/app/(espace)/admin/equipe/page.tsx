import type { Metadata } from 'next';
import { TeamView } from '../../_equipe/team-view';

export const metadata: Metadata = { title: 'Comptes' };

export default function AdminTeamPage() {
  return (
    <TeamView
      title="Comptes"
      intro="Gestion technique des accès. Un compte de direction peut être désactivé en cas d’incident ; sa réactivation se fait uniquement sur le serveur."
    />
  );
}
