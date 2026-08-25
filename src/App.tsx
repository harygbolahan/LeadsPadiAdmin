import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AppLayout } from '@/components/layout/AppLayout';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { Toaster } from '@/components/ui/toast';
import { useAuthStore } from '@/stores/authStore';

// Auth Pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { TwoFactorSetupPage } from '@/pages/auth/TwoFactorSetupPage';
import { ProfilePage } from '@/pages/auth/ProfilePage';

// Admin Pages
import { DashboardPage } from '@/pages/DashboardPage';
import { CampaignListPage } from '@/pages/campaigns/CampaignListPage';
import { CampaignDetailPage } from '@/pages/campaigns/CampaignDetailPage';
import { SyncFailedPage } from '@/pages/campaigns/SyncFailedPage';
import { CampaignTypesPage } from '@/pages/campaigns/CampaignTypesPage';
import { PlatformsPage } from '@/pages/campaigns/PlatformsPage';
import { PlatformFormPage } from '@/pages/campaigns/PlatformFormPage';
import { CampaignTypeFormPage } from '@/pages/campaigns/CampaignTypeFormPage';
import { TutorialsPage } from '@/pages/tutorials/TutorialsPage';
import { TutorialFormPage } from '@/pages/tutorials/TutorialFormPage';
import { ReferralsPage } from '@/pages/referrals/ReferralsPage';
import { UserListPage } from '@/pages/users/UserListPage';
import { UserDetailPage } from '@/pages/users/UserDetailPage';
import { WalletDetailPage } from '@/pages/wallets/WalletDetailPage';
import { WalletFundingsPage } from '@/pages/wallets/WalletFundingsPage';
import { WithdrawalsPage } from '@/pages/wallets/WithdrawalsPage';
import { RefundRequestsPage } from '@/pages/wallets/RefundRequestsPage';
import { FeesAndTaxPage } from '@/pages/settings/FeesAndTaxPage';
import { PaymentProvidersPage } from '@/pages/settings/PaymentProvidersPage';
import { IntegrationConnectionPage } from '@/pages/settings/IntegrationConnectionPage';
import { SupportChatCredentialsPage } from '@/pages/settings/SupportChatCredentialsPage';
import { CouponsPage } from '@/pages/coupons/CouponsPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';
import { TicketListPage } from '@/pages/support/TicketListPage';
import { TicketDetailPage } from '@/pages/support/TicketDetailPage';
import { AuditLogsPage } from '@/pages/audit/AuditLogsPage';
import { RolesPage } from '@/pages/roles/RolesPage';
import { PlatformSettingsPage } from '@/pages/settings/PlatformSettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Toaster />
        <BrowserRouter>
          <Routes>
            {/* Auth Routes */}
            <Route path="/admin/login" element={<LoginPage />} />
            <Route path="/admin/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
            <Route path="/admin/two-factor-setup" element={<TwoFactorSetupPage />} />

            {/* Protected Admin Console Routes */}
            <Route element={<AppLayout />}>
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route path="/admin/profile" element={<ProfilePage />} />

              {/* Campaign Moderation */}
              <Route path="/admin/campaigns" element={<CampaignListPage />} />
              <Route path="/admin/campaigns/:uuid" element={<CampaignDetailPage />} />
              <Route path="/admin/campaigns/sync-failed" element={<SyncFailedPage />} />
              <Route path="/admin/platforms" element={<PlatformsPage />} />
              <Route path="/admin/platforms/new" element={<PlatformFormPage />} />
              <Route path="/admin/platforms/:id/edit" element={<PlatformFormPage />} />
              <Route path="/admin/campaign-types" element={<CampaignTypesPage />} />
              <Route path="/admin/campaign-types/new" element={<CampaignTypeFormPage />} />
              <Route path="/admin/campaign-types/:id/edit" element={<CampaignTypeFormPage />} />
              <Route path="/admin/tutorials" element={<TutorialsPage />} />
              <Route path="/admin/tutorials/new" element={<TutorialFormPage />} />
              <Route path="/admin/tutorials/:id/edit" element={<TutorialFormPage />} />
              <Route path="/admin/referrals" element={<ReferralsPage />} />

              {/* Advertisers & Wallets */}
              <Route path="/admin/users" element={<UserListPage />} />
              <Route path="/admin/users/:id" element={<UserDetailPage />} />
              <Route path="/admin/wallets/:id" element={<WalletDetailPage />} />
              <Route path="/admin/wallet-fundings" element={<WalletFundingsPage />} />
              <Route path="/admin/withdrawals" element={<WithdrawalsPage />} />
              <Route path="/admin/refund-requests" element={<RefundRequestsPage />} />

              {/* Marketing, Rates, Reports */}
              <Route path="/admin/settings/fees-tax" element={<FeesAndTaxPage />} />
              <Route path="/admin/settings/payment-providers" element={<PaymentProvidersPage />} />
              <Route path="/admin/settings/integration-connection" element={<IntegrationConnectionPage />} />
              <Route path="/admin/settings/support-chat-credentials" element={<SupportChatCredentialsPage />} />
              <Route path="/admin/coupons" element={<CouponsPage />} />
              <Route path="/admin/reports" element={<ReportsPage />} />

              {/* Support & Administration */}
              <Route path="/admin/support-tickets" element={<TicketListPage />} />
              <Route path="/admin/support-tickets/:id" element={<TicketDetailPage />} />
              <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
              <Route path="/admin/roles" element={<RolesPage />} />
              <Route path="/admin/settings" element={<PlatformSettingsPage />} />
            </Route>

            {/* Root Redirects */}
            <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
