import type { Metadata } from 'next';
import { AppointmentsView } from '../../_rendez-vous/appointments-view';

export const metadata: Metadata = { title: 'Rendez-vous' };

export default function DirectionAppointmentsPage() {
  return <AppointmentsView />;
}
