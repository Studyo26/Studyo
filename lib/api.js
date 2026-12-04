import { supabase } from './supabase';

// Ruft die serverseitige KI-Route auf. Wirft einen Error mit verständlicher Meldung.
export async function ki(action, body = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('Sitzung abgelaufen. Bitte neu anmelden.');
  let r;
  try {
    r = await fetch('/api/ki', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: JSON.stringify({ action, ...body }),
    });
  } catch {
    throw new Error('Keine Verbindung zum Server.');
  }
  let j = {};
  try {
    j = await r.json();
  } catch {}
  if (!r.ok) throw new Error(j.error || 'Die KI-Anfrage ist fehlgeschlagen (' + r.status + ').');
  return j;
}
