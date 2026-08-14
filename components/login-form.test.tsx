import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/client', () => ({ createClient: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams('inviteToken=secret-token'),
}));

import { LoginForm } from '@/components/login-form';

afterEach(cleanup);

describe('LoginForm', () => {
  it('prefills the server-resolved invitation email', () => {
    render(<LoginForm initialEmail="invitee@example.com" />);

    expect(screen.getByLabelText('Email')).toHaveValue('invitee@example.com');
  });
});
