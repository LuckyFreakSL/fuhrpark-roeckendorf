-- Startdaten Prüfarten (alle Werte im Admin-Bereich änderbar).
-- Maßgeblich bleibt immer die Frist laut Prüfbericht – Fälligkeiten sind manuell überschreibbar.

insert into public.pruefarten
  (kurzname, name, objekt_typ, intervall_monate, intervall_tage, erstintervall_monate, monatsende,
   vorlauf_tage, vorlauf_km, vorlauf_bh, gilt_fuer_arten, zgm_min_kg, zgm_max_kg, bbh_min_kmh, bbh_max_kmh,
   auto_zuordnen, sortierung, grundlage, beschreibung)
values
  -- Hauptuntersuchung -------------------------------------------------------
  ('HU-PKW', 'HU PKW/Transporter ≤ 3,5 t', 'fahrzeug', 24, null, 36, true,
   60, null, null, '{pkw,transporter}', null, 3500, null, null,
   true, 10, '§ 29 StVZO, Anlage VIII', 'Neufahrzeuge erstmals nach 36 Monaten. Fälligkeit = Monatsende laut Plakette.'),
  ('HU-LKW', 'HU LKW > 3,5 t', 'fahrzeug', 12, null, null, true,
   60, null, null, '{lkw,transporter}', 3500, null, null, null,
   true, 11, '§ 29 StVZO, Anlage VIII', null),
  ('HU-AH', 'HU Anhänger ≤ 3,5 t', 'fahrzeug', 24, null, null, true,
   60, null, null, '{anhaenger}', null, 3500, null, null,
   true, 12, '§ 29 StVZO, Anlage VIII', null),
  ('HU-AH-S', 'HU Anhänger > 3,5 t', 'fahrzeug', 12, null, null, true,
   60, null, null, '{anhaenger}', 3500, null, null, null,
   true, 13, '§ 29 StVZO, Anlage VIII', null),
  ('HU-LOF', 'HU LoF-Zugmaschine ≤ 40 km/h', 'fahrzeug', 24, null, null, true,
   60, null, null, '{lof_zugmaschine,kommunaltrecker}', null, null, null, 40,
   true, 14, '§ 29 StVZO, Anlage VIII', null),
  ('HU-LOF-S', 'HU LoF-Zugmaschine > 40 km/h', 'fahrzeug', 24, null, null, true,
   60, null, null, '{lof_zugmaschine,kommunaltrecker}', null, null, 40, null,
   true, 15, '§ 29 StVZO, Anlage VIII', 'Intervall je Fahrzeug prüfen: 12 oder 24 Monate (Fahrzeugakte → Prüfarten → Intervall anpassen).'),

  -- Sicherheitsprüfung -------------------------------------------------------
  ('SP-LKW', 'SP LKW > 7,5 t', 'fahrzeug', 12, null, null, true,
   45, null, null, '{lkw}', 7500, null, null, null,
   true, 20, '§ 29 StVZO, Anlage VIII', 'Liegt 6 Monate nach der HU. Ersttermin = HU-Termin + 6 Monate eintragen.'),
  ('SP-AH', 'SP Anhänger > 10 t', 'fahrzeug', 12, null, null, true,
   45, null, null, '{anhaenger}', 10000, null, null, null,
   true, 21, '§ 29 StVZO, Anlage VIII', 'Liegt 6 Monate nach der HU. Ersttermin = HU-Termin + 6 Monate eintragen.'),

  -- UVV ------------------------------------------------------------------
  ('UVV', 'UVV-Prüfung Fahrzeug', 'fahrzeug', 12, null, null, false,
   45, null, null, '{pkw,transporter,lkw,lof_zugmaschine,kommunaltrecker,anhaenger,sonstiges}', null, null, null, null,
   true, 30, 'DGUV Vorschrift 70 § 57', 'Alle betriebseigenen Kfz und Anhänger, durch befähigte Person.'),
  ('UVV-ERD', 'UVV Erdbaumaschine', 'fahrzeug', 12, null, null, false,
   45, null, null, '{radlader,bagger}', null, null, null, null,
   true, 31, 'DGUV Vorschrift 70 / DGUV Regel 100-500, BetrSichV', null),
  ('BRECH', 'Prüfung Brechanlage', 'fahrzeug', 12, null, null, false,
   45, null, null, '{brechanlage}', null, null, null, null,
   true, 32, 'BetrSichV, Herstellervorgaben', null),

  -- Service / Kontrollgerät ------------------------------------------------
  ('SERVICE', 'Service / Inspektion', 'fahrzeug', 12, null, null, false,
   30, 1500, 25, '{pkw,transporter,lkw,lof_zugmaschine,kommunaltrecker,radlader,bagger,brechanlage}', null, null, null, null,
   true, 40, 'Herstellervorgaben', 'Intervall (Monate/km/Bh) je Fahrzeug laut Hersteller einstellen.'),
  ('TACHO', 'Fahrtenschreiber-Prüfung', 'fahrzeug', 24, null, null, false,
   60, null, null, '{lkw,transporter}', 3500, null, null, null,
   true, 50, '§ 57b StVZO', null),
  ('TACHO-MS', 'Massenspeicher auslesen', 'fahrzeug', null, 90, null, false,
   14, null, null, '{lkw,transporter}', 3500, null, null, null,
   true, 51, '§ 2 Abs. 5 FPersV', null),

  -- Fahrerbezogen (ab Phase 3) ----------------------------------------------
  ('FAHRERKARTE', 'Fahrerkarte auslesen', 'mitarbeiter', null, 28, null, false,
   7, null, null, '{}', null, null, null, null,
   false, 60, '§ 2 Abs. 5 FPersV', null),
  ('FS-KONTROLLE', 'Führerscheinkontrolle', 'mitarbeiter', 6, null, null, false,
   14, null, null, '{}', null, null, null, null,
   false, 61, '§ 21 StVG (Halterverantwortung)', 'Feste Kontrollmonate Januar/Juli möglich.'),
  ('UNTERWEISUNG', 'Fahrerunterweisung', 'mitarbeiter', 12, null, null, false,
   14, null, null, '{}', null, null, null, null,
   false, 62, 'DGUV Vorschrift 70 § 35, DGUV Vorschrift 1 § 4', 'Zusätzlich bei Einstellung, neuem Fahrzeugtyp und nach Unfall.'),

  -- Ausstattung / Geräte (ab Phase 5) ---------------------------------------
  ('FEUERLOESCHER', 'Feuerlöscher', 'geraet', 24, null, null, true,
   30, null, null, '{}', null, null, null, null,
   false, 70, 'ASR A2.2, DIN 14406-4', null),
  ('VERBANDKASTEN', 'Verbandkasten (Ablaufdatum)', 'geraet', null, null, null, true,
   30, null, null, '{}', null, null, null, null,
   false, 71, 'DIN 13164 / DIN 13157', 'Kein Intervall – Ablaufdatum des Inhalts eintragen.'),
  ('DGUV-V3', 'Elektrische Betriebsmittel', 'geraet', 12, null, null, false,
   30, null, null, '{}', null, null, null, null,
   false, 72, 'DGUV Vorschrift 3, BetrSichV', 'Intervall je nach Gerät und Einsatz anpassen.'),
  ('LEITER', 'Leitern und Tritte', 'geraet', 12, null, null, false,
   30, null, null, '{}', null, null, null, null,
   false, 73, 'DGUV Information 208-016, BetrSichV', null),
  ('MOTORSAEGE', 'Motorsägen', 'geraet', 12, null, null, false,
   30, null, null, '{}', null, null, null, null,
   false, 74, 'BetrSichV, Herstellervorgaben', null);
