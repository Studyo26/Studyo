'use client';
import { useState } from 'react';
import { useDaten } from './Daten';
import { Balken, Leer } from './ui';

function montag(dt) {
  const d = new Date(dt);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0, 0, 0, 0);
  return d;
}
const fmt = (d) => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.';
const TAGE = ['Montag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export default function Lernplan({ onUpload }) {
  const D = useDaten();
  const [fach, setFach] = useState('alle');
  const alle = [];
  D.docs
    .filter((d) => d.status === 'fertig')
    .forEach((d) => (d.themen || []).forEach((t) => alle.push({ t, d })));
  const minuten = alle.reduce((a, x) => a + (x.t.minuten || 45), 0);

  const auswahl = alle.filter((x) => fach === 'alle' || x.d.fach_id === fach);
  const rang = { wiederholen: 0, offen: 1 };
  const todo = auswahl.filter((x) => x.t.status !== 'gelernt').sort((a, b) => rang[a.t.status] - rang[b.t.status]);
  const erledigt = auswahl.filter((x) => x.t.status === 'gelernt');

  const budget = (D.einst.stunden || 2) * 60;
  const wochen = [];
  let akt = { min: 0, items: [] };
  todo.forEach((x) => {
    const m = x.t.minuten || 45;
    if (akt.min > 0 && akt.min + m > budget) {
      wochen.push(akt);
      akt = { min: 0, items: [] };
    }
    akt.items.push(x);
    akt.min += m;
  });
  if (akt.items.length) wochen.push(akt);
  const m0 = montag(new Date());
  const pruefung = D.einst.pruefung ? new Date(D.einst.pruefung) : null;
  const rest = pruefung ? Math.ceil((pruefung - m0) / (7 * 864e5)) : null;

  return (
    <>
      <h1>Dein Lernplan.</h1>
      <p className="sub">
        {alle.length
          ? 'Aus ' + alle.length + ' Themen deiner Dokumente automatisch zusammengestellt · geschätzt ' + (Math.round((minuten / 60) * 10) / 10).toString().replace('.', ',') + ' Stunden.'
          : 'Der Plan füllt sich, sobald du ein Dokument hochlädst.'}
      </p>

      <div className="row" style={{ marginBottom: 18 }}>
        <button className={'chip' + (fach === 'alle' ? ' sel' : '')} onClick={() => setFach('alle')}>Alle</button>
        {D.faecher.map((f) => (
          <button key={f.id} className={'chip' + (fach === f.id ? ' sel' : '')} onClick={() => setFach(f.id)}>{f.name}</button>
        ))}
      </div>

      <div className="grid g2" style={{ marginBottom: D.faecher.length ? 20 : 0 }}>
        {D.faecher.map((f) => {
          const it = alle.filter((x) => x.d.fach_id === f.id);
          const g = it.filter((x) => x.t.status === 'gelernt').length;
          if (!it.length)
            return (
              <div key={f.id} className="empty">
                <h3>{f.name}</h3>
                <div className="muted small">Noch keine Themen</div>
              </div>
            );
          return (
            <div key={f.id} className="card">
              <h3>{f.name}</h3>
              <div className="muted small" style={{ margin: '4px 0 10px' }}>{g} von {it.length} Themen gelernt</div>
              <Balken wert={(g / it.length) * 100} />
            </div>
          );
        })}
      </div>

      {!alle.length ? (
        <Leer titel="Noch keine Themen im Lernplan" text="Lade ein Dokument in ein Fach hoch. Studyo erstellt daraus Themen und deinen Wochenplan.">
          <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
        </Leer>
      ) : (
        <>
          <div className="card row" style={{ marginBottom: 20 }}>
            <div style={{ minWidth: 180 }}>
              <label className="lbl" htmlFor="pruefung">Prüfungsdatum</label>
              <input id="pruefung" type="date" value={D.einst.pruefung || ''} onChange={(e) => D.einstSpeichern({ pruefung: e.target.value || null })} />
            </div>
            <div style={{ minWidth: 160 }}>
              <label className="lbl" htmlFor="stunden">Stunden pro Woche</label>
              <select id="stunden" value={D.einst.stunden} onChange={(e) => D.einstSpeichern({ stunden: Number(e.target.value) })}>
                {[1, 2, 3, 4, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>{n} Stunden</option>
                ))}
              </select>
            </div>
            <div className="sp muted small" style={{ minWidth: 200 }}>
              {rest != null && rest > 0 ? 'Noch ' + rest + ' Wochen bis zur Prüfung.' : rest != null ? 'Das Prüfungsdatum liegt in der Vergangenheit.' : ''}
            </div>
          </div>

          {rest != null && rest > 0 && wochen.length > rest && (
            <div className="err">
              Mit {D.einst.stunden} Stunden pro Woche brauchst du {wochen.length} Wochen, bis zur Prüfung sind es {rest}. Erhöhe das Wochenbudget.
            </div>
          )}

          <div className="grid g2">
            {wochen.map((w, wi) => {
              const s = new Date(m0);
              s.setDate(s.getDate() + wi * 7);
              const e = new Date(s);
              e.setDate(e.getDate() + 6);
              return (
                <div key={wi} className="card week">
                  <h3>Woche {wi + 1} · {fmt(s)}–{fmt(e)}</h3>
                  <div className="muted small" style={{ marginBottom: 6 }}>
                    {w.min} Min. · {w.items.length} {w.items.length === 1 ? 'Lerneinheit' : 'Lerneinheiten'}
                  </div>
                  {w.items.map((x, k) => (
                    <div key={x.d.id + x.t.id} className="item">
                      <input type="checkbox" aria-label={'„' + x.t.titel + '“ als gelernt abhaken'} checked={false} onChange={() => D.themaStatus(x.d, x.t.id, 'gelernt')} />
                      <button className="sp item-txt" onClick={() => D.go('lernen', { id: x.d.id, i: x.d.themen.findIndex((t) => t.id === x.t.id) })}>
                        <div className="b">{x.t.titel}</div>
                        <div className="muted small">
                          {D.fachName(x.d.fach_id)} · {TAGE[k % TAGE.length]} · {x.t.minuten || 45} Min.
                          {x.t.status === 'wiederholen' ? ' · aus Anwenden: noch unsicher' : ''}
                        </div>
                      </button>
                      <span className={'status s-' + x.t.status}>{x.t.status === 'wiederholen' ? 'Wiederholen' : 'Offen'}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {erledigt.length > 0 && (
            <div className="card week" style={{ marginTop: 14 }}>
              <h3>Erledigt</h3>
              {erledigt.map((x) => (
                <div key={x.d.id + x.t.id} className="item">
                  <input type="checkbox" checked aria-label={'„' + x.t.titel + '“ wieder öffnen'} onChange={() => D.themaStatus(x.d, x.t.id, 'offen')} />
                  <div className="sp">
                    {x.t.titel} <span className="muted small">· {D.fachName(x.d.fach_id)}</span>
                  </div>
                  <span className="status s-gelernt">Gelernt</span>
                </div>
              ))}
            </div>
          )}
          {!todo.length && <div className="empty" style={{ marginTop: 14 }}>Alle Themen in dieser Auswahl sind gelernt.</div>}
        </>
      )}
    </>
  );
}
