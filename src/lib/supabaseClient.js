import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL      = 'https://oiqiivwtdihnldrupywp.supabase.co';

// ⚠️  Remplace cette valeur par ta clé ANON complète.
// Dashboard Supabase → Project Settings → API → "anon public"
const SUPABASE_ANON_KEY = 'REMPLACE_PAR_TA_CLÉ_ANON_COMPLÈTE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
