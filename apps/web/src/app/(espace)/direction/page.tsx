import { OverviewSection } from '../_accueil/overview-section';
import { TodayView } from '../_accueil/today-view';

/** Tableau de bord de la patronne : le jour, puis la synthèse de la période. */
export default function DirectionPage() {
  return (
    <>
      <TodayView role="OWNER" />
      <OverviewSection />
    </>
  );
}
