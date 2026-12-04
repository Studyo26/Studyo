'use client';
import { useEffect, useState } from 'react';
import { supabase, BUCKET } from '@/lib/supabase';
import { ki } from '@/lib/api';
import { useDaten } from './Daten';
import { Leer, Status, gelernt, Balken } from './ui';
import { groesse } from '@/lib/extract';

export default function Dokument({ id }) {
  const D = useDaten();
  const d = D.doc(id);
  const [original, setOriginal] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState('');
  const istPdf = d && ((d.mime || '').includes('pdf') || /\.pdf$/i.test(d.name));

  useEffect(() => {
    if (!original || !d?.storage_path || !istPdf || url) return;
    supabase.storage
      .from(BUCKET)
      .createSignedUrl(d.storage_path, 3600)
      .then(({ data }) => data && setUrl(data.signedUrl));
  }, [original, d, istPdf, url]);

  if (!d) return <Leer titel="Dokument nicht gefunden"><button className="btn" onClick={() => D.go('faecher')}>Zu den Fächern</button></Leer>;

  async function neuAuswerten() {
    setBusy(true);
    setFehler('');
    try {
      await ki('analyse', { docId: d.id });
    } catch (e) {
      setFehler(e.message);
    }
    await D.neuLaden();
    setBusy(false);
  }

  const n = (d.themen || []).length;
  return (
    <>
      <button className="back" onClick={() => (d.fach_id ? D.go('fach', { id: d.fach_id }) : D.go('faecher'))}>← {D.fachName(d.fach_id)}</button>
      <h1>{d.titel || d.name}</h1>
      <p className="sub">
        {d.name} · {D.fachName(d.fach_id)}
        {d.groesse ? ' · ' + groesse(d.groesse) : ''}
      </p>

      {d.status !== 'fertig' && (
        <div className="card grid" style={{ marginBottom: 20 }}>
          {d.status === 'analyse' || busy ? (
            <div className="row"><span className="spin" /> Claude wertet das Dokument gerade aus. Das dauert etwa eine Minute.</div>
          ) : (
            <>
              <div className="err">{d.fehler || 'Die Auswertung ist fehlgeschlagen.'}</div>
              <div><button className="btn p" onClick={neuAuswerten}>Erneut auswerten</button></div>
            </>
          )}
          {fehler && <div className="err">{fehler}</div>}
          {d.status === 'analyse' && !busy && <div><button className="btn" onClick={() => D.neuLaden()}>Aktualisieren</button></div>}
        </div>
      )}

      {d.status === 'fertig' && (
        <div className="two">
          <div className="grid">
            <div className="row">
              <button className="btn p" onClick={() => D.go('lernen', { id: d.id })}>Lernen starten</button>
              <button className="btn" onClick={() => D.go('anwenden', { id: d.id })}>Anwenden</button>
              <span className="sp" />
              <button className="btn" onClick={() => setOriginal(!original)}>{original ? 'Original ausblenden' : 'Original ansehen'}</button>
            </div>
            {original && (
              <div className="card viewer">
                {istPdf ? (
                  url ? <iframe src={url} title={d.name} /> : <div className="row"><span className="spin" /> Lade Datei …</div>
                ) : (
                  <pre className="doctext">{d.text || 'Kein Text gespeichert.'}</pre>
                )}
              </div>
            )}
            <h2 style={{ marginTop: 8 }}>Themenübersicht</h2>
            {(d.themen || []).map((t, i) => (
              <div key={t.id} className="card">
                <div className="row">
                  <span className="lbl">Thema {i + 1}</span>
                  <span className="sp" />
                  <Status s={t.status} />
                </div>
                <h3 style={{ marginTop: 6 }}>{t.titel}</h3>
                <p className="muted" style={{ margin: '4px 0 10px' }}>{t.kurz}</p>
                <div className="row">
                  <span className="chip">{t.minuten} Min.</span>
                  {t.quelle?.ort && <span className="chip">Quelle: {t.quelle.ort}</span>}
                  <span className="sp" />
                  <button className="btn" onClick={() => D.go('lernen', { id: d.id, i })}>Thema öffnen →</button>
                </div>
              </div>
            ))}
          </div>
          <div className="card">
            <h3>Dein Fortschritt</h3>
            <div className="bignum">
              {gelernt(d)} <span>von {n} Themen gelernt</span>
            </div>
            <Balken wert={n ? (gelernt(d) / n) * 100 : 0} />
            <p className="muted small" style={{ marginTop: 12 }}>
              {(d.szenarien || []).length} Szenarien zum Anwenden · alles automatisch aus {d.name} erstellt.
            </p>
            <button className="btn" style={{ marginTop: 6 }} onClick={neuAuswerten} disabled={busy}>
              {busy ? 'Wird ausgewertet …' : 'Neu auswerten'}
            </button>
            {fehler && <div className="err">{fehler}</div>}
          </div>
        </div>
      )}
    </>
  );
}
