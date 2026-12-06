# Fuhrpark Röckendorf

Fuhrpark- und Prüffristen-App für die Röckendorf Dienstleistungen GmbH & Co. KG.
Installierbar als App (PWA) auf iPhone, iPad und am Büro-PC. Große Bedienelemente, funktioniert mit Arbeitshandschuhen, mit Hell- und Dunkelmodus.

**Live:** <https://luckyfreaksl.github.io/fuhrpark-roeckendorf/>

| Bereich  | Technik |
|----------|---------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, PWA |
| Backend  | Supabase (Postgres mit Row Level Security, Auth, Storage, Edge Functions), Region Frankfurt |
| Hosting  | GitHub Pages über GitHub Actions |

## Inhalt

1. [Stand & Phasen](#stand--phasen)
2. [Rollen & Rechte](#rollen--rechte)
3. [Einrichtung Schritt für Schritt](#einrichtung-schritt-für-schritt)
4. [Lokal entwickeln](#lokal-entwickeln)
5. [Daten importieren](#daten-importieren)
6. [Backups](#backups)
7. [Logo austauschen](#logo-austauschen)
8. [Projektstruktur](#projektstruktur)

---

## Stand & Phasen

| Phase | Inhalt | Stand |
|------:|--------|-------|
| 1 | Login (E-Mail-Code / Personalnummer + PIN), Fahrzeuge, Prüfarten, Fristen mit Ampel, Erledigen mit Nachweis, Kolonnen, Mitarbeiter, CSV-Import | ✅ |
| 2 | Tägliche Erinnerungen 06:00 (pg_cron, E-Mail über Resend, Web-Push), Eskalation, ICS-Kalender | offen |
| 3 | Führerscheinkontrolle (nur Admin), Unterweisungen, Fahrerkarte | offen |
| 4 | Schäden mit Fotos, Historie, QR-Code am Fahrzeug | offen |
| 5 | Übergabeprotokoll mit Unterschrift (PDF), Ausstattung & Geräte, Fahrtenbuch (vorbereitet, deaktiviert) | offen |

### Fristenlogik

* **Ampel:** grün > 30 Tage · gelb ≤ 30 Tage · rot = fällig oder überfällig. Bei km/Bh gilt der Vorlauf der Prüfart.
* **Eskalation:** Stufe 1 = Vorlauf erreicht · 2 = ≤ 14 Tage · 3 = Fälligkeitstag · 4 = überfällig (tägliche Erinnerung). **Keine automatische Sperre.** Sperren nur von Hand.
* **Folgetermin:** wird beim Erledigen vorgeschlagen (z. B. HU zum Monatsende, 24 Monate). Maßgeblich bleibt der Prüfbericht, der Vorschlag lässt sich überschreiben.
* **Zuordnung:** Prüfarten gelten automatisch nach Fahrzeugart, zGM und bbH. In der Fahrzeugakte kann jede Prüfart je Fahrzeug abgeschaltet, manuell zugeordnet oder mit eigenem Intervall versehen werden.
* Alle Datumsangaben in Europe/Berlin, Anzeige deutsch (TT.MM.JJJJ).

## Rollen & Rechte

| Rolle | Darf |
|-------|------|
| **Admin** (Haken „Geschäftsführung“ optional) | alles. Einziger Zugriff auf Führerscheindaten (ab Phase 3) |
| **Kolonnenführer** | alle Fahrzeuge und Fristen sehen, Fahrzeuge Kolonnen zuordnen, Kolonnen anlegen |
| **Fahrer** | eigene Fahrzeuge und Fristen sehen |

Die Rechte werden in der Datenbank durchgesetzt (Row Level Security), nicht nur in der Oberfläche.

---

## Einrichtung Schritt für Schritt

Es gibt **zwei** kostenlose Supabase-Projekte:

* `fuhrpark-dev` zum Ausprobieren
* `fuhrpark-prod` für den echten Betrieb

> **Keine Geheimnisse ins Repo.** Lokale Werte stehen in `.env.local` (wird ignoriert), Vorlage ist `.env.example`.
> Der *Publishable Key* ist öffentlich und darf in die App. Der *Secret Key* / *Service Role Key* niemals.

### 1. Werkzeuge (einmalig, macOS)

```bash
brew install node gh supabase/tap/supabase
```

```bash
supabase login
```

### 2. Supabase-Projekte anlegen

1. Auf <https://supabase.com/dashboard> → **New project**.
2. Name `fuhrpark-dev`, Region **Central EU (Frankfurt)**, sicheres Datenbank-Passwort im Passwortmanager speichern.
3. Dasselbe für `fuhrpark-prod`.
4. Die **Project Ref** steht jeweils in der URL (`…/project/<ref>`).

### 3. Datenbank, Funktion und Typen einspielen (erst dev, später prod)

```bash
cd ~/Documents/Claude/fuhrpark-roeckendorf
```

```bash
supabase link --project-ref <DEV-REF>
```

```bash
npm run db:push
```

```bash
npm run fn:deploy
```

```bash
supabase secrets set APP_ORIGINS=https://luckyfreaksl.github.io,http://localhost:5173,http://127.0.0.1:5173
```

```bash
npm run db:types
```

`db:push` legt Tabellen, Rechte und die Prüfarten (HU, SP, UVV, Tacho …) an. `db:types` erzeugt `src/lib/database.types.ts` neu aus der echten Datenbank (nie von Hand ändern – Ergänzungen stehen in `src/lib/datenbank.ts`).

### 4. Anmeldung (Auth) einstellen

Im Dashboard unter **Authentication**:

1. **Sign In / Providers → Email:**
   * aktiviert
   * „Confirm email“ an
   * **„Allow new users to sign up“ aus**: nur der Admin legt Zugänge an
   * *Email OTP Length* 6
   * *Email OTP Expiration* 600 Sekunden
2. **Passwort-Regeln:** Mindestlänge 6, keine weiteren Anforderungen. Die PIN der Fahrer ist technisch ein 6-stelliges Passwort.
3. **URL Configuration:**
   * *Site URL* `https://luckyfreaksl.github.io/fuhrpark-roeckendorf/`
   * *Redirect URLs* zusätzlich `http://localhost:5173/**`
4. **Emails → Templates → Magic Link:** Die App arbeitet mit Codes statt Links, weil Links in der installierten iPhone-App nicht funktionieren. Betreff z. B. `Dein Anmeldecode: {{ .Token }}`, Inhalt:

   ```html
   <h2>Fuhrpark Röckendorf</h2>
   <p>Dein Anmeldecode:</p>
   <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Der Code ist 10 Minuten gültig. Falls Du ihn nicht angefordert hast, ignoriere diese E-Mail.</p>
   ```

5. **E-Mail-Versand:** Der eingebaute Versand von Supabase schickt nur an Mitglieder des Supabase-Teams und nur wenige Mails pro Stunde. Zum Testen reicht das für die eigene Adresse. Für den Betrieb unter **Authentication → Emails → SMTP Settings** Resend eintragen (Phase 2):
   * Host `smtp.resend.com`, Port 465, Benutzer `resend`, Passwort = Resend API Key
   * Absender `fuhrpark@roeckendorf-dienstleistungen.de` (Domain vorher bei Resend per DNS bestätigen)

### 5. Ersten Admin anlegen

Im Dashboard **SQL Editor** ausführen (eigene Daten einsetzen):

```sql
insert into public.mitarbeiter (vorname, nachname, email, rolle, ist_geschaeftsfuehrung)
values ('Vorname', 'Nachname', 'deine.adresse@roeckendorf-dienstleistungen.de', 'admin', true);
```

Danach unter **Authentication → Users → Add user → Create new user** dieselbe E-Mail eintragen. Ein Passwort ist egal, die Anmeldung läuft per Code. Haken bei **Auto Confirm User** setzen. Ein Datenbank-Trigger verknüpft Benutzer und Mitarbeiter automatisch.

Alle weiteren Zugänge vergibst Du in der App unter **Verwaltung → Mitarbeiter → Zugang**:

* **E-Mail-Code** für Büro und Kolonnenführer
* **Personalnummer + PIN** nur für Fahrer ohne E-Mail. Die App erzeugt eine zufällige PIN, zeigt sie einmal an, und Du teilst sie dem Fahrer mit. Admins und Kolonnenführer bekommen aus Sicherheitsgründen keinen PIN-Zugang; das sperrt auch die Datenbank.
* Optional, empfohlen: **Authentication → Attack Protection → CAPTCHA** (Cloudflare Turnstile) gegen das Durchprobieren von PINs. Die App-Anbindung folgt in Phase 2.

### 6. Lokal starten

```bash
cp .env.example .env.local
```

In `.env.local` die URL und den **Publishable Key** des Dev-Projekts eintragen (Dashboard → Project Settings → API Keys). Dann:

```bash
npm ci
```

```bash
npm run dev
```

Die App läuft unter <http://localhost:5173/>.

### 7. GitHub & Veröffentlichung

1. Repo `LuckyFreakSL/fuhrpark-roeckendorf` → **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables:**
   * `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` → **Prod**-Projekt
   * optional `DEV_SUPABASE_URL`, `DEV_SUPABASE_PUBLISHABLE_KEY` → hält das Dev-Projekt wach
3. **Backup einrichten:**
   * Schlüsselpaar lokal erzeugen:
     ```bash
     brew install age && age-keygen -o ~/fuhrpark-backup.key
     ```
   * Den Inhalt von `~/fuhrpark-backup.key` in den Passwortmanager legen, dann die Datei löschen. Dieser **private** Schlüssel kommt nie zu GitHub.
   * Variable `BACKUP_AGE_RECIPIENT` = die ausgegebene Zeile `Public key: age1…` (nur der Teil ab `age1`)
   * Secret `SUPABASE_DB_URL`: Dashboard → Connect → *Session pooler*, mit Passwort
4. Prod-Datenbank einrichten: Schritt 3 mit `<PROD-REF>` wiederholen, dann Schritt 4 und 5 im Prod-Dashboard.
5. Jeder Push auf `main` testet, baut und veröffentlicht automatisch (Workflow **Deploy**).

**Auf dem iPhone installieren:** Seite in Safari öffnen → Teilen → **Zum Home-Bildschirm**.

---

## Lokal entwickeln

| Befehl | Zweck |
|--------|-------|
| `npm run dev` | Entwicklungsserver |
| `npm test` | Tests (Fristberechnung, Ampel, Formulare, CSV-Import) |
| `npm run typecheck` | TypeScript prüfen |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run db:push` | neue Migrationen ins verlinkte Projekt |
| `npm run db:types` | DB-Typen neu erzeugen |
| `npm run fn:deploy` | Edge Functions veröffentlichen |
| `npm run icons` | App-Icons aus dem Logo erzeugen |

Datenbankänderungen nur als neue Datei in `supabase/migrations/`, niemals im Dashboard von Hand.

## Daten importieren

**Verwaltung → Import.** Excel-Tabelle als *CSV UTF-8* speichern und hochladen. Vorlagen gibt es direkt auf der Import-Seite (`public/vorlagen/`).

* **Spalten** werden automatisch erkannt (z. B. „Kennzeichen“, „Fahrgestellnummer“, „EZ“, „Zul. Gesamtgewicht“). Die Zuordnung lässt sich anpassen.
* **Fälligkeiten:** je Prüfart eine Spalte mit dem Kurznamen als Überschrift.
  * `HU`, `SP`, `UVV`, `TACHO`, `SERVICE`
  * `HU` wird je Fahrzeug automatisch zu HU-PKW, HU-LKW, HU-AH usw.
  * Datum als `31.05.2027` oder als Plakette `05/2027`. Plakette bedeutet Monatsende.
* Eine Vorschau zeigt jede Zeile mit Fehlern. Bereits vorhandene Fahrzeuge und Dubletten werden übersprungen.
* **Echte Firmendaten nie ins Repo legen.** Excel und Logo bleiben in `~/Documents/Claude/fuhrpark-roeckendorf-input/`.

## Backups

Der Free-Plan von Supabase hat keine automatischen Backups. Der Workflow **Backup** sichert die Prod-Datenbank deshalb nachts:

* Die Sicherung wird mit **age** für Deinen öffentlichen Schlüssel verschlüsselt und als Actions-Artefakt 30 Tage aufbewahrt. Entschlüsseln kann sie nur, wer den privaten Schlüssel aus dem Passwortmanager hat.
* Enthalten sind alle Fuhrpark-Daten, aber **keine** Anmeldedaten (Auth). Nach einer Wiederherstellung vergibst Du die Zugänge in der App neu.
* Hochgeladene Nachweise (Storage) sind **nicht** enthalten. Die Originale liegen ja beim Prüfer bzw. Büro.

**Backup zurückspielen** (Vorsicht: überschreibt Daten):

Artefakt im Workflow-Lauf **Backup** herunterladen, privaten Schlüssel aus dem Passwortmanager vorübergehend als `~/fuhrpark-backup.key` speichern (danach wieder löschen), dann:

```bash
age -d -i ~/fuhrpark-backup.key fuhrpark-JJJJ-MM-TT.dump.age > fuhrpark.dump
```

```bash
pg_restore --no-owner --no-privileges --clean --if-exists -d "$SUPABASE_DB_URL" fuhrpark.dump
```

Der Workflow **Keepalive** ruft zweimal pro Woche `ping()` auf. So pausiert Supabase die Projekte nicht wegen Inaktivität.

## Logo austauschen

1. Logo als quadratisches SVG oder PNG (mind. 512 px) unter `public/logo.svg` ablegen.
2. In `pwa-assets.config.ts` bei `images` den Pfad auf `public/logo.svg` ändern.
3. `npm run icons` ausführen, committen, pushen.

## Projektstruktur

```text
src/
├── components/          AppShell, UI-Bausteine (Knopf, Eingabe, Dialog, Ampel …)
├── features/
│   ├── auth/            Login (E-Mail-Code, Personalnummer + PIN), Sitzung & Rolle
│   ├── dashboard/       Übersicht für Büro & Kolonnenführer
│   ├── fahrer/          Startseite für Fahrer
│   ├── fahrzeuge/       Liste, Akte, Formular (+ Validierung)
│   ├── fristen/         Ampel je Fahrzeug, geltende Prüfarten
│   ├── pruefungen/      Prüfungen-Tab, Erledigen, Fälligkeit, Zuordnung, Nachweise
│   ├── admin/           Mitarbeiter & Zugänge, Kolonnen, Prüfarten
│   └── import/          CSV-Import
├── lib/                 Supabase-Client, Abfragen, DB-Typen, Labels, Formular-Helfer
└── styles/              Design-Tokens („Werkhof“: Beton, Signalgelb, Barlow)
supabase/
├── migrations/          Schema, Rechte (RLS), Prüfarten-Startdaten
└── functions/
    ├── _shared/         Fristberechnung, Ampel, PIN-Logik (App + Edge Functions, getestet)
    └── mitarbeiter-zugang/   Zugänge anlegen/entziehen (einzige Stelle mit Service-Schlüssel)
```
