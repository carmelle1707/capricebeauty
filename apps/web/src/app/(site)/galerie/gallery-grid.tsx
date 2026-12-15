'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, CloseIcon } from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import type { Media } from '@/content/medias';
import { ALL_FILTER, useHashFilter } from '@/lib/use-hash-filter';
import { FilterChips } from '../_components/filter-chips';

export interface GalleryPhoto {
  media: Media;
  family: string;
  familyName: string;
}

/**
 * Grille de la Galerie (planche 04) : colonnes « maçonnées » qui respectent le format de
 * chaque photo, filtres par famille, agrandissement au clic avec navigation au clavier.
 */
export function GalleryGrid({
  photos,
  families,
}: {
  photos: GalleryPhoto[];
  families: { slug: string; label: string; name: string }[];
}) {
  const { active, select } = useHashFilter(families.map((f) => f.slug));
  const [open, setOpen] = useState<number | null>(null);

  const shown = active === ALL_FILTER ? photos : photos.filter((p) => p.family === active);
  const activeFamily = families.find((f) => f.slug === active);

  return (
    <>
      <FilterChips
        label="Filtrer les réalisations"
        options={families}
        active={active}
        onSelect={(slug) => {
          setOpen(null);
          select(slug);
        }}
      />
      <p className="sr-only" aria-live="polite">
        {shown.length === 0
          ? 'Aucune photo dans cette famille pour le moment'
          : `${shown.length} photo${shown.length > 1 ? 's' : ''} affichée${shown.length > 1 ? 's' : ''}`}
      </p>

      {shown.length > 0 ? (
        <ul className="mx-auto mt-8 max-w-5xl columns-2 gap-3 sm:columns-3 sm:gap-4 lg:mt-12">
          {shown.map((photo, i) => (
            <li key={photo.media.src.src} className="mb-3 break-inside-avoid sm:mb-4">
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="group relative block w-full overflow-hidden rounded-[12px] bg-sand"
              >
                <Image
                  src={photo.media.src}
                  alt={photo.media.alt}
                  sizes="(min-width: 1024px) 330px, (min-width: 640px) 33vw, 50vw"
                  className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                <IllustrationTag media={photo.media} />
                <span className="sr-only">, agrandir</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-2.5 left-2.5 rounded-full bg-cream/90 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.12em] text-ink uppercase opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {photo.familyName}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mx-auto mt-10 max-w-md rounded-[14px] border border-line/80 bg-sand/50 px-6 py-8 text-center">
          <p className="font-display text-[1.4rem] text-ink">Photos à venir</p>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            Les réalisations {activeFamily ? `« ${activeFamily.name} » ` : ''}seront bientôt
            publiées ici.
          </p>
          <Link
            href={`/prestations#${active}`}
            className="group mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-ink underline-offset-4 hover:underline"
          >
            Voir les prestations
            <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      )}

      <Lightbox photos={shown} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}

function Lightbox({
  photos,
  index,
  onChange,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number | null;
  onChange: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (photo && !dialog.open) dialog.showModal();
    if (!photo && dialog.open) dialog.close();
  }, [photo]);

  const count = photos.length;
  const go = (step: number) => {
    if (index !== null) onChange((index + step + count) % count);
  };

  return (
    <dialog
      ref={ref}
      aria-label="Photo agrandie"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') go(1);
        if (event.key === 'ArrowLeft') go(-1);
      }}
      className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-ink/85"
    >
      {photo ? (
        <figure className="flex flex-col items-center px-4">
          <div className="relative">
            <Image
              src={photo.media.src}
              alt={photo.media.alt}
              sizes="90vw"
              className="h-[min(74vh,760px)] w-auto max-w-[90vw] rounded-[10px] object-contain"
              priority
            />
          </div>
          <figcaption className="mt-4 max-w-md text-center text-[14px] leading-snug text-cream">
            <span className="block text-[11px] font-semibold tracking-[0.16em] text-gold-line uppercase">
              {photo.familyName} · {index! + 1} / {count}
              {photo.media.illustration ? ' · Visuel d’illustration' : ''}
            </span>
            <span className="mt-1 block">{photo.media.alt}</span>
          </figcaption>
          <div className="mt-4 flex items-center gap-3">
            {count > 1 ? (
              <button
                type="button"
                onClick={() => go(-1)}
                className="h-10 rounded-full border border-cream/50 px-4 text-[14px] text-cream hover:bg-cream hover:text-ink"
              >
                Précédente
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="grid size-10 place-items-center rounded-full border border-cream/50 text-cream hover:bg-cream hover:text-ink"
            >
              <CloseIcon className="text-lg" />
            </button>
            {count > 1 ? (
              <button
                type="button"
                onClick={() => go(1)}
                className="h-10 rounded-full border border-cream/50 px-4 text-[14px] text-cream hover:bg-cream hover:text-ink"
              >
                Suivante
              </button>
            ) : null}
          </div>
        </figure>
      ) : null}
    </dialog>
  );
}
