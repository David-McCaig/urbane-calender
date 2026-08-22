import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

let pathname = '/auth/sign-up';

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
}));

import { OnboardingFlowLayout } from '@/components/ui/onboarding-flow-layout';

afterEach(cleanup);

describe('OnboardingFlowLayout', () => {
  it('keeps the stepper while the onboarding route changes', () => {
    const { rerender } = render(
      <OnboardingFlowLayout><p>Sign up form</p></OnboardingFlowLayout>,
    );

    expect(screen.getByLabelText('Sign up: current step')).toBeVisible();

    pathname = '/onboarding/shop';
    rerender(<OnboardingFlowLayout><p>Shop form</p></OnboardingFlowLayout>);

    expect(screen.getByLabelText('Shop: current step')).toBeVisible();
    expect(screen.getByText('Shop form')).toBeVisible();
  });
});
