'use client';
import { useState } from 'react';
import { ki } from '@/lib/api';
import { useDaten } from './Daten';
import { Leer, Urteil } from './ui';

export default function Zusammenhaenge({ onUpload }) {
  const D = useDaten();
  const [fach, setFach] = useState('alle');
  const [sel, setSel] = useState(null);
  const [ueben, setUeben] = useState(null); // index der Verbindung
  const [antwort, setAntwort] = useState('');
  const [urteil, setUrteil] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState('');

  const fertig = D.docs.filter((d) => d.status === 'fertig');
  const nodes = [];
  const links = [];
  fertig.forEach((d) => {
    if (fach !== 'alle' && d.fach_id !== fach) return;
    (d.themen || []).forEach((t) => nodes.push({ id: d.id + ':' + t.id, t, d }));
    (d.links || []).forEach((l) => links.push({ a: d.id + ':' + l.von, b: d.id + ':' + l.nach, txt: l.beziehung, cross: false }));
  });
  if (fach === 'alle') (D.einst.cross_links || []).forEach((l) => links.push({ a: l.von, b: l.nach, txt: l.beziehung, cross: true }));
  const nm = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const kanten = links.filter((l) => nm[l.a] && nm[l.b] && l.a !== l.b);
  const fachMitThemen = D.faecher.filter((f) => fertig.some((d) => d.fach_id === f.id));

  async function verknuepfen() {
    setBusy(true);
    setFehler('');
    try {
      const r = await ki('verknuepfen');
      await D.einstSpeichern({ cross_links: r.links });
      if (!r.links.length) setFehler('Die KI hat keine klaren fachübergreifenden Zusammenhänge gefunden.');
    } catch (e) {
      setFehler(e.message);
    }
    setBusy(false);
  }

  async function pruefen(l) {
    if (antwort.trim().length < 5) return setFehler('Schreibe etwas mehr.');
    setBusy(true);
    setFehler('');
    try {
      setUrteil(await ki('zusammenhang', { a: nm[l.a].t.titel, b: nm[l.b].t.titel, beziehung: l.txt, antwort }));
    } catch (e) {
      setFehler(e.message);
    }
    setBusy(false);
  }

  const head = (
    <>
      <h1>Zusammenhänge.</h1>
      <p className="sub">So hängen die Themen deiner Dokumente zusammen. Klicke ein Thema an.</p>
      <div className="row" style={{ marginBottom: 18 }}>
        <button className={'chip' + (fach === 'alle' ? ' sel' : '')} onClick={() => { setFach('alle'); setSel(null); }}>Alle Fächer</button>
        {fachMitThemen.map((f) => (
          <button key={f.id} className={'chip' + (fach === f.id ? ' sel' : '')} onClick={() => { setFach(f.id); setSel(null); }}>{f.name}</button>
        ))}
      </div>
    </>
  );

  if (!nodes.length)
    return (
      <>
        {head}
        <Leer titel="Noch keine Themen" text="Sobald ein Dokument ausgewertet ist, erscheint hier das Themen-Netz.">
          <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
        </Leer>
      </>
    );

  const W = 640;
  const H = 440;
  const R = Math.min(W, H) / 2 - 70;
  const pos = {};
  nodes.forEach((n, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length;
    pos[n.id] = { x: W / 2 + R * Math.cos(a), y: H / 2 + R * Math.sin(a) };
  });
  const auswahl = sel && nm[sel];
  const rel = auswahl ? kanten.filter((l) => l.a === sel || l.b === sel) : [];

  return (
    <>
      {head}
      <div className="two">
        <div className="card scroll">
          <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label="Themen-Netz">
            {kanten.map((l, k) => {
              const a = pos[l.a];
              const b = pos[l.b];
              const hl = sel && (l.a === sel || l.b === sel);
              return <line key={k} className={'edge' + (hl ? ' hl' : '')} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeDasharray={l.cross ? '5 4' : undefined} />;
            })}
            {nodes.map((n) => {
              const p = pos[n.id];
              const lab = n.t.titel.length > 24 ? n.t.titel.slice(0, 23) + '…' : n.t.titel;
              return (
                <g
                  key={n.id}
                  className={'node' + (sel === n.id ? ' sel' : '')}
                  tabIndex={0}
                  role="button"
                  aria-label={n.t.titel}
                  onClick={() => { setSel(n.id); setUeben(null); setUrteil(null); }}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(n.id)}
                >
                  <circle cx={p.x} cy={p.y} r={24} />
                  <text x={p.x} y={p.y + 42} textAnchor="middle">{lab}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="grid">
          {!auswahl ? (
            <div className="card muted">Wähle ein Thema im Netz.</div>
          ) : (
            <div className="card grid">
              <div>
                <div className="lbl">{D.fachName(auswahl.d.fach_id)}</div>
                <h3>{auswahl.t.titel}</h3>
                <div className="muted" style={{ marginTop: 4 }}>{auswahl.t.kurz}</div>
              </div>
              {rel.length ? (
                rel.map((l, k) => {
                  const o = nm[l.a === sel ? l.b : l.a];
                  return (
                    <div key={k} className="src">
                      <b>{o.t.titel}</b> {l.cross && <span className="chip">fachübergreifend</span>}
                      {ueben === k ? (
                        <div className="grid" style={{ marginTop: 8 }}>
                          <label className="small" htmlFor={'zus-' + k}>Erkläre in eigenen Worten, wie „{auswahl.t.titel}“ und „{o.t.titel}“ zusammenhängen.</label>
                          <textarea id={'zus-' + k} value={antwort} onChange={(e) => setAntwort(e.target.value)} />
                          <div className="row">
                            <button className="btn p" disabled={busy} onClick={() => pruefen(l)}>Prüfen lassen</button>
                            <button className="btn" onClick={() => setUeben(null)}>Abbrechen</button>
                            {busy && <span className="spin" />}
                          </div>
                          {urteil && (
                            <>
                              <Urteil r={urteil} />
                              <div className="small"><b>Laut Dokument:</b> {l.txt}</div>
                            </>
                          )}
                        </div>
                      ) : (
                        <>
                          <div>{l.txt}</div>
                          <button className="link" onClick={() => { setUeben(k); setAntwort(''); setUrteil(null); }}>Zusammenhang üben</button>
                        </>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="muted small">Zu diesem Thema hat die KI keine Verbindung gefunden.</div>
              )}
              <button className="btn p" onClick={() => D.go('lernen', { id: auswahl.d.id, i: auswahl.d.themen.indexOf(auswahl.t) })}>Thema lernen</button>
            </div>
          )}
          {fachMitThemen.length > 1 ? (
            <button className="btn" disabled={busy} onClick={verknuepfen}>{busy && ueben == null ? 'Claude verknüpft …' : 'Fachübergreifend verknüpfen'}</button>
          ) : (
            <div className="muted small">Sobald zwei Fächer Dokumente haben, kann die KI sie fachübergreifend verknüpfen.</div>
          )}
          {fehler && <div className="err">{fehler}</div>}
        </div>
      </div>
    </>
  );
}
