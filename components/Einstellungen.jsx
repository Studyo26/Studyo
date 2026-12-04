'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useDaten } from './Daten';
import { RechtsLinks } from './Rechtliches';

export default function Einstellungen({ onClose, onRecht }) {
  const D = useDaten();
  const [name, setName] = useState(D.user.user_metadata?.name || '');
  const [pw, setPw] = useState('');
  const [info, setInfo] = useState('');
  const [fehler, setFehler] = useState('');
  const [loeschen, setLoeschen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [kontoWeg, setKontoWeg] = useState(false);
  const [bestaetigung, setBestaetigung] = useState('');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('studyo-theme') || 'system';
    } catch {
      return 'system';
    }
  });

  function themeSetzen(t) {
    setTheme(t);
    try {
      localStorage.setItem('studyo-theme', t);
    } catch {}
    if (t === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  async function nameSpeichern(e) {
    e.preventDefault();
    setFehler('');
    const { error } = await supabase.auth.updateUser({ data: { name: name.trim() } });
    if (error) setFehler('Name konnte nicht gespeichert werden.');
    else setInfo('Name gespeichert.');
  }

  async function pwSpeichern(e) {
    e.preventDefault();
    setFehler('');
    if (pw.length < 8) return setFehler('Das Passwort braucht mindestens 8 Zeichen.');
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) setFehler('Passwort konnte nicht geändert werden: ' + error.message);
    else {
      setPw('');
      setInfo('Passwort geändert.');
    }
  }

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="box" role="dialog" aria-modal="true" aria-label="Einstellungen">
        <div className="row">
          <h2 className="sp">Einstellungen</h2>
          <button className="btn" onClick={onClose}>Schließen</button>
        </div>

        <form className="grid section" onSubmit={nameSpeichern}>
          <h3>Profil</h3>
          <label htmlFor="e-name">Name</label>
          <input id="e-name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="muted small">E-Mail: {D.user.email}</div>
          <div><button className="btn">Name speichern</button></div>
        </form>

        <form className="grid section" onSubmit={pwSpeichern}>
          <h3>Passwort ändern</h3>
          <label htmlFor="e-pw">Neues Passwort</label>
          <input id="e-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="Mindestens 8 Zeichen" />
          <div><button className="btn">Passwort speichern</button></div>
        </form>

        <div className="grid section">
          <h3>Darstellung</h3>
          <div className="seg" role="group" aria-label="Farbschema">
            {[['system', 'System'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => (
              <button key={k} aria-pressed={theme === k} onClick={() => themeSetzen(k)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="grid section">
          <h3>Daten</h3>
          <p className="muted small">Löscht alle deine Dokumente, Fächer, Lernstände und den Lernplan. Dein Konto bleibt bestehen.</p>
          {!loeschen ? (
            <div><button className="btn danger-o" onClick={() => setLoeschen(true)}>Alle meine Daten löschen</button></div>
          ) : (
            <div className="row confirm">
              <span className="small">Wirklich alles löschen? Das lässt sich nicht rückgängig machen.</span>
              <button
                className="btn danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await D.allesLoeschen();
                  setBusy(false);
                  onClose();
                }}
              >
                Ja, löschen
              </button>
              <button className="btn" onClick={() => setLoeschen(false)}>Abbrechen</button>
            </div>
          )}
        </div>

        <div className="grid section">
          <h3>Konto löschen</h3>
          <p className="muted small">
            Löscht dein Konto mit allen Dokumenten, Fächern und Lernständen endgültig. Danach kannst du dich mit dieser E-Mail neu registrieren.
          </p>
          {!kontoWeg ? (
            <div><button className="btn danger-o" onClick={() => setKontoWeg(true)}>Konto löschen …</button></div>
          ) : (
            <div className="grid confirm" style={{ padding: 12 }}>
              <label htmlFor="e-weg" className="small">Tippe LÖSCHEN zur Bestätigung</label>
              <input id="e-weg" type="text" value={bestaetigung} onChange={(e) => setBestaetigung(e.target.value)} autoComplete="off" />
              <div className="row">
                <button
                  className="btn danger"
                  disabled={busy || bestaetigung.trim().toUpperCase() !== 'LÖSCHEN'}
                  onClick={async () => {
                    setBusy(true);
                    setFehler('');
                    try {
                      await D.kontoLoeschen();
                    } catch (e) {
                      setFehler(e.message);
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? 'Wird gelöscht …' : 'Konto endgültig löschen'}
                </button>
                <button className="btn" onClick={() => { setKontoWeg(false); setBestaetigung(''); }}>Abbrechen</button>
              </div>
            </div>
          )}
        </div>

        {info && <div className="ok-box">{info}</div>}
        {fehler && <div className="err">{fehler}</div>}

        <div className="section">
          <RechtsLinks onOpen={onRecht} />
        </div>
      </div>
    </div>
  );
}
