'use client';
import { useRef, useState } from 'react';
import { supabase, BUCKET } from '@/lib/supabase';
import { ki } from '@/lib/api';
import { ERLAUBT, MAX_BYTES, endung, groesse, mimeFuer, textAus } from '@/lib/extract';
import { BEISPIEL_NAME, BEISPIEL_TEXT } from '@/lib/beispiel';
import { useDaten } from './Daten';

const SCHRITTE = ['Datei hochladen', 'Inhalt lesen', 'Themen, Karten und Szenarien erstellen', 'Fach zuordnen'];

export default function Upload({ onClose }) {
  const D = useDaten();
  const input = useRef(null);
  const [datei, setDatei] = useState(null);
  const [phase, setPhase] = useState('waehlen'); // waehlen | pruefen | zugross | laeuft | fertig | fehler
  const [schritt, setSchritt] = useState(0);
  const [fehler, setFehler] = useState('');
  const [ergebnis, setErgebnis] = useState(null);

  function waehlen(f) {
    setFehler('');
    if (!f) return;
    if (!ERLAUBT.includes(endung(f.name))) {
      setFehler('Dieses Format geht nicht. Erlaubt sind PDF, PPTX, TXT und MD.');
      return;
    }
    setDatei(f);
    setPhase(f.size > MAX_BYTES ? 'zugross' : 'pruefen');
  }

  function beispiel() {
    waehlen(new File([BEISPIEL_TEXT], BEISPIEL_NAME, { type: 'text/plain' }));
  }

  async function hochladen() {
    setPhase('laeuft');
    setSchritt(0);
    setFehler('');
    const id = crypto.randomUUID();
    const sicher = datei.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
    const pfad = D.user.id + '/' + id + '/' + sicher;
    try {
      const up = await supabase.storage.from(BUCKET).upload(pfad, datei, { contentType: mimeFuer(datei.name), upsert: false });
      if (up.error) throw new Error('Hochladen fehlgeschlagen: ' + up.error.message);
      setSchritt(1);
      let text = null;
      try {
        text = await textAus(datei);
      } catch {
        throw new Error('Die Datei konnte nicht gelesen werden. Ist sie beschädigt?');
      }
      const ins = await supabase.from('dokumente').insert({
        id,
        user_id: D.user.id,
        name: datei.name,
        storage_path: pfad,
        groesse: datei.size,
        mime: mimeFuer(datei.name),
        text,
        status: 'analyse',
      });
      if (ins.error) throw new Error('Dokument konnte nicht gespeichert werden.');
      setSchritt(2);
      const r = await ki('analyse', { docId: id });
      setSchritt(3);
      await D.neuLaden();
      setErgebnis({ docId: id, fachId: r.fachId });
      setPhase('fertig');
    } catch (e) {
      setFehler(e.message);
      setPhase('fehler');
      D.neuLaden();
    }
  }

  const doc = ergebnis && D.doc(ergebnis.docId);

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && phase !== 'laeuft' && onClose()}>
      <div className="box" role="dialog" aria-modal="true" aria-label="Dokument hochladen">
        <div className="row">
          <h2 className="sp">Dokument hochladen</h2>
          {phase !== 'laeuft' && <button className="btn" onClick={onClose}>Schließen</button>}
        </div>

        {phase === 'waehlen' && (
          <>
            <p className="muted">Studyo liest den Inhalt und ordnet ihn automatisch dem passenden Fach zu. Alles Weitere entsteht nur aus deinem Dokument.</p>
            <div
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                waehlen(e.dataTransfer.files[0]);
              }}
            >
              <div>Datei hierher ziehen</div>
              <div className="muted small" style={{ margin: '6px 0 12px' }}>PDF, PPTX, TXT oder MD · bis 50 MB</div>
              <button className="btn p" onClick={() => input.current?.click()}>Datei auswählen</button>
              <input ref={input} type="file" hidden accept=".pdf,.pptx,.txt,.md" onChange={(e) => waehlen(e.target.files[0])} />
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <span className="muted small">Keine Folien zur Hand?</span>
              <button className="btn" onClick={beispiel}>Beispieldokument verwenden</button>
            </div>
            {fehler && <div className="err">{fehler}</div>}
          </>
        )}

        {phase === 'pruefen' && datei && (
          <>
            <p className="muted">Prüfe die Datei. Das Fach erkennt die KI nach dem Hochladen selbst, du kannst es danach ändern.</p>
            <div className="card">
              <div className="lbl">Ausgewählte Datei</div>
              <h3 style={{ margin: '4px 0' }}>{datei.name}</h3>
              <div className="small" style={{ color: 'var(--ok)' }}>{groesse(datei.size)} · Größenprüfung bestanden</div>
            </div>
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn" onClick={() => { setDatei(null); setPhase('waehlen'); }}>Andere Datei wählen</button>
              <span className="sp" />
              <button className="btn p" onClick={hochladen}>Hochladen und auswerten</button>
            </div>
          </>
        )}

        {phase === 'zugross' && datei && (
          <>
            <div className="fb bad" style={{ margin: '12px 0' }}>
              <div className="v">Datei zu groß</div>
              <h2>{datei.name}</h2>
              <div>Die Datei hat {groesse(datei.size)}. Erlaubt sind höchstens 50 MB. Teile die Folien auf oder exportiere sie kleiner.</div>
            </div>
            <button className="btn p" onClick={() => { setDatei(null); setPhase('waehlen'); }}>Andere Datei wählen</button>
          </>
        )}

        {phase === 'laeuft' && (
          <>
            <p className="muted">Claude wertet „{datei?.name}“ aus. Das dauert etwa eine Minute. Lass dieses Fenster offen.</p>
            <div className="steps">
              {SCHRITTE.map((s, i) => (
                <div key={s} className={i < schritt ? 'done' : i === schritt ? 'now' : ''}>
                  {i < schritt ? '✓' : i === schritt ? <span className="spin" /> : '○'} {s}
                </div>
              ))}
            </div>
          </>
        )}

        {phase === 'fertig' && doc && (
          <>
            <div className="fb ok" style={{ margin: '12px 0' }}>
              <div className="v">✓ Upload erfolgreich</div>
              <h2>{doc.titel || doc.name}</h2>
              <div>
                {doc.themen.length} Themen, {doc.themen.length} Lernkarten und {(doc.szenarien || []).length} Szenarien erstellt.
              </div>
            </div>
            <div className="card">
              <div className="lbl">Fach · von der KI erkannt</div>
              <select value={doc.fach_id || ''} onChange={(e) => D.docAendern(doc.id, { fach_id: e.target.value })} style={{ marginTop: 6 }}>
                {D.faecher.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn" onClick={() => { onClose(); D.go('fach', { id: doc.fach_id }); }}>Zum Fach</button>
              <span className="sp" />
              <button className="btn p" onClick={() => { onClose(); D.go('lernen', { id: doc.id }); }}>Lernen starten</button>
            </div>
          </>
        )}

        {phase === 'fehler' && (
          <>
            <div className="err">{fehler}</div>
            <div className="row">
              <button className="btn" onClick={() => { setPhase('waehlen'); setDatei(null); }}>Andere Datei</button>
              <span className="sp" />
              {datei && <button className="btn p" onClick={() => setPhase('pruefen')}>Nochmal versuchen</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
