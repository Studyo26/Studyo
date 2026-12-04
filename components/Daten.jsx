'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, BUCKET } from '@/lib/supabase';

const Ctx = createContext(null);
export const useDaten = () => useContext(Ctx);

function plusTage(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function DatenProvider({ user, children }) {
  const [faecher, setFaecher] = useState([]);
  const [docs, setDocs] = useState([]);
  const [einst, setEinst] = useState({ pruefung: plusTage(70), stunden: 2, cross_links: [] });
  const [laden, setLaden] = useState(true);
  const [fehler, setFehler] = useState('');
  const [view, setView] = useState({ name: 'start' });

  const neuLaden = useCallback(async () => {
    setFehler('');
    const [f, d, e] = await Promise.all([
      supabase.from('faecher').select('*').order('created_at'),
      supabase.from('dokumente').select('*').order('created_at', { ascending: false }),
      supabase.from('einstellungen').select('*').maybeSingle(),
    ]);
    if (f.error || d.error) {
      setFehler('Daten konnten nicht geladen werden. Ist das Datenbank-Skript in Supabase ausgeführt?');
      setLaden(false);
      return;
    }
    setFaecher(f.data || []);
    setDocs(d.data || []);
    if (e.data) setEinst({ pruefung: e.data.pruefung || plusTage(70), stunden: e.data.stunden || 2, cross_links: e.data.cross_links || [] });
    setLaden(false);
  }, [user.id]);

  useEffect(() => {
    neuLaden();
  }, [neuLaden]);

  // Hash für die Hauptbereiche, damit Zurück im Browser funktioniert
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (['faecher', 'zusammenhaenge', 'lernplan'].includes(h)) setView({ name: h });
    const onHash = () => {
      const x = window.location.hash.slice(1);
      if (['start', 'faecher', 'zusammenhaenge', 'lernplan'].includes(x)) setView({ name: x });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((name, extra = {}) => {
    setView({ name, ...extra });
    if (['start', 'faecher', 'zusammenhaenge', 'lernplan'].includes(name)) {
      try {
        history.pushState(null, '', '#' + name);
      } catch {}
    }
    window.scrollTo(0, 0);
  }, []);

  // Merkt sich, welches Fach zuletzt geöffnet wurde (für "Zuletzt verwendet" auf der Startseite)
  useEffect(() => {
    let fid = null;
    if (view.name === 'fach') fid = view.id;
    else if (['dokument', 'lernen', 'anwenden'].includes(view.name)) fid = docs.find((d) => d.id === view.id)?.fach_id;
    if (!fid) return;
    const jetzt = new Date().toISOString();
    setFaecher((x) => x.map((f) => (f.id === fid ? { ...f, zuletzt_verwendet: jetzt } : f)));
    supabase.from('faecher').update({ zuletzt_verwendet: jetzt }).eq('id', fid).then(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const zuletztVerwendet = (anzahl = 3) => {
    const zeit = (f) => {
      const t = [f.zuletzt_verwendet, f.created_at, ...docs.filter((d) => d.fach_id === f.id).map((d) => d.created_at)]
        .filter(Boolean)
        .map((s) => new Date(s).getTime());
      return t.length ? Math.max(...t) : 0;
    };
    return [...faecher].sort((a, b) => zeit(b) - zeit(a)).slice(0, anzahl);
  };

  const neuesFach = async (name) => {
    const { data, error } = await supabase.from('faecher').insert({ name, user_id: user.id }).select().single();
    if (error) throw new Error('Fach konnte nicht angelegt werden.');
    setFaecher((x) => [...x, data]);
    return data;
  };

  const fachUmbenennen = async (id, name) => {
    const n = String(name || '').trim();
    if (!n) throw new Error('Der Name darf nicht leer sein.');
    if (faecher.some((f) => f.id !== id && f.name.toLowerCase() === n.toLowerCase())) throw new Error('Dieses Fach gibt es schon.');
    const { error } = await supabase.from('faecher').update({ name: n }).eq('id', id);
    if (error) throw new Error('Fach konnte nicht umbenannt werden.');
    setFaecher((x) => x.map((f) => (f.id === id ? { ...f, name: n } : f)));
  };

  const fachLoeschen = async (id) => {
    const betroffen = docs.filter((d) => d.fach_id === id);
    const pfade = betroffen.map((d) => d.storage_path).filter(Boolean);
    if (pfade.length) await supabase.storage.from(BUCKET).remove(pfade);
    await supabase.from('faecher').delete().eq('id', id);
    setFaecher((x) => x.filter((f) => f.id !== id));
    setDocs((x) => x.filter((d) => d.fach_id !== id));
  };

  const docAendern = async (id, patch) => {
    setDocs((x) => x.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    const { error } = await supabase.from('dokumente').update(patch).eq('id', id);
    if (error) setFehler('Änderung konnte nicht gespeichert werden.');
  };

  const docLoeschen = async (doc) => {
    if (doc.storage_path) await supabase.storage.from(BUCKET).remove([doc.storage_path]);
    await supabase.from('dokumente').delete().eq('id', doc.id);
    setDocs((x) => x.filter((d) => d.id !== doc.id));
  };

  const themaStatus = async (doc, themaId, status) => {
    const aktuell = docs.find((d) => d.id === doc.id) || doc;
    const themen = aktuell.themen.map((t) => (t.id === themaId ? { ...t, status } : t));
    await docAendern(doc.id, { themen });
  };

  const einstSpeichern = async (patch) => {
    const neu = { ...einst, ...patch };
    setEinst(neu);
    await supabase.from('einstellungen').upsert({ user_id: user.id, ...neu });
  };

  const allesLoeschen = async () => {
    const pfade = docs.map((d) => d.storage_path).filter(Boolean);
    if (pfade.length) await supabase.storage.from(BUCKET).remove(pfade);
    await supabase.from('dokumente').delete().eq('user_id', user.id);
    await supabase.from('faecher').delete().eq('user_id', user.id);
    await supabase.from('einstellungen').delete().eq('user_id', user.id);
    setLaden(true);
    await neuLaden();
    go('start');
  };

  const kontoLoeschen = async () => {
    const pfade = docs.map((d) => d.storage_path).filter(Boolean);
    if (pfade.length) await supabase.storage.from(BUCKET).remove(pfade);
    const { error } = await supabase.rpc('konto_loeschen');
    if (error) throw new Error('Konto konnte nicht gelöscht werden. Ist das SQL-Update in Supabase ausgeführt?');
    await supabase.auth.signOut();
  };

  const wert = {
    kontoLoeschen,
    zuletztVerwendet,
    user,
    faecher,
    docs,
    einst,
    laden,
    fehler,
    setFehler,
    view,
    go,
    neuLaden,
    neuesFach,
    fachUmbenennen,
    fachLoeschen,
    docAendern,
    docLoeschen,
    themaStatus,
    einstSpeichern,
    allesLoeschen,
    fachName: (id) => faecher.find((f) => f.id === id)?.name || 'Ohne Fach',
    docsVon: (fid) => docs.filter((d) => d.fach_id === fid),
    doc: (id) => docs.find((d) => d.id === id),
  };
  return <Ctx.Provider value={wert}>{children}</Ctx.Provider>;
}
