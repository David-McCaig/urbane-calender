import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
vi.mock('@/lib/actions/membership', () => ({
  createInvitation: vi.fn(),
  deleteInvitation: vi.fn(),
  removeMember: vi.fn(),
  updateMemberRole: vi.fn(),
  setMemberSchedulable: vi.fn(),
}));

import { removeMember } from '@/lib/actions/membership';
import { toast } from '@/components/ui/toast';
import { MembersClient } from '@/app/protected/members/members-client';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('MembersClient', () => {
  it('reuses the invitation UI as the mechanics onboarding step', () => {
    render(
      <MembersClient
        onboarding
        currentRole="owner"
        shopId="shop-1"
        rows={[]}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Add mechanics' })).toBeVisible();
    expect(screen.getByText('Invite a mechanic')).toBeVisible();
    expect(screen.queryByLabelText('Role')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Calendar' })).not.toBeInTheDocument();
  });

  it('includes calendar visibility when inviting a member', () => {
    render(<MembersClient currentRole="owner" shopId="shop-1" rows={[]} />);

    expect(screen.getByRole('combobox', { name: 'Calendar' })).toHaveTextContent('Shown');
    expect(screen.getByRole('tooltip', {
      name: 'Controls whether this member appears on the calendar after accepting the invitation.',
    })).toBeVisible();
  });

  it('explains why the only owner cannot change roles', () => {
    render(
      <MembersClient
        currentRole="owner"
        shopId="shop-1"
        rows={[{
          id: 'owner-1',
          name: 'Sam',
          email: 'sam@example.com',
          role: 'owner',
          status: 'active',
          avatar: 'S',
          joinedAt: '2026-08-01T00:00:00.000Z',
          expiresAt: null,
          isCurrentUser: true,
          schedulable: true,
          userId: 'owner-1',
          invitationId: null,
        }]}
      />,
    );

    expect(
      screen.getAllByRole('combobox').find((select) => select.textContent === 'Owner'),
    ).toBeVisible();
    expect(screen.getByRole('button', {
      name: "Why can't this role be changed?",
    })).toBeVisible();
    expect(screen.getByRole('tooltip', {
      name: "This is the shop's only owner. Promote another member to owner before changing this role.",
    })).toBeVisible();
  });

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
          schedulable: false,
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

  it('shows an eligible member calendar state as a select', () => {
    render(
      <MembersClient
        currentRole="owner"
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
          isCurrentUser: false,
          schedulable: false,
          userId: 'member-1',
          invitationId: null,
        }]}
      />,
    );

    expect(screen.getByRole('columnheader', { name: 'Calendar' })).toBeVisible();
    expect(screen.getByRole('tooltip', {
      name: 'Controls whether this member appears on the calendar. Daily working status is managed from the calendar.',
    })).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Pat calendar visibility' }),
    ).toHaveTextContent('Hidden');
  });

  it('marks sales members as ineligible for scheduling', () => {
    render(
      <MembersClient
        currentRole="owner"
        shopId="shop-1"
        rows={[{
          id: 'member-1',
          name: 'Pat',
          email: null,
          role: 'sales',
          status: 'active',
          avatar: 'P',
          joinedAt: '2026-08-01T00:00:00.000Z',
          expiresAt: null,
          isCurrentUser: false,
          schedulable: false,
          userId: 'member-1',
          invitationId: null,
        }]}
      />,
    );

    expect(screen.getByText('Not eligible')).toBeVisible();
    expect(screen.queryByRole('combobox', { name: 'Pat calendar visibility' })).not.toBeInTheDocument();
  });

  it('keeps the remove dialog open and shows an alert when removal fails', async () => {
    const user = userEvent.setup();
    vi.mocked(removeMember).mockRejectedValueOnce(new Error('Member is assigned to an open job'));
    render(
      <MembersClient
        currentRole="owner"
        shopId="shop-1"
        rows={[{
          id: 'member-1',
          name: 'Pat',
          email: 'pat@example.com',
          role: 'mechanic',
          status: 'active',
          avatar: 'P',
          joinedAt: '2026-08-01T00:00:00.000Z',
          expiresAt: null,
          isCurrentUser: false,
          schedulable: true,
          userId: 'member-1',
          invitationId: null,
        }]}
      />,
    );

    await user.click(screen.getByTitle('Remove member'));
    await user.click(screen.getByRole('button', { name: 'Remove member' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Member is assigned to an open job');
    expect(screen.getByRole('alertdialog')).toBeVisible();
  });

  it('closes the remove dialog and toasts when removal succeeds', async () => {
    const user = userEvent.setup();
    const toastSpy = vi.spyOn(toast, 'add');
    vi.mocked(removeMember).mockResolvedValueOnce(undefined);
    render(
      <MembersClient
        currentRole="owner"
        shopId="shop-1"
        rows={[{
          id: 'member-1',
          name: 'Pat',
          email: null,
          role: 'mechanic',
          status: 'active',
          avatar: 'P',
          joinedAt: '2026-08-01T00:00:00.000Z',
          expiresAt: null,
          isCurrentUser: false,
          schedulable: true,
          userId: 'member-1',
          invitationId: null,
        }]}
      />,
    );

    await user.click(screen.getByTitle('Remove member'));
    await user.click(screen.getByRole('button', { name: 'Remove member' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(toastSpy).toHaveBeenCalledWith({ type: 'success', description: 'Pat was removed.' });
  });
});
