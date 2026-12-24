import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AuthSignInSchema,
  AuthSignUpSchema,
  PasswordResetRequestSchema,
  type AuthSignInInput,
  type AuthSignUpInput,
} from '@shared/schemas';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/FormControls';
import { ProviderNotice } from '@/components/shared/Common';
import { useToast } from '@/components/ui/Toast';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';
import { api, ApiRequestError } from '@/lib/api';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const initialMode = (searchParams.get('mode') as AuthMode | null) ?? 'signin';
  const [mode, setMode] = React.useState<AuthMode>(
    initialMode === 'signup' || initialMode === 'reset' ? initialMode : 'signin',
  );
  const resetSucceeded = searchParams.get('reset') === 'success';
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const { notify } = useToast();
  const { data: providersData } = useProvidersStatus();
  const resetEnabled =
    providersData?.providers.find((p) => p.id === 'email')?.configured ?? false;

  React.useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'signin' || paramMode === 'signup' || paramMode === 'reset') {
      setMode(paramMode);
      setServerError(null);
    }
  }, [searchParams]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setServerError(null);
    setSearchParams({ mode: next });
  };

  const signInForm = useForm<AuthSignInInput>({
    resolver: zodResolver(AuthSignInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<AuthSignUpInput>({
    resolver: zodResolver(AuthSignUpSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const resetForm = useForm<{ email: string }>({
    resolver: zodResolver(PasswordResetRequestSchema),
    defaultValues: { email: '' },
  });

  const onSignIn = async (values: AuthSignInInput) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await api.signIn(values);
      await queryClient.invalidateQueries();
      notify({
        tone: 'success',
        title: 'Signed in',
        description: 'Welcome back to your private WARDRO studio.',
      });
      navigate('/app');
    } catch (err) {
      setServerError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to sign in right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onSignUp = async (values: AuthSignUpInput) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await api.signUp({
        name: values.displayName,
        email: values.email,
        password: values.password,
      });
      await queryClient.invalidateQueries();
      notify({
        tone: 'success',
        title: 'Account created',
        description: 'Your private wardrobe account is ready.',
      });
      navigate('/onboarding');
    } catch (err) {
      setServerError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to create account right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-12">
      {/* Editorial Left Column */}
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
            Every WARDRO account is private by default. Photographs and wardrobe records
            are isolated per authenticated user with HTTP-only session cookies.
          </p>
        </div>
      </div>

      {/* Form Column */}
      <div className="flex min-h-screen flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 lg:px-20 lg:py-12">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div className="lg:hidden">
            <BrandMark to="/" />
          </div>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <p className="editorial-kicker mb-3">
            {mode === 'signin'
              ? 'Account Access'
              : mode === 'signup'
                ? 'Private Membership'
                : 'Account Recovery'}
          </p>
          <h1 className="font-editorial text-4xl font-medium text-ink sm:text-5xl">
            {mode === 'signin'
              ? 'Welcome back.'
              : mode === 'signup'
                ? 'Create your closet.'
                : 'Reset password.'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {mode === 'signin' &&
              'Sign in to access your private wardrobe and outfit studio.'}
            {mode === 'signup' &&
              'Start organising your real wardrobe. Stored privately with zero credit card required.'}
            {mode === 'reset' &&
              'Enter your email address to request a recovery link once email delivery is configured.'}
          </p>

          {mode === 'reset' && !resetEnabled && (
            <div className="mt-6">
              <ProviderNotice
                tone="warning"
                title="Password Recovery Is Not Enabled"
                description="No email delivery provider is configured on this server (EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM). Password reset emails cannot be sent until a provider is added."
              />
            </div>
          )}

          {mode === 'signin' && resetSucceeded && (
            <div
              role="status"
              className="mt-6 border border-success/40 bg-success-bg px-4 py-3 text-xs text-success"
            >
              Your password has been updated. Sign in with your new password.
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-6 border border-danger/40 bg-danger-bg px-4 py-3 text-xs text-danger"
            >
              {serverError}
            </div>
          )}

          {mode === 'signin' && (
            <form
              className="mt-8 space-y-5"
              onSubmit={signInForm.handleSubmit(onSignIn)}
              noValidate
            >
              <div>
                <Label htmlFor="signin-email" className="mb-2">
                  Email Address
                </Label>
                <Input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...signInForm.register('email')}
                />
                {signInForm.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-danger">
                    {signInForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="signin-password">Password</Label>
                  {resetEnabled && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[11px] uppercase tracking-[0.1em] text-ink-muted hover:text-ink"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <Input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...signInForm.register('password')}
                />
                {signInForm.formState.errors.password && (
                  <p className="mt-1.5 text-xs text-danger">
                    {signInForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>
          )}

          {mode === 'signup' && (
            <form
              className="mt-8 space-y-5"
              onSubmit={signUpForm.handleSubmit(onSignUp)}
              noValidate
            >
              <div>
                <Label htmlFor="signup-name" className="mb-2">
                  Display Name
                </Label>
                <Input
                  id="signup-name"
                  autoComplete="name"
                  placeholder="How should we address you?"
                  {...signUpForm.register('displayName')}
                />
                {signUpForm.formState.errors.displayName && (
                  <p className="mt-1.5 text-xs text-danger">
                    {signUpForm.formState.errors.displayName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="signup-email" className="mb-2">
                  Email Address
                </Label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...signUpForm.register('email')}
                />
                {signUpForm.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-danger">
                    {signUpForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="signup-password" className="mb-2">
                  Password
                </Label>
                <Input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  {...signUpForm.register('password')}
                />
                {signUpForm.formState.errors.password && (
                  <p className="mt-1.5 text-xs text-danger">
                    {signUpForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>
          )}

          {mode === 'reset' && resetEnabled && (
            <form
              className="mt-8 space-y-5"
              onSubmit={resetForm.handleSubmit(async ({ email }) => {
                setServerError(null);
                setSubmitting(true);
                try {
                  await api.requestPasswordReset(email);
                  notify({
                    tone: 'success',
                    title: 'Reset link sent',
                    description:
                      'If an account exists for that email, a password reset link is on its way.',
                  });
                } catch (err) {
                  setServerError(
                    err instanceof ApiRequestError
                      ? err.message
                      : 'Unable to send reset email right now.',
                  );
                } finally {
                  setSubmitting(false);
                }
              })}
              noValidate
            >
              <div>
                <Label htmlFor="reset-email" className="mb-2">
                  Email Address
                </Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...resetForm.register('email')}
                />
                {resetForm.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-danger">
                    {resetForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </form>
          )}

          <div className="mt-7 border-t border-border pt-6 text-center text-xs text-ink-secondary">
            {mode === 'signin' ? (
              <>
                New to WARDRO?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-medium text-ink underline underline-offset-4 hover:text-taupe"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-medium text-ink underline underline-offset-4 hover:text-taupe"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-ink-muted">
          Want to inspect the interface first?{' '}
          <Link to="/app" className="underline underline-offset-4 hover:text-ink">
            Open the Studio
          </Link>
        </p>
      </div>
    </div>
  );
}
