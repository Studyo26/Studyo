'use client';
import { useState } from 'react';
import { useDaten } from './Daten';
import { Leer, gelernt } from './ui';

export function FachKarte({ f }) {
  const D = useDaten();
  const ds = D.docsVon(f.id).filter((d) => d.status === 'fertig');
  const themen = ds.reduce((a, d) => a + (d.themen || []).length, 0);
  return (
    <button className="card fachkarte" onClick={() => D.go('fach', { id: f.id })}>
      <h3>{f.name}</h3>
      <div className="muted small">
        {ds.length ? ds.length + (ds.length === 1 ? ' Dokument' : ' Dokumente') + ' · ' + themen + ' Themen' : 'Noch keine Dokumente'}
      </div>
    </button>
  );
}

export function Faecher({ onUpload }) {
  const D = useDaten();
  const [name, setName] = useState('');
  const [offen, setOffen] = useState(false);
  const [fehler, setFehler] = useState('');

  async function anlegen(e) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (D.faecher.some((f) => f.name.toLowerCase() === n.toLowerCase())) return setFehler('Dieses Fach gibt es schon.');
    try {
      await D.neuesFach(n);
      setName('');
      setOffen(false);
      setFehler('');
    } catch (er) {
      setFehler(er.message);
    }
  }

  return (
    <>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="sp">
          <h1>Deine Fächer.</h1>
          <p className="sub">Dokumente landen automatisch im passenden Fach.</p>
        </div>
        <button className="btn" onClick={() => setOffen(!offen)}>+ Neues Fach</button>
      </div>
      {offen && (
        <form className="card row" style={{ marginBottom: 18 }} onSubmit={anlegen}>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name des Fachs, z. B. Statistik" style={{ maxWidth: 360 }} autoFocus />
          <button className="btn p">Fach anlegen</button>
          <button type="button" className="btn" onClick={() => setOffen(false)}>Abbrechen</button>
          {fehler && <div className="err" style={{ width: '100%' }}>{fehler}</div>}
        </form>
      )}
      {D.faecher.length ? (
        <div className="grid g2">
          {D.faecher.map((f) => (
            <FachKarte key={f.id} f={f} />
          ))}
        </div>
      ) : (
        <Leer titel="Noch keine Fächer" text="Lade ein Dokument hoch, dann legt Studyo das passende Fach automatisch an. Oder lege selbst ein Fach an.">
          <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
        </Leer>
      )}
    </>
  );
}

export function Fach({ id, onUpload }) {
  const D = useDaten();
  const [loeschen, setLoeschen] = useState(null);
  const [fachWeg, setFachWeg] = useState(false);
  const [umbenennen, setUmbenennen] = useState(false);
  const [neuName, setNeuName] = useState('');
  const [fehler, setFehler] = useState('');
  const f = D.faecher.find((x) => x.id === id);
  if (!f) return <Leer titel="Fach nicht gefunden"><button className="btn" onClick={() => D.go('faecher')}>Zu den Fächern</button></Leer>;
  const ds = D.docsVon(f.id);

  return (
    <>
      <button className="back" onClick={() => D.go('faecher')}>← Alle Fächer</button>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="sp">
          {umbenennen ? (
            <form
              className="row"
              style={{ marginBottom: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await D.fachUmbenennen(f.id, neuName);
                  setUmbenennen(false);
                  setFehler('');
                } catch (er) {
                  setFehler(er.message);
                }
              }}
            >
              <input type="text" aria-label="Neuer Name des Fachs" value={neuName} onChange={(e) => setNeuName(e.target.value)} style={{ maxWidth: 420, fontSize: 18 }} autoFocus />
              <button className="btn p">Speichern</button>
              <button type="button" className="btn" onClick={() => { setUmbenennen(false); setFehler(''); }}>Abbrechen</button>
              {fehler && <div className="err" style={{ width: '100%' }}>{fehler}</div>}
            </form>
          ) : (
            <h1>{f.name}</h1>
          )}
          <p className="sub">{ds.length ? 'Wähle ein Dokument zum Lernen oder Anwenden.' : 'In diesem Fach liegt noch nichts.'}</p>
        </div>
        {!umbenennen && !fachWeg && (
          <button className="btn" onClick={() => { setNeuName(f.name); setUmbenennen(true); }}>Umbenennen</button>
        )}
        {!fachWeg ? (
          <button className="btn" onClick={() => setFachWeg(true)}>Fach löschen</button>
        ) : (
          <div className="row confirm">
            <span className="small">{ds.length ? 'Fach mit ' + ds.length + ' Dokumenten löschen?' : 'Fach löschen?'}</span>
            <button className="btn danger" onClick={async () => { await D.fachLoeschen(f.id); D.go('faecher'); }}>Löschen</button>
            <button className="btn" onClick={() => setFachWeg(false)}>Abbrechen</button>
          </div>
        )}
      </div>

      {!ds.length && (
        <Leer titel="Noch keine Dokumente" text="Lade ein Dokument hoch. Wenn es inhaltlich hierher passt, ordnet Studyo es automatisch zu.">
          <button className="btn p" onClick={onUpload}>Dokument hochladen</button>
        </Leer>
      )}

      <div className="grid">
        {ds.map((d) => (
          <div key={d.id} className="card">
            <div className="row">
              <div className="sp" style={{ minWidth: 0 }}>
                <h3>{d.titel || d.name}</h3>
                <div className="muted small">
                  {d.name}
                  {d.status === 'fertig' && ' · ' + d.themen.length + ' Themen · ' + gelernt(d) + ' gelernt · Fach von der KI erkannt'}
                  {d.status === 'analyse' && ' · wird ausgewertet …'}
                  {d.status === 'fehler' && ' · Auswertung fehlgeschlagen'}
                </div>
              </div>
              {d.status === 'fertig' && (
                <>
                  <button className="btn" onClick={() => D.go('dokument', { id: d.id })}>Themen</button>
                  <button className="btn p" onClick={() => D.go('lernen', { id: d.id })}>Lernen</button>
                  <button className="btn" onClick={() => D.go('anwenden', { id: d.id })}>Anwenden</button>
                </>
              )}
              {d.status !== 'fertig' && <button className="btn" onClick={() => D.go('dokument', { id: d.id })}>Öffnen</button>}
            </div>
            <div className="row small" style={{ marginTop: 12 }}>
              <span className="muted">Fach ändern:</span>
              <select value={d.fach_id || ''} onChange={(e) => D.docAendern(d.id, { fach_id: e.target.value })} style={{ maxWidth: 260 }}>
                {D.faecher.map((x) => (
                  <option key={x.id} value={x.id}>{x.name}</option>
                ))}
              </select>
              <span className="sp" />
              {loeschen === d.id ? (
                <span className="row confirm">
                  <span>Dokument löschen?</span>
                  <button className="btn danger" onClick={() => D.docLoeschen(d)}>Löschen</button>
                  <button className="btn" onClick={() => setLoeschen(null)}>Abbrechen</button>
                </span>
              ) : (
                <button className="btn" onClick={() => setLoeschen(d.id)}>Entfernen</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
