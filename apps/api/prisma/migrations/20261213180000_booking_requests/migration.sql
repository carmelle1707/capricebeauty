-- Demandes de rendez-vous du site : une cliente peut demander une famille (« Tresses afro »)
-- sans choisir de prestation précise, notamment tant que le catalogue n'est pas saisi.
ALTER TABLE "appointments" ADD COLUMN "requestedLabel" TEXT;

-- Une demande publique porte soit une prestation (ligne appointment_items), soit ce libellé ;
-- le libellé reste court.
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_requested_label_length"
  CHECK ("requestedLabel" IS NULL OR char_length("requestedLabel") BETWEEN 1 AND 120);
