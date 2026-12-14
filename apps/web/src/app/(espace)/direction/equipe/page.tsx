import type { Metadata } from 'next';
import { TeamView } from '../../_equipe/team-view';

export const metadata: Metadata = { title: 'Comptes' };

export default function DirectionTeamPage() {
  return (
    <TeamView
      title="Comptes"
      intro="Créez les comptes de la réception et transmettez-leur un lien d’activation. Désactivez un compte dès qu’une personne quitte le salon."
    />
  );
}
