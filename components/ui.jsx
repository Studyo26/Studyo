'use client';

export const STATUS_TEXT = { offen: 'Offen', gelernt: 'Gelernt', wiederholen: 'Wiederholen' };

export function Status({ s }) {
  return <span className={'status s-' + (s || 'offen')}>{STATUS_TEXT[s] || 'Offen'}</span>;
}

export function Quelle({ q, datei }) {
  if (!q || (!q.ort && !q.zitat)) return null;
  return (
    <div className="src">
      <span className="chip">Quelle: {datei ? datei + ' · ' : ''}{q.ort || 'Dokument'}</span>
      {q.zitat && <div className="zitat">„{q.zitat}“</div>}
    </div>
  );
}

export function Urteil({ r }) {
  const cls = r.urteil === 'gut' ? 'ok' : r.urteil === 'vertretbar' ? 'warn' : 'bad';
  const txt = { gut: '✓ Gute Entscheidung', vertretbar: '◐ Vertretbar', riskant: '✗ Riskante Entscheidung' }[r.urteil];
  return (
    <div className={'fb ' + cls}>
      <div className="v">{txt}</div>
      <h2>{r.titel}</h2>
      <div>{r.feedback}</div>
    </div>
  );
}

export function Leer({ titel, text, children }) {
  return (
    <div className="empty">
      <h3>{titel}</h3>
      {text && <p className="muted">{text}</p>}
      {children}
    </div>
  );
}

export function Balken({ wert }) {
  return (
    <div className="bar">
      <i style={{ width: Math.max(0, Math.min(100, wert)) + '%' }} />
    </div>
  );
}

export function gelernt(doc) {
  return (doc.themen || []).filter((t) => t.status === 'gelernt').length;
}
