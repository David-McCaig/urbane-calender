import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  OnboardingStepContent,
  OnboardingStepper,
} from '@/components/onboarding/onboarding-stepper';

afterEach(cleanup);

describe('OnboardingStepper', () => {
  it('starts with sign up and shows no onboarding navigation', () => {
    render(
      <OnboardingStepper step="account">
        <OnboardingStepContent step="account">
          <p>Create your account</p>
        </OnboardingStepContent>
      </OnboardingStepper>,
    );

    expect(screen.getByLabelText('Create account: current step')).toBeVisible();
    expect(screen.getByLabelText('Set up shop: upcoming')).toHaveTextContent('2');
    expect(screen.queryByRole('link', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Skip for now' })).not.toBeInTheDocument();
  });

  it('shows the current and completed steps', () => {
    render(
      <OnboardingStepper step="lightspeed">
        <OnboardingStepContent step="lightspeed">
          <p>Connect your account</p>
        </OnboardingStepContent>
      </OnboardingStepper>,
    );

    expect(screen.getByText('Connect your account')).toBeVisible();
    expect(screen.getByLabelText('Connect Lightspeed: current step')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByLabelText('Set up shop: complete')).toBeVisible();
    expect(screen.getByLabelText('Set up shop: complete')).toHaveClass('bg-green-600');
    expect(screen.getByLabelText('Add mechanics: upcoming')).toHaveTextContent('4');
    expect(screen.queryByRole('link', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip for now' })).toHaveAttribute(
      'href',
      '/onboarding/mechanics',
    );
  });

  it('keeps mechanics navigation in the shared footer', () => {
    render(
      <OnboardingStepper step="mechanics">
        <OnboardingStepContent step="mechanics" nextLabel="Finish setup">
          <p>Invite mechanics</p>
        </OnboardingStepContent>
      </OnboardingStepper>,
    );

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/onboarding/lightspeed',
    );
    expect(screen.getByRole('link', { name: 'Finish setup' })).toHaveAttribute(
      'href',
      '/protected',
    );
  });
});
