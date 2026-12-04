import { createClient } from '@supabase/supabase-js';
import {
  promptAnalyse,
  promptSzenarien,
  promptBewertung,
  promptZusammenhang,
  promptVerknuepfen,
} from '@/lib/prompts';

export const runtime = 'nodejs';
export const maxDuration = 300;

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

function antwort(body, status = 200) {
  return Response.json(body, { status });
}

async function claude(content, maxTokens = 6000) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY fehlt. Trage ihn in Vercel unter Settings → Environment Variables ein.');
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content }],
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 401) throw new Error('Der Claude-API-Schlüssel ist ungültig.');
    if (r.status === 429) throw new Error('Zu viele KI-Anfragen gerade. Bitte kurz warten.');
    if (r.status === 400 && /credit/i.test(t)) throw new Error('Das Guthaben der Claude-API ist aufgebraucht.');
    throw new Error('KI-Fehler ' + r.status + ': ' + t.slice(0, 200));
  }
  const j = await r.json();
  return (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
}

function json(t) {
  try {
    return JSON.parse(t);
  } catch {}
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) {
    try {
      return JSON.parse(m[1]);
    } catch {}
  }
  const s = t.indexOf('{');
  const e = t.lastIndexOf('}');
  if (s >= 0 && e > s) return JSON.parse(t.slice(s, e + 1));
  throw new Error('Die KI-Antwort war unvollständig. Bitte erneut auswerten.');
}

async function frage(prompt, pdf, maxTokens) {
  const content = pdf
    ? [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } },
        { type: 'text', text: prompt },
      ]
    : prompt;
  return json(await claude(content, maxTokens));
}

function sauberThemen(a) {
  const themen = Array.isArray(a?.themen) ? a.themen : [];
  return themen
    .filter((t) => t && t.titel)
    .map((t, i) => ({
      id: String(t.id || 't' + (i + 1)),
      titel: String(t.titel),
      kurz: String(t.kurz || ''),
      minuten: Math.max(15, Math.min(120, Number(t.minuten) || 45)),
      quelle: { ort: String(t.quelle?.ort || ''), zitat: String(t.quelle?.zitat || '') },
      karte: {
        frage: String(t.karte?.frage || t.titel),
        antwort: String(t.karte?.antwort || t.kurz || ''),
      },
      status: 'offen',
    }));
}

function sauberSzenarien(r, themen) {
  const ids = themen.map((t) => t.id);
  return (Array.isArray(r?.szenarien) ? r.szenarien : [])
    .filter((s) => s && s.frage && Array.isArray(s.optionen) && s.optionen.length >= 2)
    .slice(0, 3)
    .map((s) => {
      const optionen = s.optionen.slice(0, 2).map((o) => ({
        text: String(o.text || ''),
        gut: o.gut === true,
        titel: String(o.titel || ''),
        feedback: String(o.feedback || ''),
      }));
      if (optionen.filter((o) => o.gut).length !== 1) {
        optionen.forEach((o, i) => (o.gut = i === 0));
      }
      return {
        themaId: ids.includes(s.themaId) ? s.themaId : ids[0],
        lernziel: String(s.lernziel || 'Anwenden'),
        titel: String(s.titel || ''),
        deine_rolle: String(s.deine_rolle || 'Studierende Person'),
        gegenueber: {
          rolle: String(s.gegenueber?.rolle || 'Gesprächspartner'),
          kuerzel: String(s.gegenueber?.kuerzel || 'GP').slice(0, 3),
        },
        frage: String(s.frage),
        optionen,
        quelle: { ort: String(s.quelle?.ort || ''), zitat: String(s.quelle?.zitat || '') },
      };
    });
}

function passendesFach(name, faecher) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  return (
    faecher.find((f) => f.name.toLowerCase() === n) ||
    faecher.find((f) => f.name.toLowerCase().includes(n) || n.includes(f.name.toLowerCase())) ||
    null
  );
}

async function analysieren(sb, user, docId) {
  const { data: doc, error } = await sb.from('dokumente').select('*').eq('id', docId).single();
  if (error || !doc) throw new Error('Dokument nicht gefunden.');
  await sb.from('dokumente').update({ status: 'analyse', fehler: null }).eq('id', docId);

  try {
    let pdf = null;
    let text = doc.text || '';
    const istPdf = (doc.mime || '').includes('pdf') || /\.pdf$/i.test(doc.name);
    if (istPdf && doc.storage_path) {
      const { data: blob, error: dlErr } = await sb.storage.from('dokumente').download(doc.storage_path);
      if (dlErr || !blob) throw new Error('Die Datei konnte nicht aus dem Speicher geladen werden.');
      pdf = Buffer.from(await blob.arrayBuffer()).toString('base64');
      text = '';
    }
    if (!pdf && text.trim().length < 80) throw new Error('Im Dokument wurde zu wenig Text gefunden.');

    const { data: faecher } = await sb.from('faecher').select('id,name');
    const a = await frage(promptAnalyse({ name: doc.name, text, faecher: (faecher || []).map((f) => f.name) }), pdf, 6000);
    const themen = sauberThemen(a);
    if (!themen.length) throw new Error('Die KI hat in diesem Dokument keine Themen gefunden.');

    const sz = await frage(promptSzenarien({ name: doc.name, text, themen }), pdf, 6000);
    const szenarien = sauberSzenarien(sz, themen);

    let fach = passendesFach(a.fach, faecher || []);
    if (!fach) {
      const neu = await sb
        .from('faecher')
        .insert({ name: String(a.fach || 'Allgemein').slice(0, 60), user_id: user.id })
        .select()
        .single();
      if (neu.error) throw new Error('Neues Fach konnte nicht angelegt werden.');
      fach = neu.data;
    }

    const links = (Array.isArray(a.zusammenhaenge) ? a.zusammenhaenge : [])
      .filter((l) => l && l.von && l.nach && l.beziehung)
      .map((l) => ({ von: String(l.von), nach: String(l.nach), beziehung: String(l.beziehung) }));

    const { error: upErr } = await sb
      .from('dokumente')
      .update({
        fach_id: fach.id,
        titel: String(a.titel || doc.name),
        themen,
        links,
        szenarien,
        status: 'fertig',
        fehler: null,
      })
      .eq('id', docId);
    if (upErr) throw new Error('Ergebnis konnte nicht gespeichert werden.');
    return { fachId: fach.id, fachName: fach.name };
  } catch (e) {
    await sb.from('dokumente').update({ status: 'fehler', fehler: String(e.message || e) }).eq('id', docId);
    throw e;
  }
}

export async function POST(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return antwort({ error: 'Supabase ist auf dem Server nicht eingerichtet.' }, 500);

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return antwort({ error: 'Nicht angemeldet.' }, 401);

  const sb = createClient(url, key, {
    global: { headers: { Authorization: 'Bearer ' + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData } = await sb.auth.getUser(token);
  const user = userData?.user;
  if (!user) return antwort({ error: 'Sitzung abgelaufen. Bitte neu anmelden.' }, 401);

  let body = {};
  try {
    body = await req.json();
  } catch {}

  try {
    switch (body.action) {
      case 'analyse':
        return antwort(await analysieren(sb, user, body.docId));
      case 'bewerten': {
        const r = await frage(promptBewertung({ szenario: body.szenario, antwort: String(body.antwort || '').slice(0, 2000) }), null, 800);
        return antwort(normUrteil(r));
      }
      case 'zusammenhang': {
        const r = await frage(
          promptZusammenhang({ a: body.a, b: body.b, beziehung: body.beziehung, antwort: String(body.antwort || '').slice(0, 2000) }),
          null,
          800
        );
        return antwort(normUrteil(r));
      }
      case 'verknuepfen': {
        const { data: docs } = await sb.from('dokumente').select('id,fach_id,themen').eq('status', 'fertig');
        const { data: faecher } = await sb.from('faecher').select('id,name');
        const name = (id) => (faecher || []).find((f) => f.id === id)?.name || '';
        const themen = [];
        (docs || []).forEach((d) =>
          (d.themen || []).forEach((t) => themen.push({ id: d.id + ':' + t.id, fach: name(d.fach_id), titel: t.titel, kurz: t.kurz }))
        );
        const r = await frage(promptVerknuepfen({ themen }), null, 2000);
        const ids = new Set(themen.map((t) => t.id));
        const links = (Array.isArray(r?.links) ? r.links : [])
          .filter((l) => l && ids.has(l.von) && ids.has(l.nach) && l.beziehung)
          .map((l) => ({ von: l.von, nach: l.nach, beziehung: String(l.beziehung) }));
        await sb.from('einstellungen').upsert({ user_id: user.id, cross_links: links });
        return antwort({ links });
      }
      default:
        return antwort({ error: 'Unbekannte Aktion.' }, 400);
    }
  } catch (e) {
    return antwort({ error: String(e.message || e) }, 500);
  }
}

function normUrteil(r) {
  const urteil = ['gut', 'vertretbar', 'riskant'].includes(r?.urteil) ? r.urteil : 'vertretbar';
  return { urteil, titel: String(r?.titel || 'Bewertung'), feedback: String(r?.feedback || '') };
}
