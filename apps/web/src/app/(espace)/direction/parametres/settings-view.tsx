'use client';

import type { SalonSettingsDto } from '@caprice/types';
import {
  CheckboxField,
  Field,
  FormMessage,
  SelectField,
  TextAreaField,
} from '@/components/ui/form';
import { formatDateTime, formatPhone } from '@/lib/format';
import { useApiResource } from '@/lib/use-api-resource';
import { ClosuresEditor } from './closures-editor';
import { OpeningHoursEditor } from './opening-hours-editor';
import { PaymentMethodsEditor } from './payment-methods-editor';
import { SettingsSection, SOCIAL_NETWORKS } from './settings-section';

const SECTIONS = [
  ['coordonnees', 'Coordonnées'],
  ['reseaux', 'Réseaux sociaux'],
  ['horaires', 'Horaires'],
  ['fermetures', 'Fermetures'],
  ['rendez-vous', 'Rendez-vous'],
  ['livraison', 'Livraison'],
  ['moyens-paiement', 'Moyens de paiement'],
  ['caisse', 'Règles de caisse'],
] as const;

const PUBLIC_NOTE = 'Affiché sur le site public.';

export function SettingsView() {
  const settings = useApiResource<SalonSettingsDto>('/settings');
  const s = settings.data;

  return (
    <div>
      <div className="max-w-2xl">
        <h1 className="font-display text-[2.4rem] leading-tight text-ink">Paramètres du salon</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
          Ces informations alimentent le site public, les messages WhatsApp et les règles de la
          caisse. Rien n’est rempli à l’avance : tant qu’un champ est vide, il n’apparaît nulle
          part.
        </p>
        {s ? (
          <p className="mt-3 text-[13px] text-muted">
            Dernière modification le {formatDateTime(s.updatedAt)}.
          </p>
        ) : null}
      </div>

      <nav aria-label="Sections des paramètres" className="mt-8 overflow-x-auto">
        <ul className="flex gap-x-5 gap-y-2 text-sm whitespace-nowrap lg:flex-wrap">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-cocoa underline-offset-4 hover:text-ink hover:underline"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {settings.error ? (
        <div className="mt-8">
          <FormMessage>{settings.error}</FormMessage>
        </div>
      ) : null}
      {!s && !settings.error ? (
        <p className="mt-10 text-sm text-muted" aria-busy="true">
          Chargement des paramètres…
        </p>
      ) : null}

      {s ? (
        <div className="mt-8">
          <SettingsSection
            id="coordonnees"
            title="Coordonnées"
            description={
              <>
                Nom, adresse et moyens de contact du salon. {PUBLIC_NOTE} Le numéro WhatsApp reçoit
                les demandes envoyées depuis le site.
              </>
            }
            fields={{
              salonName: 'text',
              tagline: 'optional-text',
              addressLine: 'optional-text',
              district: 'optional-text',
              city: 'optional-text',
              phoneE164: 'optional-text',
              whatsappE164: 'optional-text',
              email: 'optional-text',
              googleMapsUrl: 'optional-text',
            }}
            onSaved={settings.setData}
          >
            {(e) => (
              <>
                <Field
                  label="Nom du salon"
                  name="salonName"
                  defaultValue={s.salonName}
                  required
                  error={e.salonName}
                />
                <Field
                  label="Phrase d’accroche"
                  name="tagline"
                  defaultValue={s.tagline ?? ''}
                  maxLength={160}
                  error={e.tagline}
                />
                <Field
                  label="Adresse"
                  name="addressLine"
                  defaultValue={s.addressLine ?? ''}
                  error={e.addressLine}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Quartier / commune"
                    name="district"
                    defaultValue={s.district ?? ''}
                    error={e.district}
                  />
                  <Field label="Ville" name="city" defaultValue={s.city ?? ''} error={e.city} />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Téléphone"
                    name="phoneE164"
                    type="tel"
                    inputMode="tel"
                    defaultValue={formatPhone(s.phoneE164)}
                    error={e.phoneE164}
                  />
                  <Field
                    label="WhatsApp"
                    name="whatsappE164"
                    type="tel"
                    inputMode="tel"
                    defaultValue={formatPhone(s.whatsappE164)}
                    hint="Ex. 07 07 07 07 07 ; l’indicatif +225 est ajouté automatiquement."
                    error={e.whatsappE164}
                  />
                </div>
                <Field
                  label="E-mail"
                  name="email"
                  type="email"
                  defaultValue={s.email ?? ''}
                  error={e.email}
                />
                <Field
                  label="Lien Google Maps"
                  name="googleMapsUrl"
                  type="url"
                  defaultValue={s.googleMapsUrl ?? ''}
                  placeholder="https://maps.app.goo.gl/…"
                  error={e.googleMapsUrl}
                />
              </>
            )}
          </SettingsSection>

          <SettingsSection
            id="reseaux"
            title="Réseaux sociaux"
            description={<>Seuls les réseaux renseignés apparaissent sur le site. {PUBLIC_NOTE}</>}
            fields={{ socialLinks: 'social' }}
            onSaved={settings.setData}
          >
            {(e) => (
              <>
                {SOCIAL_NETWORKS.map(([key, label]) => (
                  <Field
                    key={key}
                    label={label}
                    name={`social.${key}`}
                    type="url"
                    defaultValue={s.socialLinks[key] ?? ''}
                    placeholder="https://…"
                    error={e[`socialLinks.${key}`]}
                  />
                ))}
              </>
            )}
          </SettingsSection>

          <OpeningHoursEditor
            hours={s.openingHours}
            onSaved={(openingHours) => settings.setData({ ...s, openingHours })}
          />

          <ClosuresEditor
            closures={s.closures}
            timezone={s.timezone}
            onChange={(closures) => settings.setData({ ...s, closures })}
          />

          <SettingsSection
            id="rendez-vous"
            title="Rendez-vous"
            description="Règles appliquées aux demandes de rendez-vous et au planning."
            fields={{
              bookingMinNoticeHours: 'optional-int',
              bookingMaxDaysAhead: 'optional-int',
              slotStepMinutes: 'int',
            }}
            onSaved={settings.setData}
          >
            {(e) => (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Délai minimum (heures)"
                    name="bookingMinNoticeHours"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    defaultValue={s.bookingMinNoticeHours ?? ''}
                    hint="Laisser vide : aucun délai imposé."
                    error={e.bookingMinNoticeHours}
                  />
                  <Field
                    label="Réservation jusqu’à (jours)"
                    name="bookingMaxDaysAhead"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    defaultValue={s.bookingMaxDaysAhead ?? ''}
                    hint="Laisser vide : pas de limite."
                    error={e.bookingMaxDaysAhead}
                  />
                </div>
                <SelectField
                  label="Pas du planning"
                  name="slotStepMinutes"
                  defaultValue={String(s.slotStepMinutes)}
                  error={e.slotStepMinutes}
                >
                  {[5, 10, 15, 20, 30, 60].map((m) => (
                    <option key={m} value={m}>
                      {m === 60 ? '1 heure' : `${m} minutes`}
                    </option>
                  ))}
                </SelectField>
              </>
            )}
          </SettingsSection>

          <SettingsSection
            id="livraison"
            title="Livraison"
            description="Pour les commandes de produits passées sur le site."
            fields={{ deliveryEnabled: 'checkbox', defaultDeliveryFee: 'optional-int' }}
            onSaved={settings.setData}
          >
            {(e) => (
              <>
                <CheckboxField
                  label="Proposer la livraison"
                  name="deliveryEnabled"
                  defaultChecked={s.deliveryEnabled}
                />
                <Field
                  label="Frais de livraison par défaut (FCFA)"
                  name="defaultDeliveryFee"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  defaultValue={s.defaultDeliveryFee ?? ''}
                  hint="Laisser vide si les frais sont fixés au cas par cas."
                  error={e.defaultDeliveryFee}
                />
              </>
            )}
          </SettingsSection>

          <PaymentMethodsEditor />

          <SettingsSection
            id="caisse"
            title="Règles de caisse"
            description="Ce que la réception peut faire seule. Au-delà, votre validation est nécessaire."
            fields={{
              receptionistMaxDiscountPercent: 'optional-int',
              receptionistCanVoidSameDay: 'checkbox',
              receiptFooter: 'optional-text',
            }}
            onSaved={settings.setData}
          >
            {(e) => (
              <>
                <Field
                  label="Remise maximale accordée par la réception (%)"
                  name="receptionistMaxDiscountPercent"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  defaultValue={s.receptionistMaxDiscountPercent ?? ''}
                  hint="Laisser vide : toute remise demande votre validation."
                  error={e.receptionistMaxDiscountPercent}
                />
                <CheckboxField
                  label="La réception peut annuler ses propres saisies du jour"
                  name="receptionistCanVoidSameDay"
                  defaultChecked={s.receptionistCanVoidSameDay}
                  hint="Le jour même uniquement, avec un motif enregistré. Les remboursements restent réservés à la direction."
                />
                <TextAreaField
                  label="Mention en bas des reçus"
                  name="receiptFooter"
                  defaultValue={s.receiptFooter ?? ''}
                  maxLength={300}
                  error={e.receiptFooter}
                />
              </>
            )}
          </SettingsSection>
        </div>
      ) : null}
    </div>
  );
}
