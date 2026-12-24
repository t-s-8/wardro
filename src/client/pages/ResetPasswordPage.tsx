import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
import {
  PasswordResetConfirmSchema,
  type PasswordResetConfirmInput,
} from '@shared/schemas';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { api, ApiRequestError } from '@/lib/api';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useToast();

  const token = (searchParams.get('token') ?? '').trim();
  const urlError = searchParams.get('error');
  const [tokenInvalid, setTokenInvalid] = React.useState(!token || Boolean(urlError));
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    setTokenInvalid(!token || Boolean(urlError));
    setServerError(null);
  }, [token, urlError]);

  const form = useForm<PasswordResetConfirmInput>({
    resolver: zodResolver(PasswordResetConfirmSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: PasswordResetConfirmInput) => {
    if (!token) {
      setTokenInvalid(true);
      return;
    }
    setServerError(null);
    setSubmitting(true);
    try {
      await api.resetPassword({ token, newPassword: values.newPassword });
      notify({
        tone: 'success',
        title: 'Password updated',
        description: 'You can now sign in with your new password.',
      });
      navigate('/auth?mode=signin&reset=success', { replace: true });
    } catch (err) {
      if (
        err instanceof ApiRequestError &&
        (err.code === 'INVALID_TOKEN' || err.status === 400)
      ) {
        setTokenInvalid(true);
      } else {
        setServerError(
          err instanceof ApiRequestError
            ? err.message
            : 'Unable to reset your password right now. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-12">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-12 lg:col-span-5 lg:flex">
        <BrandMark to="/" />
        <div className="my-10 border border-border bg-paper p-3">
          <div className="aspect-[3/4] max-h-[54vh] w-full overflow-hidden bg-surface-strong">
            <img
              src="/images/feature-atelier.jpg"
              alt="Minimalist fashion atelier mirror and neutral garments"
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
        <div className="flex items-start gap-3 text-xs leading-relaxed text-ink-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
          <p>
            Reset links are single-use and expire automatically to keep your wardrobe
            account secure.
          </p>
        </div>
      </div>

      <div className="flex min-h-screen flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 lg:px-20 lg:py-12">
        <div className="flex items-center justify-between">
          <Link
            to="/auth?mode=signin"
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
          <div className="lg:hidden">
            <BrandMark to="/" />
          </div>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <p className="editorial-kicker mb-3">Account Recovery</p>
          <h1 className="font-editorial text-4xl font-medium text-ink sm:text-5xl">
            Set a new password.
          </h1>

          {tokenInvalid ? (
            <div className="mt-6 space-y-5">
              <div
                role="alert"
                className="flex items-start gap-3 border border-danger/40 bg-danger-bg px-4 py-4 text-xs leading-relaxed text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium uppercase tracking-[0.12em]">
                    Reset link invalid or expired
                  </p>
                  <p className="mt-1">
                    This password reset link is missing, has already been used, or has
                    expired. Request a fresh recovery email to continue.
                  </p>
                </div>
              </div>
              <Link to="/auth?mode=reset" className="block">
                <Button className="w-full" size="lg">
                  Request a New Reset Email
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Choose a strong password of at least 8 characters for your WARDRO account.
              </p>

              {serverError && (
                <div
                  role="alert"
                  className="mt-6 border border-danger/40 bg-danger-bg px-4 py-3 text-xs text-danger"
                >
                  {serverError}
                </div>
              )}

              <form
                className="mt-8 space-y-5"
                onSubmit={form.handleSubmit(onSubmit)}
                noValidate
              >
                <div>
                  <Label htmlFor="new-password" className="mb-2">
                    New Password
                  </Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    {...form.register('newPassword')}
                  />
                  {form.formState.errors.newPassword && (
                    <p className="mt-1.5 text-xs text-danger">
                      {form.formState.errors.newPassword.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="confirm-password" className="mb-2">
                    Confirm New Password
                  </Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    {...form.register('confirmPassword')}
                  />
                  {form.formState.errors.confirmPassword && (
                    <p className="mt-1.5 text-xs text-danger">
                      {form.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  {submitting ? 'Updating Password...' : 'Update Password'}
                </Button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-ink-muted">
          Remembered your password?{' '}
          <Link
            to="/auth?mode=signin"
            className="underline underline-offset-4 hover:text-ink"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
