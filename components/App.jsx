'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Auth from './Auth';
import { DatenProvider, useDaten } from './Daten';
import Start from './Start';
import { Faecher, Fach } from './Faecher';
import Dokument from './Dokument';
import Lernen from './Lernen';
import Anwenden from './Anwenden';
import Lernplan from './Lernplan';
import Zusammenhaenge from './Zusammenhaenge';
import Upload from './Upload';
import Einstellungen from './Einstellungen';
import Rechtliches, { RechtsLinks } from './Rechtliches';

export default function App() {
  const [session, setSession] = useState(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s || null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) {
    return (
      <div className="center-msg">
        <div className="card" style={{ maxWidth: 520 }}>
          <h2>Noch nicht eingerichtet</h2>
          <p className="muted">
            Es fehlen die Umgebungsvariablen NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_ANON_KEY. Trage sie in Vercel unter
            Settings → Environment Variables ein und starte ein neues Deployment.
          </p>
        </div>
      </div>
    );
  }
  if (session === undefined) return <div className="center-msg"><span className="spin" /></div>;
  if (recovery) return <Auth modus="neuesPasswort" />;
  if (!session) return <Auth />;
  return (
    <DatenProvider user={session.user}>
      <Shell />
    </DatenProvider>
  );
}

const NAV = [
  ['start', '⌂', 'Start'],
  ['faecher', '▤', 'Fächer'],
  ['zusammenhaenge', '↔', 'Zusammenhänge'],
  ['lernplan', '▦', 'Lernplan'],
];

function Shell() {
  const D = useDaten();
  const [upload, setUpload] = useState(false);
  const [einst, setEinst] = useState(false);
  const [menu, setMenu] = useState(false);
  const [recht, setRecht] = useState(null);
  const v = D.view;
  const aktiv = ['fach', 'dokument', 'lernen', 'anwenden'].includes(v.name) ? 'faecher' : v.name;
  const name = D.user.user_metadata?.name || '';

  async function abmelden() {
    await supabase.auth.signOut();
  }

  let inhalt;
  if (D.laden) inhalt = <div className="center-msg"><span className="spin" /></div>;
  else if (v.name === 'faecher') inhalt = <Faecher onUpload={() => setUpload(true)} />;
  else if (v.name === 'fach') inhalt = <Fach id={v.id} onUpload={() => setUpload(true)} />;
  else if (v.name === 'dokument') inhalt = <Dokument id={v.id} />;
  else if (v.name === 'lernen') inhalt = <Lernen id={v.id} start={v.i || 0} />;
  else if (v.name === 'anwenden') inhalt = <Anwenden id={v.id} key={v.id + (v.k || '')} />;
  else if (v.name === 'lernplan') inhalt = <Lernplan onUpload={() => setUpload(true)} />;
  else if (v.name === 'zusammenhaenge') inhalt = <Zusammenhaenge onUpload={() => setUpload(true)} />;
  else inhalt = <Start onUpload={() => setUpload(true)} />;

  return (
    <div className="app">
      <header className="top">
        <button className="logo" onClick={() => D.go('start')}>studyo</button>
        <span className="sp" />
        <div className="konto">
          <button className="konto-btn" onClick={() => setMenu(!menu)} aria-expanded={menu}>
            <span className="av sm">{(name || D.user.email || '?').slice(0, 1).toUpperCase()}</span>
            <span className="konto-mail">{D.user.email}</span>
          </button>
          {menu && (
            <div className="menu" onMouseLeave={() => setMenu(false)}>
              <div className="menu-head">
                <b>{name || 'Dein Konto'}</b>
                <div className="muted small">{D.user.email}</div>
              </div>
              <button onClick={() => { setMenu(false); setEinst(true); }}>Einstellungen</button>
              <button onClick={abmelden}>Abmelden</button>
            </div>
          )}
        </div>
      </header>
      <div className="body">
        <aside className="side">
          <button className="cta" onClick={() => setUpload(true)}>+ Dokument hochladen</button>
          <div className="lbl side-lbl">Dein Studium</div>
          <nav className="nav" aria-label="Hauptnavigation">
            {NAV.map(([id, ic, label]) => (
              <button key={id} aria-current={aktiv === id ? 'page' : undefined} onClick={() => D.go(id)}>
                <span className="ic">{ic}</span>
                {label}
              </button>
            ))}
          </nav>
          <div className="nav side-foot">
            <button onClick={() => setEinst(true)}><span className="ic">⚙</span>Einstellungen</button>
            <button onClick={abmelden}><span className="ic">⎋</span>Abmelden</button>
            <RechtsLinks onOpen={setRecht} />
          </div>
        </aside>
        <main className="main">
          {D.fehler && (
            <div className="err row">
              <span className="sp">{D.fehler}</span>
              <button className="btn" onClick={() => D.setFehler('')}>Ausblenden</button>
            </div>
          )}
          {inhalt}
        </main>
      </div>
      {upload && <Upload onClose={() => setUpload(false)} />}
      {einst && <Einstellungen onClose={() => setEinst(false)} onRecht={(a) => { setEinst(false); setRecht(a); }} />}
      {recht && <Rechtliches art={recht} onClose={() => setRecht(null)} />}
    </div>
  );
}
