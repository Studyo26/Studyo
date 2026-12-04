'use client';
import { useState } from 'react';
import { ki } from '@/lib/api';
import { useDaten } from './Daten';
import { Kopf } from './Lernen';
import { Balken, Leer, Quelle, Urteil } from './ui';

export default function Anwenden({ id }) {
  const D = useDaten();
  const d = D.doc(id);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState('frage'); // frage | feedback | ende
  const [ergebnisse, setErgebnisse] = useState([]);
  const [letzte, setLetzte] = useState(null);
  const [po, setPo] = useState(50);
  const [q, setQ] = useState(50);
  const [frei, setFrei] = useState('');
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState('');

  if (!d || d.status !== 'fertig') return <Leer titel="Dokument nicht bereit"><button className="btn" onClick={() => D.go('faecher')}>Zu den Fächern</button></Leer>;
  const sz = d.szenarien || [];
  if (!sz.length)
    return (
      <>
        <Kopf d={d} modus="anwenden" />
        <Leer titel="Noch kein Szenario" text="Aus diesem Dokument hat die KI keine passende Entscheidungssituation erzeugt. Nutze den Lernteil oder werte das Dokument neu aus." />
      </>
    );
  const s = sz[i];
  const g = s.gegenueber || { rolle: 'Gesprächspartner', kuerzel: 'GP' };

  function anwenden(r) {
    setLetzte(r);
    setPhase('feedback');
    setErgebnisse((x) => {
      const n = [...x];
      n[i] = r;
      return n;
    });
    const dp = r.urteil === 'gut' ? 20 : r.urteil === 'vertretbar' ? 5 : -20;
    const dq = r.urteil === 'gut' ? 15 : r.urteil === 'vertretbar' ? 5 : -15;
    setPo((x) => Math.max(5, Math.min(100, x + dp)));
    setQ((x) => Math.max(5, Math.min(100, x + dq)));
    if (r.urteil !== 'gut') D.themaStatus(d, s.themaId, 'wiederholen');
  }

  function option(o) {
    anwenden({ antwort: o.text, urteil: o.gut ? 'gut' : 'riskant', titel: o.titel, feedback: o.feedback });
  }

  async function freiBewerten() {
    if (frei.trim().length < 5) return setFehler('Schreibe etwas mehr, damit die KI deine Antwort bewerten kann.');
    setBusy(true);
    setFehler('');
    try {
      const r = await ki('bewerten', { szenario: s, antwort: frei });
      anwenden({ antwort: frei, ...r });
      setFrei('');
    } catch (e) {
      setFehler(e.message);
    }
    setBusy(false);
  }

  function weiter() {
    if (i < sz.length - 1) {
      setI(i + 1);
      setPhase('frage');
      setLetzte(null);
    } else setPhase('ende');
  }

  function nochmal() {
    setI(0);
    setPhase('frage');
    setErgebnisse([]);
    setLetzte(null);
    setPo(50);
    setQ(50);
  }

  if (phase === 'ende') {
    const sicher = ergebnisse.filter((r) => r && r.urteil === 'gut').length;
    return (
      <>
        <Kopf d={d} modus="anwenden" />
        <h2>So lief dein Szenario.</h2>
        <p className="sub" style={{ marginBottom: 14 }}>
          {sicher} von {sz.length} Lernzielen sicher. Nicht sichere Themen stehen jetzt als „Wiederholen“ in deinem Lernplan.
        </p>
        <div className="two">
          <div className="grid">
            {sz.map((x, k) => {
              const r = ergebnisse[k];
              const thema = d.themen.find((t) => t.id === x.themaId);
              return (
                <div key={k} className="card">
                  <div className="row">
                    <span className="lbl">Lernziel {k + 1} · {x.lernziel}</span>
                    <span className="sp" />
                    {!r ? <span className="chip">nicht bearbeitet</span> : r.urteil === 'gut' ? <span className="chip ok">sicher</span> : <span className="chip warn">wackelig</span>}
                  </div>
                  {r && (
                    <>
                      <div style={{ fontWeight: 600, margin: '8px 0 4px' }}>Du: {r.antwort}</div>
                      <div className="muted">{r.titel}</div>
                    </>
                  )}
                  {r && r.urteil !== 'gut' && thema && (
                    <div className="small" style={{ margin: '6px 0', color: 'var(--warn)' }}>Kommt als Wiederholen in den Lernplan: {thema.titel}</div>
                  )}
                  <div style={{ marginTop: 10 }}>
                    <Quelle q={x.quelle} datei={d.name} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card grid">
            <h3>Projekt-Barometer · Endstand</h3>
            <div className="small b">Zufriedenheit {g.rolle}</div>
            <Balken wert={po} />
            <div className="small b">Qualität</div>
            <Balken wert={q} />
            <div className="muted small">Alle Bewertungen stützen sich auf {d.name}.</div>
            <button className="btn p" onClick={() => D.go('lernplan')}>Zum Lernplan</button>
            <button className="btn" onClick={nochmal}>Nochmal spielen</button>
            <button className="btn" onClick={() => D.go('lernen', { id: d.id })}>Zurück zum Lernen</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Kopf d={d} modus="anwenden" />
      <div className="row" style={{ marginBottom: 16 }}>
        {sz.map((x, k) => {
          const r = ergebnisse[k];
          let cls = '';
          let ic = '○';
          if (r) {
            cls = r.urteil === 'gut' ? ' ok' : ' warn';
            ic = r.urteil === 'gut' ? '●' : '◐';
          } else if (k === i) {
            cls = ' cur';
            ic = '◐';
          }
          return (
            <span key={k} className={'chip' + cls}>
              {ic} {x.lernziel}
            </span>
          );
        })}
        <span className="sp" />
        <button className="btn" onClick={() => setPhase('ende')}>Szenario beenden</button>
      </div>
      <div className="two">
        <div className="grid">
          <div className="case">
            <span className="ticket">KI-Szenario aus {d.name}{s.quelle?.ort ? ' · ' + s.quelle.ort : ''}</span>
            <div className="lbl rolle">Deine Rolle · {s.deine_rolle}</div>
            <h2>{s.titel}</h2>
            <div className="po">
              <div className="av">{g.kuerzel}</div>
              <div>
                <div className="small muted">{g.rolle}</div>
                <div>„{s.frage}“</div>
              </div>
            </div>
          </div>

          {phase === 'frage' && (
            <>
              {s.optionen.map((o, k) => (
                <button key={k} className="opt" onClick={() => option(o)}>
                  <b>{'AB'[k]}</b>
                  <span>„{o.text}“</span>
                </button>
              ))}
              <div className="card">
                <label className="lbl" htmlFor="frei">Oder in eigenen Worten</label>
                <textarea id="frei" value={frei} onChange={(e) => setFrei(e.target.value)} placeholder="Wie würdest du reagieren?" />
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn" onClick={freiBewerten} disabled={busy}>Antwort bewerten lassen</button>
                  {busy && (
                    <>
                      <span className="spin" />
                      <span className="muted small">Claude prüft deine Antwort anhand der Folie …</span>
                    </>
                  )}
                </div>
                {fehler && <div className="err">{fehler}</div>}
              </div>
            </>
          )}

          {phase === 'feedback' && letzte && (
            <>
              <div className="card">
                <div className="lbl">Deine Entscheidung</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{letzte.antwort}</div>
              </div>
              <Urteil r={letzte} />
              <Quelle q={s.quelle} datei={d.name} />
              <div className="row">
                <button className="btn" onClick={() => { setPhase('frage'); setLetzte(null); }}>Anders entscheiden</button>
                <button className="btn p" onClick={weiter}>{i < sz.length - 1 ? 'Weiter zum nächsten Lernziel' : 'Zur Auswertung'}</button>
              </div>
            </>
          )}
        </div>
        <div className="card grid">
          <h3>Projekt-Barometer</h3>
          <div className="small b">Zufriedenheit {g.rolle}</div>
          <Balken wert={po} />
          <div className="small b">Qualität</div>
          <Balken wert={q} />
        </div>
      </div>
    </>
  );
}
