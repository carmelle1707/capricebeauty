-- Paramètres par défaut du salon.
-- Seul le nom commercial est renseigné : coordonnées, horaires, tarifs et règles
-- restent vides tant que la direction ne les a pas saisis (aucune donnée inventée).

INSERT INTO "salon_settings" ("id", "salonName", "updatedAt")
VALUES (1, 'Caprice Beauty', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Les 7 jours existent, sans heures : « non renseigné » jusqu'à la saisie.
INSERT INTO "opening_hours" ("weekday", "isClosed", "isOnRequest", "openMinute", "closeMinute")
SELECT d, false, false, NULL, NULL FROM generate_series(1, 7) AS d
ON CONFLICT ("weekday") DO NOTHING;
