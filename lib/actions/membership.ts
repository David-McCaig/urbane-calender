'use server';

import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { randomBytes } from 'crypto';
import { Resend } from 'resend';
import { getSiteUrl } from '@/lib/site-url';
import type { MembershipRole, UserShopMembership, Invitation, Shop } from '@/lib/types/membership';

// --- Helpers ---

async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Not authenticated');
  }
  return { supabase, user };
}

/**
 * Get the current active shop ID from the user's session metadata.
 * This reads the value that RLS also uses, so it's always consistent.
 */
export async function getCurrentShopId(): Promise<string | null> {
  try {
    const { user } = await getCurrentUser();
    return user.user_metadata?.active_shop_id ?? null;
  } catch {
    return null;
  }
}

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

/**
 * Resolve the active shop for the current user.
 *
 * 1. Tries user_metadata.active_shop_id first (set by switchActiveShop, onboarding, etc.)
 * 2. Falls back to the user's first membership (ordered by created_at)
 * 3. Persists the resolved shop ID to user_metadata so subsequent requests are fast
 *
 * Returns the shop ID, or null if the user has no memberships.
 * Throws if the user is not authenticated — callers should catch and redirect to /auth/login.
 */
export async function resolveActiveShop(): Promise<string | null> {
  const { supabase, user } = await getCurrentUser();

  // Try metadata first
  let shopId = user.user_metadata?.active_shop_id as string | undefined;

  if (!shopId) {
    // Fall back to the user's first membership
    const { data: memberships } = await supabase
      .from('user_shop_memberships')
      .select('shop_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1);

    if (memberships && memberships.length > 0) {
      shopId = memberships[0].shop_id;
      // Persist so subsequent requests don't need the fallback query
      await supabase.auth.updateUser({
        data: { active_shop_id: shopId },
      });
    }
  }

  return shopId ?? null;
}

// --- Shop Management ---

/**
 * Create a new shop and make the current user its owner.
 * Called after sign-up when the user provides a shop name.
 */
export async function createShopAndMembership(shopName: string): Promise<Shop> {
  const { user } = await getCurrentUser();
  const serviceClient = createServiceClient();

  // Create the shop (service client bypasses RLS)
  const { data: shop, error: shopError } = await serviceClient
    .from('shops')
    .insert({ name: shopName })
    .select()
    .single();

  if (shopError) {
    throw new Error(`Failed to create shop: ${shopError.message}`);
  }

  // Create owner membership (service client bypasses RLS)
  const { error: memberError } = await serviceClient
    .from('user_shop_memberships')
    .insert({
      user_id: user.id,
      shop_id: shop.id,
      role: 'owner',
    });

  if (memberError) {
    // Attempt cleanup: delete the shop we just created
    await serviceClient.from('shops').delete().eq('id', shop.id);
    throw new Error(`Failed to create membership: ${memberError.message}`);
  }

  const displayName = user.user_metadata?.display_name
    || (user.email ? user.email.split('@')[0] : 'Shop Owner');
  const avatar = displayName.charAt(0).toUpperCase();
  const { data: profile, error: profileError } = await serviceClient
    .from('shop_profiles')
    .insert({
      shop_id: shop.id,
      user_id: user.id,
      display_name: displayName,
      avatar,
    })
    .select('id')
    .single();

  if (profileError) {
    await serviceClient.from('shops').delete().eq('id', shop.id);
    throw new Error(`Failed to create profile: ${profileError.message}`);
  }

  // Shop owners remain schedulable by default, matching existing onboarding.
  const { error: mechanicError } = await serviceClient.from('mechanics').insert({
    shop_id: shop.id,
    profile_id: profile.id,
    specialty: 'Shop Owner',
    is_active: true,
  });

  if (mechanicError) {
    console.error('Failed to auto-create mechanic record:', mechanicError);
  }

  // Set active shop in user_metadata so RLS picks it up on subsequent requests
  const supabase = await createClient();
  const { error: updateError } = await supabase.auth.updateUser({
    data: { active_shop_id: shop.id },
  });

  if (updateError) {
    throw new Error(`Failed to set active shop: ${updateError.message}`);
  }

  // Signal to the onboarding page that we're mid-flow — don't redirect
  const cookieStore = await cookies();
  cookieStore.set('onboarding_lightspeed_pending', shop.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30,
  });

  return shop;
}

/**
 * Switch the active shop for the current user.
 * Validates membership before switching.
 */
export async function switchActiveShop(shopId: string): Promise<void> {
  const { supabase, user } = await getCurrentUser();

  // Verify the user has a membership for this shop
  const { data: membership, error: membershipError } = await supabase
    .from('user_shop_memberships')
    .select('id')
    .eq('user_id', user.id)
    .eq('shop_id', shopId)
    .single();

  if (membershipError || !membership) {
    throw new Error('You are not a member of this shop');
  }

  // Update user_metadata with new active shop
  const { error: updateError } = await supabase.auth.updateUser({
    data: { active_shop_id: shopId },
  });

  if (updateError) {
    throw new Error(`Failed to switch shop: ${updateError.message}`);
  }

  revalidatePath('/', 'layout');
}

/**
 * Get the current user's role in their active shop.
 */
export async function getCurrentUserRole(): Promise<MembershipRole | null> {
  try {
    const { supabase, user } = await getCurrentUser();
    const shopId = user.user_metadata?.active_shop_id;
    if (!shopId) return null;

    const { data, error } = await supabase
      .from('user_shop_memberships')
      .select('role')
      .eq('user_id', user.id)
      .eq('shop_id', shopId)
      .single();

    if (error || !data) return null;
    return data.role as MembershipRole;
  } catch {
    return null;
  }
}

// --- Membership Management ---

/**
 * Get all members of the active shop.
 */
export async function getShopMembers(): Promise<UserShopMembership[]> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) return [];

  const { data, error } = await supabase
    .from('user_shop_memberships')
    .select('*')
    .eq('shop_id', shopId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch members: ${error.message}`);
  }

  return data as UserShopMembership[];
}

/**
 * Update a member's role (owner only). Prevents demoting the last owner.
 */
export async function updateMemberRole(
  userId: string,
  role: MembershipRole
): Promise<void> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) throw new Error('No active shop');

  // Verify current user is owner
  const callerRole = await getCurrentUserRole();
  if (callerRole !== 'owner') {
    throw new Error('Only the shop owner can change member roles');
  }

  // If changing away from owner, ensure this isn't the last owner
  if (role !== 'owner') {
    const { count, error: countError } = await supabase
      .from('user_shop_memberships')
      .select('*', { count: 'exact', head: true })
      .eq('shop_id', shopId)
      .eq('role', 'owner');

    if (!countError && count === 1) {
      // Check if the target user is the sole owner
      const { data: target } = await supabase
        .from('user_shop_memberships')
        .select('role')
        .eq('shop_id', shopId)
        .eq('user_id', userId)
        .single();

      if (target?.role === 'owner') {
        throw new Error('Cannot change the role of the last owner. Transfer ownership first.');
      }
    }
  }

  if (role === 'mechanic') {
    const { data: profile, error: profileError } = await supabase
      .from('shop_profiles')
      .select('id, display_name, avatar')
      .eq('shop_id', shopId)
      .eq('user_id', userId)
      .single();

    if (profileError) {
      throw new Error(`Failed to find member profile: ${profileError.message}`);
    }

    const { data: existingMechanic, error: mechanicLookupError } = await supabase
      .from('mechanics')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();

    if (mechanicLookupError) {
      throw new Error(`Failed to check mechanic: ${mechanicLookupError.message}`);
    }

    if (!existingMechanic) {
      const { error: mechanicError } = await supabase.from('mechanics').insert({
        shop_id: shopId,
        profile_id: profile.id,
        specialty: 'Mechanic',
        is_active: true,
      });

      if (mechanicError) {
        throw new Error(`Failed to create mechanic: ${mechanicError.message}`);
      }
    } else {
      const { error: mechanicError } = await supabase
        .from('mechanics')
        .update({ is_active: true })
        .eq('id', existingMechanic.id);

      if (mechanicError) {
        throw new Error(`Failed to reactivate mechanic: ${mechanicError.message}`);
      }
    }
  } else if (role === 'sales') {
    const { data: profile, error: profileError } = await supabase
      .from('shop_profiles')
      .select('id')
      .eq('shop_id', shopId)
      .eq('user_id', userId)
      .single();

    if (profileError) {
      throw new Error(`Failed to find member profile: ${profileError.message}`);
    }

    const { error: mechanicError } = await supabase
      .from('mechanics')
      .update({ is_active: false })
      .eq('shop_id', shopId)
      .eq('profile_id', profile.id);

    if (mechanicError) {
      throw new Error(`Failed to deactivate mechanic: ${mechanicError.message}`);
    }
  }

  const { error } = await supabase
    .from('user_shop_memberships')
    .update({ role })
    .eq('shop_id', shopId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to update role: ${error.message}`);
  }

  revalidatePath('/protected/members');
}

/**
 * Remove a member from the shop (owner only). Cannot remove yourself.
 */
export async function removeMember(userId: string): Promise<void> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) throw new Error('No active shop');

  if (userId === user.id) {
    throw new Error('You cannot remove yourself. Transfer ownership first or delete the shop.');
  }

  const { error } = await supabase
    .from('user_shop_memberships')
    .delete()
    .eq('shop_id', shopId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to remove member: ${error.message}`);
  }

  revalidatePath('/protected/members');
}

// --- Invitations ---

/**
 * Create an invitation for a new member and email them the invite link via Resend.
 * Falls back to returning the URL if email sending fails.
 */
export async function createInvitation(
  email: string,
  role: MembershipRole
): Promise<{ invitation: Invitation; inviteUrl: string; emailSent: boolean }> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) throw new Error('No active shop');

  // Generate a secure random token
  const token = randomBytes(32).toString('hex');

  // Set expiry to 7 days from now
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const { data: invitation, error } = await supabase
    .from('invitations')
    .insert({
      shop_id: shopId,
      email: email.toLowerCase().trim(),
      role,
      token,
      expires_at: expiresAt.toISOString(),
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create invitation: ${error.message}`);
  }

  // Prefer the current deployment's origin; fall back for non-request callers.
  const origin = (await headers()).get('origin') ?? getSiteUrl();
  const inviteUrl = `${origin}/auth/accept-invitation?token=${token}`;

  // Send the invitation email via Resend
  let emailSent = false;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: 'MORTLE <hello@mortle.me>',
      to: email.toLowerCase().trim(),
      subject: "You're invited to join a shop",
      text: `You've been invited to join a shop!

Click the link below to accept the invitation and create your account:

${inviteUrl}

This invitation expires on ${expiresAt.toLocaleDateString()}.`,
    });
    emailSent = true;
  } catch (sendError) {
    // Email failed — still return the invite URL so the UI can fall back
    console.error('Failed to send invitation email:', sendError);
  }

  return { invitation: invitation as Invitation, inviteUrl, emailSent };
}

/**
 * Accept an invitation using its token. The current user must be authenticated
 * and their email must match the invitation.
 */
export async function acceptInvitation(token: string): Promise<string> {
  const { supabase } = await getCurrentUser();
  const { data: shopId, error } = await supabase.rpc('accept_invitation', {
    p_token: token,
  });

  if (error || !shopId) {
    throw new Error(error?.message || 'Invalid or expired invitation link.');
  }

  // Set this as the active shop
  const { error: updateError } = await supabase.auth.updateUser({
    data: { active_shop_id: shopId, pending_invite_token: null },
  });

  if (updateError) {
    throw new Error(`Failed to set active shop: ${updateError.message}`);
  }

  // Signal to the onboarding page that we're mid-flow — don't redirect
  const cookieStore = await cookies();
  cookieStore.set('onboarding_lightspeed_pending', shopId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30,
  });

  return shopId;
}

/**
 * Get all pending invitations for the active shop.
 */
export async function getShopInvitations(): Promise<Invitation[]> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) return [];

  const { data, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('shop_id', shopId)
    .is('accepted_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch invitations: ${error.message}`);
  }

  return data as Invitation[];
}

/**
 * Delete (cancel) a pending invitation. Owner only.
 */
export async function deleteInvitation(invitationId: string): Promise<void> {
  const { supabase, user } = await getCurrentUser();
  const shopId = user.user_metadata?.active_shop_id;
  if (!shopId) throw new Error('No active shop');

  const { error } = await supabase
    .from('invitations')
    .delete()
    .eq('id', invitationId)
    .eq('shop_id', shopId);

  if (error) {
    throw new Error(`Failed to delete invitation: ${error.message}`);
  }

  revalidatePath('/protected/members');
}

/**
 * Get all shops the current user belongs to, with the shop details.
 */
export async function getUserShops(): Promise<UserShopMembership[]> {
  const { supabase, user } = await getCurrentUser();

  const { data, error } = await supabase
    .from('user_shop_memberships')
    .select('*, shop:shops(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch user shops: ${error.message}`);
  }

  return data as UserShopMembership[];
}
