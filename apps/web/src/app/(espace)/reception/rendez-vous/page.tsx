import type { Metadata } from 'next';
import { AppointmentsView } from '../../_rendez-vous/appointments-view';

export const metadata: Metadata = { title: 'Rendez-vous' };

export default function ReceptionAppointmentsPage() {
  return <AppointmentsView />;
}
