import { createClient } from '@supabase/supabase-js';

/** The project's public URL and publishable key: safe in the page, every table is protected by row level security (supabase/migrations). */
const URL = 'https://lorhlkkcetygqcwkiuyy.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_k9ZDfy5HK7ys-Lu4Dmcplg_BPKj-iPQ';

/** PKCE: the Google sign-in comes back with ?code=..., which doesn't clash with the #/ routes. */
export const supabase = createClient(URL, PUBLISHABLE_KEY, { auth: { flowType: 'pkce' } });
