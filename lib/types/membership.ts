export type MembershipRole = 'owner' | 'manager' | 'mechanic' | 'sales';

export const canEditCalendar = (role: MembershipRole | null) =>
  role === 'owner' || role === 'manager' || role === 'mechanic';

export const canViewMembers = canEditCalendar;

export interface UserShopMembership {
  id: string;
  user_id: string;
  shop_id: string;
  role: MembershipRole;
  created_at: string;
  updated_at: string;
  // Joined from shops table when queried with select('*, shop:shops(*)')
  shop?: {
    id: string;
    name: string;
  };
}

export interface InvitationSummary {
  id: string;
  email: string;
  role: MembershipRole;
  schedulable: boolean;
  expires_at: string;
}

export interface Shop {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

/** Unified row for the members table — combines active members and invitations. */
export interface MemberRow {
  id: string;
  name: string;
  email: string | null;
  role: MembershipRole;
  status: 'active' | 'pending' | 'expired';
  avatar: string;
  joinedAt: string | null;
  expiresAt: string | null;
  isCurrentUser: boolean;
  schedulable: boolean;
  userId: string | null;
  invitationId: string | null;
}
