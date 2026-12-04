'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import Rechtliches, { RechtsLinks } from './Rechtliches';

function fehlerText(e) {
  const m = String(e?.message || e || '');
  if (/invalid login credentials/i.test(m)) return 'E-Mail oder Passwort ist falsch.';
  if (/email not confirmed/i.test(m)) return 'Bitte bestätige zuerst deine E-Mail-Adresse. Den Link findest du in deinem Postfach.';
  if (/already registered|already been registered/i.test(m)) return 'Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.';
  if (/rate limit|too many/i.test(m)) return 'Zu viele Versuche. Warte kurz und probiere es dann noch einmal.';
  if (/password/i.test(m) && /6|8|characters|short/i.test(m)) return 'Das Passwort ist zu kurz. Nimm mindestens 8 Zeichen.';
  return m || 'Das hat nicht geklappt. Bitte noch einmal versuchen.';
}

function Passwort({ id, value, onChange, placeholder }) {
  const [zeigen, setZeigen] = useState(false);
  return (
    <div className="pw">
      <input
        id={id}
        type={zeigen ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={id === 'pw-neu' || id === 'reg-pw' ? 'new-password' : 'current-password'}
        required
      />
      <button type="button" className="pw-toggle" onClick={() => setZeigen(!zeigen)}>
        {zeigen ? 'Verbergen' : 'Anzeigen'}
      </button>
    </div>
  );
}

export default function Auth({ modus: start = 'login' }) {
  const [modus, setModus] = useState(start);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [zustimmung, setZustimmung] = useState(false);
  const [fehler, setFehler] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [recht, setRecht] = useState(null);

  const wechsel = (m) => {
    setModus(m);
    setFehler('');
    setInfo('');
  };

  async function anmelden(e) {
    e.preventDefault();
    setBusy(true);
    setFehler('');
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (error) setFehler(fehlerText(error));
  }

  async function registrieren(e) {
    e.preventDefault();
    if (pw.length < 8) return setFehler('Das Passwort braucht mindestens 8 Zeichen.');
    if (!zustimmung) return setFehler('Bitte stimme der Datenschutzerklärung zu.');
    setBusy(true);
    setFehler('');
    const { data, error } = await supabase.auth.signUp({
      email,
      password: pw,
      options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) return setFehler(fehlerText(error));
    if (!data.session) wechsel('bestaetigen');
  }

  async function erneutSenden() {
    setBusy(true);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) setFehler(fehlerText(error));
    else setInfo('Wir haben die E-Mail noch einmal geschickt.');
  }

  async function zuruecksetzen(e) {
    e.preventDefault();
    setBusy(true);
    setFehler('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setBusy(false);
    if (error) setFehler(fehlerText(error));
    else setInfo('Wenn es ein Konto mit dieser E-Mail gibt, kommt gleich ein Link zum Zurücksetzen.');
  }

  async function neuesPasswort(e) {
    e.preventDefault();
    if (pw.length < 8) return setFehler('Das Passwort braucht mindestens 8 Zeichen.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setFehler(fehlerText(error));
    else {
      setInfo('Passwort geändert. Du bist angemeldet.');
      window.location.hash = '';
      window.location.reload();
    }
  }

  return (
    <div className="auth">
      <div className="auth-side">
        <div className="logo big">studyo</div>
        <h1>Aus Folien wird Verstehen.</h1>
        <p>Lade deine Vorlesungsfolien hoch. Studyo erstellt daraus Lernkarten, Szenarien zum Anwenden und deinen Lernplan.</p>
      </div>
      <div className="auth-main">
        <div className="auth-box">
          {modus === 'login' && (
            <form onSubmit={anmelden} className="grid">
              <div>
                <h2>Anmelden</h2>
                <p className="muted">Willkommen zurück.</p>
              </div>
              <label htmlFor="login-email">E-Mail</label>
              <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              <label htmlFor="login-pw">Passwort</label>
              <Passwort id="login-pw" value={pw} onChange={setPw} />
              {fehler && <div className="err">{fehler}</div>}
              <button className="btn p" disabled={busy}>{busy ? 'Anmelden …' : 'Anmelden'}</button>
              <div className="row">
                <button type="button" className="link" onClick={() => wechsel('vergessen')}>Passwort vergessen?</button>
                <span className="sp" />
                <button type="button" className="link" onClick={() => wechsel('registrieren')}>Konto erstellen</button>
              </div>
            </form>
          )}

          {modus === 'registrieren' && (
            <form onSubmit={registrieren} className="grid">
              <div>
                <h2>Konto erstellen</h2>
                <p className="muted">Kostenlos für dein Studium.</p>
              </div>
              <label htmlFor="reg-name">Name</label>
              <input id="reg-name" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              <label htmlFor="reg-email">E-Mail</label>
              <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              <label htmlFor="reg-pw">Passwort</label>
              <Passwort id="reg-pw" value={pw} onChange={setPw} placeholder="Mindestens 8 Zeichen" />
              <label className="check">
                <input type="checkbox" checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
                <span>
                  Ich habe die{' '}
                  <button type="button" className="link inline" onClick={() => setRecht('datenschutz')}>Datenschutzerklärung</button>{' '}
                  gelesen und stimme zu, dass meine Dokumente und Antworten zur Auswertung an die KI Claude (Anthropic, USA) gesendet werden.
                </span>
              </label>
              {fehler && <div className="err">{fehler}</div>}
              <button className="btn p" disabled={busy}>{busy ? 'Konto wird erstellt …' : 'Konto erstellen'}</button>
              <button type="button" className="link" onClick={() => wechsel('login')}>Ich habe schon ein Konto</button>
            </form>
          )}

          {modus === 'bestaetigen' && (
            <div className="grid">
              <h2>Bestätige deine E-Mail</h2>
              <p>
                Wir haben eine E-Mail an <b>{email}</b> geschickt. Klicke auf den Link darin, dann bist du angemeldet.
              </p>
              <p className="muted small">Keine Mail? Schau im Spam-Ordner nach.</p>
              {info && <div className="ok-box">{info}</div>}
              {fehler && <div className="err">{fehler}</div>}
              <button className="btn" onClick={erneutSenden} disabled={busy}>E-Mail erneut senden</button>
              <button className="link" onClick={() => wechsel('login')}>Zur Anmeldung</button>
            </div>
          )}

          {modus === 'vergessen' && (
            <form onSubmit={zuruecksetzen} className="grid">
              <div>
                <h2>Passwort vergessen</h2>
                <p className="muted">Wir schicken dir einen Link zum Zurücksetzen.</p>
              </div>
              <label htmlFor="fg-email">E-Mail</label>
              <input id="fg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {info && <div className="ok-box">{info}</div>}
              {fehler && <div className="err">{fehler}</div>}
              <button className="btn p" disabled={busy}>Link senden</button>
              <button type="button" className="link" onClick={() => wechsel('login')}>Zur Anmeldung</button>
            </form>
          )}

          {modus === 'neuesPasswort' && (
            <form onSubmit={neuesPasswort} className="grid">
              <h2>Neues Passwort</h2>
              <label htmlFor="pw-neu">Neues Passwort</label>
              <Passwort id="pw-neu" value={pw} onChange={setPw} placeholder="Mindestens 8 Zeichen" />
              {info && <div className="ok-box">{info}</div>}
              {fehler && <div className="err">{fehler}</div>}
              <button className="btn p" disabled={busy}>Passwort speichern</button>
            </form>
          )}
          <div style={{ marginTop: 28 }}>
            <RechtsLinks onOpen={setRecht} />
          </div>
        </div>
      </div>
      {recht && <Rechtliches art={recht} onClose={() => setRecht(null)} />}
    </div>
  );
}
