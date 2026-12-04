'use client';
import { useState } from 'react';
import { useDaten } from './Daten';
import { Balken, Leer, Quelle, Status, gelernt } from './ui';

export function Kopf({ d, modus }) {
  const D = useDaten();
  return (
    <>
      <button className="back" onClick={() => D.go('dokument', { id: d.id })}>← Themenübersicht</button>
      <h1>{d.titel || d.name}</h1>
      <p className="sub" style={{ marginBottom: 14 }}>
        {D.fachName(d.fach_id)} · automatisch aus {d.name} erstellt
      </p>
      <div className="seg" role="group" aria-label="Modus" style={{ marginBottom: 22 }}>
        <button aria-pressed={modus === 'lernen'} onClick={() => D.go('lernen', { id: d.id })}>Lernen</button>
        <button aria-pressed={modus === 'anwenden'} onClick={() => D.go('anwenden', { id: d.id, k: Date.now() })}>Anwenden</button>
      </div>
    </>
  );
}

export default function Lernen({ id, start = 0 }) {
  const D = useDaten();
  const d = D.doc(id);
  const [i, setI] = useState(start);
  const [zeigen, setZeigen] = useState(false);
  if (!d || d.status !== 'fertig') return <Leer titel="Dokument nicht bereit"><button className="btn" onClick={() => D.go('faecher')}>Zu den Fächern</button></Leer>;
  const themen = d.themen || [];
  if (!themen.length) return <Leer titel="Keine Themen" text="Werte das Dokument neu aus." />;
  const idx = Math.min(i, themen.length - 1);
  const t = themen[idx];
  const n = themen.length;
  const g = gelernt(d);
  const springe = (x) => {
    setI(x);
    setZeigen(false);
  };

  return (
    <>
      <Kopf d={d} modus="lernen" />
      <div className="row" style={{ marginBottom: 16 }}>
        {themen.map((x, k) => (
          <button key={x.id} className={'chip' + (k === idx ? ' sel' : '')} onClick={() => springe(k)}>
            {x.titel}
            {x.status === 'gelernt' ? ' ✓' : x.status === 'wiederholen' ? ' ↻' : ''}
          </button>
        ))}
      </div>
      <div className="two">
        <div className="card lernkarte">
          <div className="row">
            <span className="lbl">Thema {idx + 1} / {n}</span>
            <span className="sp" />
            <Status s={t.status} />
          </div>
          <h2 style={{ marginTop: 8 }}>{t.titel}</h2>
          <p className="muted" style={{ margin: '4px 0 16px' }}>{t.kurz}</p>
          <div className="lbl">Frage</div>
          <p className="frage">{t.karte?.frage}</p>
          {zeigen && (
            <>
              <div className="lbl">Antwort</div>
              <p style={{ margin: '4px 0 14px' }}>{t.karte?.antwort}</p>
              <Quelle q={t.quelle} datei={d.name} />
            </>
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn" disabled={idx === 0} onClick={() => springe(idx - 1)}>← Zurück</button>
            <button className="btn p" onClick={() => setZeigen(!zeigen)}>{zeigen ? 'Antwort verbergen' : 'Antwort anzeigen'}</button>
            <button className="btn" disabled={idx === n - 1} onClick={() => springe(idx + 1)}>Weiter →</button>
            <span className="sp" />
            <button className="btn" onClick={() => D.themaStatus(d, t.id, t.status === 'gelernt' ? 'offen' : 'gelernt')}>
              {t.status === 'gelernt' ? 'Gelernt zurücknehmen' : 'Als gelernt markieren'}
            </button>
          </div>
        </div>
        <div className="card">
          <h3>Dein Lernfortschritt</h3>
          <div className="bignum">
            {g} <span>von {n} Themen gelernt</span>
          </div>
          <Balken wert={(g / n) * 100} />
          <p className="muted small" style={{ marginTop: 12 }}>
            Erst verstehen, dann anwenden. Antwort aufdecken zählt nicht als gelernt. Markiere ein Thema erst, wenn du es sicher erklären kannst.
          </p>
        </div>
      </div>
    </>
  );
}
