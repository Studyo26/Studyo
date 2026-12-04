'use client';
import { useDaten } from './Daten';
import { FachKarte } from './Faecher';

export default function Start({ onUpload }) {
  const D = useDaten();
  const name = D.user.user_metadata?.name;
  const fertig = D.docs.filter((d) => d.status === 'fertig');
  const offen = [];
  fertig.forEach((d) => (d.themen || []).forEach((t) => t.status === 'wiederholen' && offen.push({ d, t })));
  const laufend = D.docs.filter((d) => d.status === 'analyse');

  return (
    <>
      <h1>{name ? 'Hallo ' + name.split(' ')[0] + '.' : 'Dein Lernraum.'}</h1>
      <p className="sub">Lernen durch Szenarien statt Prompten: Du entscheidest, Studyo belegt es mit deinen Folien.</p>

      <div className="card row hero-card">
        <div className="sp">
          <h2>Deine Vorlesungsfolien</h2>
          <div className="muted">PDF, PPTX oder Text bis 50 MB. Studyo erkennt das Fach selbst und erstellt Lernstoff, Szenarien und deinen Lernplan.</div>
        </div>
        <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
      </div>

      {laufend.length > 0 && (
        <div className="card row" style={{ marginBottom: 20 }}>
          <span className="spin" />
          <span className="sp">{laufend.length === 1 ? '1 Dokument wird' : laufend.length + ' Dokumente werden'} gerade ausgewertet.</span>
          <button className="btn" onClick={() => D.neuLaden()}>Aktualisieren</button>
        </div>
      )}

      {offen.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3>Zum Wiederholen</h3>
          <p className="muted small">Diese Themen waren beim Anwenden noch unsicher.</p>
          <div className="row" style={{ marginTop: 10 }}>
            {offen.slice(0, 6).map(({ d, t }) => (
              <button key={d.id + t.id} className="chip warn" onClick={() => D.go('lernen', { id: d.id, i: d.themen.indexOf(t) })}>
                ↻ {t.titel}
              </button>
            ))}
          </div>
        </div>
      )}

      <h2>Deine Fächer</h2>
      {D.faecher.length ? (
        <>
          <p className="sub" style={{ marginBottom: 14 }}>Wähle ein Fach, um zu lernen oder anzuwenden.</p>
          <div className="grid g2">
            {D.faecher.map((f) => (
              <FachKarte key={f.id} f={f} />
            ))}
          </div>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 10 }}>
          <h3>Noch keine Fächer</h3>
          <p className="muted">Lade dein erstes Dokument hoch. Studyo erkennt das Fach und legt es automatisch an.</p>
          <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
        </div>
      )}
    </>
  );
}
