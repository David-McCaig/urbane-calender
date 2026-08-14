import 'server-only';

import { createClient } from '@/lib/supabase/server';

export async function getCurrentAccountIdentity() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims.email === 'string' ? data.claims.email : '';
  const userId = typeof data?.claims.sub === 'string' ? data.claims.sub : '';
  const { data: profile } = userId
    ? await supabase
        .from('shop_profiles')
        .select('display_name, avatar')
        .eq('user_id', userId)
        .maybeSingle()
    : { data: null };

  return {
    email,
    displayName: profile?.display_name || email.split('@')[0] || 'Account',
    avatar: profile?.avatar || email.charAt(0).toUpperCase(),
  };
}
