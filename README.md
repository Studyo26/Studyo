# Studyo

Lern-Web-App: Vorlesungsfolien hochladen, die KI (Claude) erkennt das Fach und erstellt daraus Themen, Lernkarten, Rollenspiel-Szenarien zum Anwenden, ein Themen-Netz und einen Lernplan.

**Technik:** Next.js (Frontend und Server) · Supabase (Anmeldung, Datenbank, Datei-Speicher) · Claude-API (KI-Auswertung) · Hosting auf Vercel.

## Funktionen

- **Konto:** Registrierung mit E-Mail-Bestätigung, Anmelden, Passwort vergessen, Abmelden, Einstellungen (Name, Passwort, hell/dunkel, Daten löschen)
- **Upload:** PDF, PPTX, TXT oder MD bis 50 MB, mit Fehlermeldung „Datei zu groß“ und einem Beispieldokument zum Ausprobieren
- **Fach automatisch:** Die KI ordnet jedes Dokument dem passenden Fach zu oder legt ein neues an. Das Fach lässt sich danach ändern.
- **Fächer:** Übersicht, neues Fach anlegen, Fach löschen
- **Dokumente:** Dokumentliste, Original ansehen, neu auswerten, entfernen
- **Lernen:** Lernkarten pro Thema, mit Quelle (Seite und Zitat), „Als gelernt markieren“
- **Anwenden:** Szenarien mit Lernziel-Leiste und Gegenüber
  - zwei Antwortmöglichkeiten, dazu eine eigene Antwort, die die KI in drei Stufen bewertet
  - Feedback in Grün, Gelb oder Rot, mit Quelle
  - Projekt-Barometer, „Szenario beenden“ und Auswertung
  - Unsichere Themen kommen als „Wiederholen“ in den Lernplan.
- **Lernplan:** Fach-Filter, Fortschritt je Fach, Prüfungsdatum, Wochenstunden, Wochenliste zum Abhaken
- **Zusammenhänge:** Themen-Netz, „Zusammenhang üben“ (die KI bewertet deine Erklärung), fachübergreifend verknüpfen

## Einrichtung (einmalig, ca. 20 Minuten)

### 1. Supabase

1. Auf [supabase.com](https://supabase.com) ein neues Projekt anlegen. Region am besten Frankfurt, das Datenbank-Passwort gut aufheben.
2. Links **SQL Editor → New query** öffnen, den Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und **Run** klicken.
3. **Project Settings → API** öffnen und zwei Werte notieren:
   - **Project URL**, z. B. `https://abcd.supabase.co`
   - **anon public key** oder **publishable key**
4. **Authentication → Sign In / Providers → Email** öffnen. „Confirm email“ bleibt an.

### 2. Claude-API

1. Auf [platform.claude.com](https://platform.claude.com) ein Konto anlegen und unter **Billing** ein kleines Guthaben aufladen, etwa 5 $ reichen lange.
2. Unter **API Keys** einen Schlüssel erstellen und kopieren. Der Schlüssel ist geheim und kommt nie ins Repo.

### 3. Vercel

1. Auf [vercel.com](https://vercel.com) mit GitHub anmelden, dann **Add New → Project** und dieses Repository importieren.
2. Vor dem Deploy unter **Environment Variables** drei Einträge anlegen:

   | Name | Wert |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL aus Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon oder publishable key aus Supabase |
   | `ANTHROPIC_API_KEY` | Claude-API-Schlüssel |

3. **Deploy** klicken. Danach ist die App unter `https://<name>.vercel.app` erreichbar.

### 4. Supabase mit der Vercel-Adresse verbinden

In Supabase unter **Authentication → URL Configuration** eintragen:

- **Site URL:** `https://<name>.vercel.app`
- **Redirect URLs:** `https://<name>.vercel.app/**`

Sonst führen die Links in den Bestätigungs-Mails ins Leere.

### 5. Impressum und Datenschutz ausfüllen

In [`lib/rechtliches.js`](lib/rechtliches.js) die Platzhalter durch eure Namen, die Kontakt-E-Mail, die Uni und die Lehrveranstaltung ersetzen. Die Texte erscheinen unter „Datenschutz“ und „Impressum“ in der App.

## Lokal entwickeln (optional)

```bash
npm install
cp .env.example .env.local   # Werte eintragen
npm run dev                  # http://localhost:3000
```

Für lokale Tests zusätzlich `http://localhost:3000/**` bei den Redirect URLs in Supabase eintragen.

## Gut zu wissen

- **Kosten:** Supabase (Free) und Vercel (Hobby) sind gratis. Die Claude-API kostet mit Claude Haiku 5.5 grob einen halben Cent pro ausgewertetem Dokument. Das Modell lässt sich mit der Variable `ANTHROPIC_MODEL` ändern.
- **Pausierung:** Supabase pausiert Free-Projekte nach etwa 7 Tagen ohne Nutzung. Im Supabase-Dashboard lassen sie sich mit einem Klick wieder starten, also vor Vorführungen prüfen.
- **E-Mail-Limit:** Supabase verschickt im Free-Plan nur wenige Mails pro Stunde. Bei vielen Registrierungen kurz hintereinander kann die Bestätigungs-Mail verzögert ankommen.
- **PDF-Grenzen:** Die KI liest PDFs direkt, bis etwa 100 Seiten. Gescannte PDFs ohne Text gehen oft schlechter. PPTX, TXT und MD werden im Browser gelesen und als Text gesendet.
- **Datenschutz:** Jede Person sieht nur ihre eigenen Daten, das regeln die Row Level Security Policies in `schema.sql`.

## Aufbau

```
app/
  layout.jsx, page.jsx, globals.css
  api/ki/route.js        Server: Claude-API (Analyse, Bewertung, Verknüpfung)
components/
  App.jsx                Anmeldung prüfen, Kopfzeile, Seitenleiste, Navigation
  Auth.jsx               Login, Registrierung, E-Mail-Bestätigung, Passwort
  Daten.jsx              Laden und Speichern in Supabase
  Start, Faecher, Dokument, Upload, Lernen, Anwenden, Lernplan, Zusammenhaenge, Einstellungen
lib/
  prompts.js             KI-Anweisungen
  extract.js             Text aus PPTX/TXT lesen
supabase/schema.sql      Tabellen, Rechte, Speicher
```
