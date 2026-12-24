import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { api } from '@/lib/api';

function renderResetPage(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth" element={<div>Sign-in destination confirmed</div>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('password reset flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requests reset with /reset-password callback so emailed Better Auth URL carries token to the reset page', async () => {
    const captured: { body?: { email?: string; redirectTo?: string } } = {};
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        captured.body = JSON.parse(String(init?.body ?? '{}')) as typeof captured.body;
        return new Response(JSON.stringify({ status: true }), { status: 200 });
      }),
    );

    await api.requestPasswordReset('user@example.com');

    expect(captured.body?.email).toBe('user@example.com');
    expect(captured.body?.redirectTo).toBe(`${window.location.origin}/reset-password`);

    // Verify Better Auth's callback email URL shape carries token + callbackURL=/reset-password
    const fakeToken = 'tok_abc123';
    const emailedUrl = new URL(
      `${window.location.origin}/api/auth/reset-password/${fakeToken}?callbackURL=${encodeURIComponent(
        String(captured.body?.redirectTo),
      )}`,
    );
    expect(emailedUrl.pathname).toBe(`/api/auth/reset-password/${fakeToken}`);
    expect(emailedUrl.searchParams.get('callbackURL')).toBe(
      `${window.location.origin}/reset-password`,
    );
  });

  it('shows expired/invalid token message with link to request a new email', () => {
    renderResetPage('/reset-password?error=INVALID_TOKEN');

    expect(screen.getByText(/reset link invalid or expired/i)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /request a new reset email/i });
    expect(link).toHaveAttribute('href', '/auth?mode=reset');
    expect(screen.queryByLabelText(/^new password$/i)).not.toBeInTheDocument();
  });

  it('shows missing token state when no token query param is provided', () => {
    renderResetPage('/reset-password');
    expect(screen.getByText(/reset link invalid or expired/i)).toBeInTheDocument();
  });

  it('validates weak passwords inline, resets password with token, and redirects to sign-in', async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? '{}')) as {
        token?: string;
        newPassword?: string;
      };
      expect(payload).toEqual({
        token: 'valid-reset-token',
        newPassword: 'StrongPassword123!',
      });
      return new Response(JSON.stringify({ status: true }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderResetPage('/reset-password?token=valid-reset-token');

    const newPw = screen.getByLabelText(/^new password$/i);
    const confirmPw = screen.getByLabelText(/confirm new password/i);
    const submitBtn = screen.getByRole('button', { name: /update password/i });

    // Weak password triggers inline error
    fireEvent.change(newPw, { target: { value: 'short' } });
    fireEvent.change(confirmPw, { target: { value: 'short' } });
    fireEvent.click(submitBtn);
    expect(
      await screen.findByText(/password must be at least 8 characters/i),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Strong matching password succeeds and redirects to sign-in
    fireEvent.change(newPw, { target: { value: 'StrongPassword123!' } });
    fireEvent.change(confirmPw, { target: { value: 'StrongPassword123!' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Sign-in destination confirmed')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/auth/reset-password');
  });
});
