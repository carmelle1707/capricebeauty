import type { Metadata } from 'next';
import { StaffView } from '../../_personnel/staff-view';

export const metadata: Metadata = { title: 'Personnel' };

export default function ReceptionStaffPage() {
  return <StaffView />;
}
