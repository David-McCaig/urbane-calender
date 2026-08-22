import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCurrentUserRole: vi.fn(),
  getCurrentAccountIdentity: vi.fn(),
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
vi.mock('@/lib/data/account', () => ({
  getCurrentAccountIdentity: mocks.getCurrentAccountIdentity,
}));
vi.mock('@/app/protected/members/members-client', () => ({
  MembersClient: vi.fn(() => null),
}));
vi.mock('@/components/onboarding/onboarding-client', () => ({
  OnboardingClient: vi.fn(() => null),
}));

import OnboardingStepPage from '@/app/(onboarding-flow)/onboarding/[step]/page';
import { MembersClient } from '@/app/protected/members/members-client';
import { OnboardingStepContent } from '@/components/onboarding/onboarding-stepper';

describe('OnboardingStepPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentAccountIdentity.mockResolvedValue({ email: 'owner@example.com' });
  });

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
