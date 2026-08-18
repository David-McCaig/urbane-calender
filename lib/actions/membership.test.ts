import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({ createClient: mocks.createClient }));
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));

import { getShopInvitations, removeMember, updateMemberRole } from '@/lib/actions/membership';

describe('getShopInvitations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns invitation summaries without capability tokens', async () => {
    const invitations = [{
      id: 'invitation-1',
      email: 'new@example.com',
      role: 'mechanic',
      expires_at: '2026-08-21T00:00:00.000Z',
    }];
    const order = vi.fn().mockResolvedValue({ data: invitations, error: null });
    const gt = vi.fn().mockReturnValue({ order });
    const is = vi.fn().mockReturnValue({ gt });
    const eq = vi.fn().mockReturnValue({ is });
    const select = vi.fn().mockReturnValue({ eq });

    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'owner-1',
              user_metadata: { active_shop_id: 'shop-1' },
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });

    await expect(getShopInvitations()).resolves.toEqual(invitations);
    expect(select).toHaveBeenCalledWith('id, email, role, expires_at');
  });
});

describe('updateMemberRole', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deactivates the mechanic when assigning sales', async () => {
    const mechanicsEq = vi.fn().mockResolvedValue({ error: null });
    const mechanicsShopEq = vi.fn().mockReturnValue({ eq: mechanicsEq });
    const mechanicsUpdate = vi.fn().mockReturnValue({ eq: mechanicsShopEq });
    const profileSingle = vi.fn().mockResolvedValue({ data: { id: 'profile-1' }, error: null });
    const profileUserEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileShopEq = vi.fn().mockReturnValue({ eq: profileUserEq });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileShopEq });
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const roleSingle = vi.fn().mockResolvedValue({ data: { role: 'owner' } });
    const roleUserEq = vi.fn().mockReturnValue({ single: roleSingle });
    const roleShopEq = vi.fn().mockReturnValue({ eq: roleUserEq });
    const roleSelect = vi.fn().mockReturnValue({ eq: roleShopEq });
    const from = vi.fn((table: string) => {
      if (table === 'mechanics') return { update: mechanicsUpdate };
      if (table === 'shop_profiles') return { select: profileSelect };
      return { select: roleSelect };
    });

    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'owner-1',
              user_metadata: { active_shop_id: 'shop-1' },
            },
          },
          error: null,
        }),
      },
      from,
      rpc,
    });

    await updateMemberRole('member-1', 'sales');

    expect(mechanicsUpdate).toHaveBeenCalledWith({ is_active: false });
    expect(mechanicsShopEq).toHaveBeenCalledWith('shop_id', 'shop-1');
    expect(mechanicsEq).toHaveBeenCalledWith('profile_id', 'profile-1');
    expect(rpc).toHaveBeenCalledWith('update_member_role', {
      p_shop_id: 'shop-1',
      p_user_id: 'member-1',
      p_role: 'sales',
    });
  });
});

describe('removeMember', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('removes the member through the guarded database function', async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });

    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'owner-1',
              user_metadata: { active_shop_id: 'shop-1' },
            },
          },
          error: null,
        }),
      },
      rpc,
    });

    await removeMember('member-1');

    expect(rpc).toHaveBeenCalledWith('remove_shop_member', {
      p_shop_id: 'shop-1',
      p_user_id: 'member-1',
    });
  });
});
