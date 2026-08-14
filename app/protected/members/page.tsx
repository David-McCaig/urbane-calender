import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  resolveActiveShop,
  getCurrentUserRole,
  getShopMembers,
  getShopInvitations,
} from '@/lib/actions/membership';
import { MembersClient } from './members-client';
import {
  canViewMembers,
  type MembershipRole,
  type MemberRow,
} from '@/lib/types/membership';

export default async function MembersPage() {
  let shopId: string | null;
  try {
    shopId = await resolveActiveShop();
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'Not authenticated') {
      redirect('/auth/login');
    }
    throw err; // let network/Supabase errors reach the error.tsx boundary
  }

  if (!shopId) {
    redirect('/onboarding');
  }

  const currentRole = await getCurrentUserRole();
  if (!canViewMembers(currentRole)) {
    redirect('/protected');
  }

  // Get all members and invitations after authorization.
  const [members, invitations] = await Promise.all([
    getShopMembers(),
    currentRole === 'owner' ? getShopInvitations() : Promise.resolve([]),
  ]);

  // Get the current user's ID for the isCurrentUser flag in row assembly
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch profiles for all member user_ids (to get display names)
  const memberUserIds = members.map((m) => m.user_id);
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

  // Build unified rows
  const rows: MemberRow[] = [];

  // Add active members
  for (const member of members) {
    const profile = profileMap.get(member.user_id);
    rows.push({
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
    });
  }

  // Add pending invitations
  for (const inv of invitations) {
    rows.push({
      id: inv.id,
      name: inv.email,
      email: inv.email,
      role: inv.role as MembershipRole,
      status: 'pending',
      avatar: inv.email.charAt(0).toUpperCase(),
      joinedAt: null,
      expiresAt: inv.expires_at,
      isCurrentUser: false,
      userId: null,
      invitationId: inv.id,
    });
  }

  return (
    <MembersClient
      rows={rows}
      currentRole={currentRole}
      shopId={shopId}
    />
  );
}
