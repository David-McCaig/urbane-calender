import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCurrentUserRole: vi.fn(),
  getMemberRows: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('not-found');
  }),
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
  resolveActiveShop: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: mocks.notFound,
  redirect: mocks.redirect,
}));
vi.mock('@/lib/actions/membership', () => ({
  getCurrentUserRole: mocks.getCurrentUserRole,
  resolveActiveShop: mocks.resolveActiveShop,
}));
vi.mock('@/lib/data/members', () => ({ getMemberRows: mocks.getMemberRows }));
vi.mock('@/app/protected/members/members-client', () => ({
  MembersClient: vi.fn(() => null),
}));
vi.mock('@/app/onboarding/onboarding-client', () => ({
  OnboardingClient: vi.fn(() => null),
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { email: 'owner@example.com' } } }) },
  }),
}));

import OnboardingStepPage from '@/app/(onboarding-flow)/onboarding/[step]/page';
import { MembersClient } from '@/app/protected/members/members-client';
import { OnboardingStepContent } from '@/components/ui/onboarding-stepper';

describe('OnboardingStepPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('restores the mechanics step from the URL and active shop', async () => {
    mocks.resolveActiveShop.mockResolvedValue('shop-1');
    mocks.getCurrentUserRole.mockResolvedValue('owner');
    mocks.getMemberRows.mockResolvedValue([]);

    const result = await OnboardingStepPage({
      params: Promise.resolve({ step: 'mechanics' }),
      searchParams: Promise.resolve({}),
    });

    expect(result.type).toBe(OnboardingStepContent);
    expect(result.props.step).toBe('mechanics');
    expect(result.props.backHref).toBeNull();
    expect(result.props.children.type).toBe(MembersClient);
    expect(result.props.children.props).toMatchObject({
      onboarding: true,
      shopId: 'shop-1',
      currentRole: 'owner',
    });
  });

  it('rejects unknown steps', async () => {
    await expect(OnboardingStepPage({
      params: Promise.resolve({ step: 'unknown' }),
      searchParams: Promise.resolve({}),
    })).rejects.toThrow('not-found');
  });

  it('shows confirmation before the mechanics form after OAuth succeeds', async () => {
    mocks.resolveActiveShop.mockResolvedValue('shop-1');
    mocks.getCurrentUserRole.mockResolvedValue('owner');

    const result = await OnboardingStepPage({
      params: Promise.resolve({ step: 'mechanics' }),
      searchParams: Promise.resolve({ lightspeed: 'connected' }),
    });

    expect(result.type).toBe(OnboardingStepContent);
    expect(result.props).toMatchObject({
      step: 'mechanics',
      backHref: null,
      nextHref: '/onboarding/mechanics',
      nextLabel: 'Continue to add mechanics',
    });
    expect(mocks.getMemberRows).not.toHaveBeenCalled();
  });
});
