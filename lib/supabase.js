import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null, wenn die Umgebungsvariablen fehlen; die App zeigt dann einen Hinweis.
export const supabase = url && key ? createClient(url, key) : null;

export const BUCKET = 'dokumente';
