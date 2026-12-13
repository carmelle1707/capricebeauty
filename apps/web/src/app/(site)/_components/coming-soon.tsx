import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';

/**
 * Page publique pas encore réalisée : la navigation fonctionne sans mener à une erreur,
 * et la page le dit simplement, sans contenu inventé.
 */
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-start px-5 py-24 sm:px-8 lg:px-14 lg:py-32">
      <h1 className="font-display text-5xl leading-none font-medium text-ink sm:text-6xl">
        {title}
      </h1>
      <p className="mt-6 max-w-md text-lg text-cocoa">Cette page est en préparation.</p>
      <Link
        href="/"
        className="group mt-10 inline-flex items-center gap-3 text-[15px] font-medium text-ink"
      >
        Retour à l’accueil
        <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
      </Link>
    </section>
  );
}
