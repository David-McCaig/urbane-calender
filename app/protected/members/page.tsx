import { redirect } from 'next/navigation';
import {
  resolveActiveShop,
  getCurrentUserRole,
} from '@/lib/actions/membership';
import { getMemberRows } from '@/lib/data/members';
import { MembersClient } from './members-client';
import {
  canViewMembers,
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

  const rows = await getMemberRows(shopId, currentRole);

  return (
    <MembersClient
      rows={rows}
      currentRole={currentRole}
      shopId={shopId}
    />
  );
}
