import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock('@/lib/actions/membership', () => ({
  createInvitation: vi.fn(),
  deleteInvitation: vi.fn(),
  removeMember: vi.fn(),
  updateMemberRole: vi.fn(),
}));

import { MembersClient } from '@/app/protected/members/members-client';

afterEach(cleanup);

describe('MembersClient', () => {
  it('shows non-owners read-only roles with a permission note', () => {
    render(
      <MembersClient
        currentRole="manager"
        shopId="shop-1"
        rows={[{
          id: 'member-1',
          name: 'Pat',
          email: null,
          role: 'manager',
          status: 'active',
          avatar: 'P',
          joinedAt: '2026-08-01T00:00:00.000Z',
          expiresAt: null,
          isCurrentUser: true,
          userId: 'member-1',
          invitationId: null,
        }]}
      />,
    );

    expect(screen.getByText('Only shop owners can manage roles and invitations.')).toBeVisible();
    expect(screen.getByText('Manager')).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText('Invite Member')).not.toBeInTheDocument();
  });
});
