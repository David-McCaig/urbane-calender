import 'server-only';

import { createClient } from '@/lib/supabase/server';
import {
  getShopInvitations,
  getShopMembers,
} from '@/lib/actions/membership';
import type { MembershipRole, MemberRow } from '@/lib/types/membership';

export async function getMemberRows(
  shopId: string,
  currentRole: MembershipRole,
): Promise<MemberRow[]> {
  const [members, invitations] = await Promise.all([
    getShopMembers(),
    currentRole === 'owner' ? getShopInvitations() : Promise.resolve([]),
  ]);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const memberUserIds = members.map((member) => member.user_id);
  const profileMap = new Map<string, { display_name: string; avatar: string }>();

  if (memberUserIds.length > 0) {
    const { data: profiles } = await supabase
      .from('shop_profiles')
      .select('user_id, display_name, avatar')
      .eq('shop_id', shopId)
      .in('user_id', memberUserIds);
    for (const profile of profiles || []) {
      if (profile.user_id) profileMap.set(profile.user_id, profile);
    }
  }

  return [
    ...members.map((member): MemberRow => {
      const profile = profileMap.get(member.user_id);
      return {
        id: member.id,
        name: profile?.display_name || member.user_id.slice(0, 8),
        email: null,
        role: member.role as MembershipRole,
        status: 'active',
        avatar: profile?.avatar || member.user_id.slice(0, 1).toUpperCase(),
        joinedAt: member.created_at,
        expiresAt: null,
        isCurrentUser: member.user_id === user?.id,
        userId: member.user_id,
        invitationId: null,
      };
    }),
    ...invitations.map((invitation): MemberRow => ({
      id: invitation.id,
      name: invitation.email,
      email: invitation.email,
      role: invitation.role as MembershipRole,
      status: 'pending',
      avatar: invitation.email.charAt(0).toUpperCase(),
      joinedAt: null,
      expiresAt: invitation.expires_at,
      isCurrentUser: false,
      userId: null,
      invitationId: invitation.id,
    })),
  ];
}
