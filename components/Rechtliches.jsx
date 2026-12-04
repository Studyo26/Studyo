'use client';
import { BETREIBER as B } from '@/lib/rechtliches';

function Impressum() {
  return (
    <div className="legal">
      <h2>Impressum</h2>
      <p>
        Studyo ist ein nicht-kommerzielles Studierendenprojekt im Rahmen der Lehrveranstaltung {B.lv} an der {B.uni}.
      </p>
      <h3>Medieninhaber und verantwortlich für den Inhalt</h3>
      <p>
        {B.namen}
        <br />
        {B.ort}
        <br />
        E-Mail: {B.email}
      </p>
      <h3>Offenlegung gemäß § 25 Mediengesetz</h3>
      <p>Grundlegende Richtung: Information und Unterstützung beim Lernen im Rahmen eines Studienprojekts. Keine kommerziellen Zwecke.</p>
      <h3>Haftung</h3>
      <p>
        Lerninhalte, Szenarien und Bewertungen werden automatisch von einer KI (Claude von Anthropic) aus den hochgeladenen Dokumenten erstellt.
        Sie können Fehler enthalten. Für Prüfungen gilt immer das Originalmaterial der Lehrveranstaltung.
      </p>
    </div>
  );
}

function Datenschutz() {
  return (
    <div className="legal">
      <h2>Datenschutzerklärung</h2>
      <p className="muted small">Stand: {B.stand}</p>

      <h3>1. Verantwortliche</h3>
      <p>
        {B.namen}, {B.ort}, E-Mail: {B.email}. Studyo ist ein nicht-kommerzielles Studierendenprojekt ({B.lv}, {B.uni}).
      </p>

      <h3>2. Welche Daten wir verarbeiten</h3>
      <ul>
        <li><b>Konto:</b> E-Mail-Adresse, Name, Passwort (nur verschlüsselt gespeichert), Zeitpunkt der Registrierung und Anmeldung.</li>
        <li><b>Dokumente:</b> Dateien, die du hochlädst, und der daraus gelesene Text.</li>
        <li><b>Lerndaten:</b> von der KI erstellte Themen, Lernkarten, Szenarien und Zusammenhänge, dein Lernstand, Prüfungsdatum und Wochenstunden.</li>
        <li><b>Eigene Antworten:</b> Texte, die du in „In eigenen Worten“ oder „Zusammenhang üben“ eingibst, zur Bewertung durch die KI.</li>
        <li><b>Technische Daten:</b> Beim Aufruf der Seite verarbeiten unsere Hosting-Anbieter technisch notwendige Daten wie IP-Adresse und Zeitpunkt in Server-Protokollen.</li>
      </ul>

      <h3>3. Zwecke und Rechtsgrundlagen</h3>
      <ul>
        <li>Bereitstellung der App und deines Kontos: Art. 6 Abs. 1 lit. b DSGVO (Nutzungsvertrag).</li>
        <li>Auswertung deiner Dokumente und Antworten durch die KI: Art. 6 Abs. 1 lit. a DSGVO (deine Einwilligung bei der Registrierung). Du kannst sie jederzeit widerrufen, indem du dein Konto löschst.</li>
        <li>Sicherer Betrieb (Server-Protokolle): Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an Stabilität und Sicherheit).</li>
      </ul>

      <h3>4. Empfänger und Dienstleister</h3>
      <ul>
        <li><b>Supabase</b> (Datenbank, Anmeldung, Dateispeicher): Speicherung in einem Rechenzentrum in der EU.</li>
        <li><b>Vercel</b> (Hosting): Auslieferung der Seite über ein weltweites Netzwerk, Server-Funktionen in Frankfurt.</li>
        <li>
          <b>Anthropic</b> (KI „Claude“, USA): Inhalt deiner Dokumente und Antworten wird zur Auswertung übermittelt. Laut den Geschäftsbedingungen von
          Anthropic werden diese Inhalte nicht zum Training von KI-Modellen verwendet.
        </li>
      </ul>
      <p>
        Bei Übermittlungen in die USA stützen sich die Anbieter auf die Standardvertragsklauseln der EU-Kommission bzw. auf das EU-US Data Privacy
        Framework, soweit sie danach zertifiziert sind.
      </p>

      <h3>5. Speicherdauer</h3>
      <p>
        Wir speichern deine Daten, solange dein Konto besteht. Dokumente und Lerndaten kannst du jederzeit einzeln oder gesamt löschen. Löschst du dein
        Konto, werden alle zugehörigen Daten entfernt. Server-Protokolle löschen die Anbieter nach kurzer Zeit automatisch.
      </p>

      <h3>6. Cookies und lokale Speicherung</h3>
      <p>
        Studyo verwendet nur technisch notwendige Speicherung in deinem Browser: deine Anmeldesitzung und deine Farbeinstellung (hell/dunkel). Es gibt keine
        Werbe- oder Analyse-Cookies und kein Tracking. Schriftarten werden von unserem eigenen Server geladen.
      </p>

      <h3>7. Deine Rechte</h3>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie auf Widerruf
        deiner Einwilligung. Konto und Daten kannst du selbst unter <b>Einstellungen</b> löschen. Für alles andere schreib uns an {B.email}.
      </p>
      <p>
        Du kannst dich außerdem bei der österreichischen Datenschutzbehörde beschweren (Barichgasse 40–42, 1030 Wien, www.dsb.gv.at).
      </p>

      <h3>8. Hinweis zu Inhalten</h3>
      <p>
        Lade nur Dokumente hoch, die du für dein eigenes Lernen verwenden darfst, und keine sensiblen personenbezogenen Daten anderer Personen.
      </p>
    </div>
  );
}

export default function Rechtliches({ art, onClose }) {
  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="box wide" role="dialog" aria-modal="true" aria-label={art === 'impressum' ? 'Impressum' : 'Datenschutzerklärung'}>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={onClose}>Schließen</button>
        </div>
        {art === 'impressum' ? <Impressum /> : <Datenschutz />}
      </div>
    </div>
  );
}

export function RechtsLinks({ onOpen }) {
  return (
    <div className="legal-links">
      <button className="link small" onClick={() => onOpen('datenschutz')}>Datenschutz</button>
      <span className="muted small">·</span>
      <button className="link small" onClick={() => onOpen('impressum')}>Impressum</button>
    </div>
  );
}
