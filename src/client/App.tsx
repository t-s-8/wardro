import * as React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui/Toast';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { WardrobePage } from '@/pages/WardrobePage';
import { WardrobeItemFormPage } from '@/pages/WardrobeItemFormPage';
import { StylistPage } from '@/pages/StylistPage';
import { OutfitDetailPage } from '@/pages/OutfitDetailPage';
import { InspirationPage } from '@/pages/InspirationPage';
import { InsightsPage } from '@/pages/InsightsPage';
import { WishlistPage } from '@/pages/WishlistPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ProvidersPage } from '@/pages/ProvidersPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center text-ink">
          <p className="editorial-kicker mb-3">Unexpected Error</p>
          <h1 className="font-editorial text-4xl font-medium">
            Something interrupted this view.
          </h1>
          <p className="mt-3 max-w-md text-sm text-ink-secondary">
            Reload the page to continue. No personal data was lost.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 border border-ink bg-ink px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-canvas"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/providers" element={<ProvidersPage />} />

              <Route path="/app" element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="wardrobe" element={<WardrobePage />} />
                <Route path="wardrobe/new" element={<WardrobeItemFormPage />} />
                <Route path="stylist" element={<StylistPage />} />
                <Route path="outfits/:id" element={<OutfitDetailPage />} />
                <Route path="inspiration" element={<InspirationPage />} />
                <Route path="insights" element={<InsightsPage />} />
                <Route path="wishlist" element={<WishlistPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
