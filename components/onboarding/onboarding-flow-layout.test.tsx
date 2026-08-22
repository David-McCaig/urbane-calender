import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

let pathname = '/auth/sign-up';
let search = new URLSearchParams();

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useSearchParams: () => search,
}));

import { OnboardingFlowLayout } from '@/components/onboarding/onboarding-flow-layout';

afterEach(() => {
  cleanup();
  pathname = '/auth/sign-up';
  search = new URLSearchParams();
});

describe('OnboardingFlowLayout', () => {
  it('keeps the stepper while the onboarding route changes', () => {
    const { rerender } = render(
      <OnboardingFlowLayout><p>Sign up form</p></OnboardingFlowLayout>,
    );

    expect(screen.getByLabelText('Create account: current step')).toBeVisible();

    pathname = '/onboarding/shop';
    rerender(<OnboardingFlowLayout><p>Shop form</p></OnboardingFlowLayout>);

    expect(screen.getByLabelText('Set up shop: current step')).toBeVisible();
    expect(screen.getByText('Shop form')).toBeVisible();
  });

  it('hides the owner onboarding steps for an invited user', () => {
    search = new URLSearchParams('inviteToken=token');

    render(<OnboardingFlowLayout><p>Sign up form</p></OnboardingFlowLayout>);

    expect(screen.queryByLabelText('Onboarding progress')).not.toBeInTheDocument();
    expect(screen.getByText('Sign up form')).toBeVisible();
  });

  it('keeps the owner onboarding steps hidden on invited sign-up success', () => {
    pathname = '/auth/sign-up-success';
    search = new URLSearchParams('invited=true');

    render(<OnboardingFlowLayout><p>Check your email</p></OnboardingFlowLayout>);

    expect(screen.queryByLabelText('Onboarding progress')).not.toBeInTheDocument();
    expect(screen.getByText('Check your email')).toBeVisible();
  });
});
