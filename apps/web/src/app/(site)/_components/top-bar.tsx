import type { PublicSettingsDto } from '@caprice/types';
import { PinIcon, SparkleIcon } from '@/components/brand/icons';
import { EXPERTISES } from '@/content/expertises';
import { configuredSocials, fullLocation, shortLocation } from '@/lib/site';
import { OpeningStatus } from './opening-status';

/**
 * Barre brune du haut. À gauche : le salon, son quartier et son état d'ouverture du jour,
 * tirés des Paramètres. À droite : les réseaux sociaux s'ils sont renseignés, sinon les
 * expertises, comme sur la maquette.
 */
export function TopBar({ settings }: { settings: PublicSettingsDto | null }) {
  const address = fullLocation(settings);
  // Mobile : la rue et le quartier (« Angré CHU, Cocody ») ; la ville se devine.
  const compact =
    [settings?.addressLine, settings?.district].filter(Boolean).join(', ') ||
    shortLocation(settings);
  const socials = configuredSocials(settings);

  return (
    <div className="bg-bark text-[12.5px] text-white">
      <div className="mx-auto flex h-9 max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-14">
        <p className="flex min-w-0 items-center gap-2">
          <PinIcon className="shrink-0 text-[15px]" />
          {/* Planche 04 : l'adresse complète ; sur mobile, sans la ville. Sans adresse
              renseignée, on garde le libellé. */}
          {address ? (
            <>
              <span className="hidden truncate sm:inline">{address}</span>
              <span className="truncate sm:hidden">{compact}</span>
            </>
          ) : (
            <span>Salon de beauté</span>
          )}
          {settings ? (
            <OpeningStatus
              hours={settings.openingHours}
              closures={settings.closures}
              timeZone={settings.timezone}
              className="truncate before:mx-2 before:opacity-60 before:content-['·']"
            />
          ) : null}
        </p>

        {socials.length > 0 ? (
          <ul aria-label="Réseaux sociaux" className="hidden items-center gap-5 md:flex">
            {socials.map((s) => (
              <li key={s.key}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hidden items-center gap-3 md:flex">
            <SparkleIcon className="text-[13px]" />
            {EXPERTISES.map(({ name }, i) => (
              <span key={name} className="flex items-center gap-3">
                {i > 0 ? (
                  <span aria-hidden="true" className="opacity-60">
                    ·
                  </span>
                ) : null}
                {name}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
