import 'server-only';

import { createServiceClient } from '@/lib/supabase/service';

export async function getPendingInvitation(token: string) {
  const { data } = await createServiceClient()
    .from('invitations')
    .select('email, shop:shops(name)')
    .eq('token', token)
    .is('accepted_at', null)
    .gt('expires_at', new Date().toISOString())
    .single();

  return data;
}
