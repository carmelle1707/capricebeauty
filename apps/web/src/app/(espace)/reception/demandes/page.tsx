import type { Metadata } from 'next';
import { RequestsView } from '../../_demandes/requests-view';

export const metadata: Metadata = { title: 'Demandes de rendez-vous' };

export default function ReceptionRequestsPage() {
  return <RequestsView />;
}
