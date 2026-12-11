import { createClient } from '@supabase/supabase-js';

import { environment } from '../../environments/environment';

/** A request that hangs (e.g. WLAN without internet) is cancelled, the app then uses the local data. */
const TIMEOUT_MS = 6000;

export const supabase = createClient(environment.supabaseUrl, environment.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) }),
  },
});
