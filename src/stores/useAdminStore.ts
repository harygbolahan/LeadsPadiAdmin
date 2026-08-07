import { create } from 'zustand';
import type {
  AdminUser,
  Role,
  Permission,
  Campaign,
  CampaignType,
  Organization,
  Transaction,
  WalletFunding,
  Withdrawal,
  RefundRequest,
  Invoice,
  FeeComponent,
  TaxSetting,
  Coupon,
  SupportTicket,
  AuditLog,
  PlatformSetting,
  ApiToken,
} from '@/types/admin';

// Seeded Roles
export const MOCK_ROLES: Role[] = [
  {
    id: 1,
    name: 'Super Admin',
    permissions: [
      'campaigns.approve',
      'campaigns.view',
      'advertisers.view',
      'advertisers.manage',
      'wallets.view',
      'wallets.adjust',
      'withdrawals.review',
      'coupons.manage',
      'settings.manage',
      'roles.manage',
      'support.manage',
      'audit_logs.view',
      'reports.view',
    ],
    assigned_users_count: 2,
    is_system: true,
  },
  {
    id: 2,
    name: 'Finance',
    permissions: [
      'wallets.view',
      'wallets.adjust',
      'withdrawals.review',
      'coupons.manage',
      'reports.view',
      'advertisers.view',
    ],
    assigned_users_count: 4,
    is_system: true,
  },
  {
    id: 3,
    name: 'Moderator',
    permissions: ['campaigns.view', 'campaigns.approve', 'advertisers.view'],
    assigned_users_count: 6,
    is_system: true,
  },
  {
    id: 4,
    name: 'Support',
    permissions: ['support.manage', 'campaigns.view', 'advertisers.view'],
    assigned_users_count: 3,
    is_system: true,
  },
];

// Initial Admin User
const MOCK_ADMIN: AdminUser = {
  id: 101,
  name: 'Babalola Gbolahan',
  email: 'admin@campaignhq.ng',
  role: MOCK_ROLES[0],
  two_factor_enabled: true,
  two_factor_secret: 'JBSWY3DPEHPK3PXP',
  created_at: '2025-01-10T08:00:00Z',
};

// Initial API Sessions Tokens
const MOCK_API_TOKENS: ApiToken[] = [
  {
    id: 'tok_1',
    name: 'Chrome Windows - Admin Workstation',
    last_used_at: '2026-08-08T00:15:00Z',
    expires_at: '2026-09-08T00:00:00Z',
    is_current: true,
    created_at: '2026-08-01T09:00:00Z',
  },
  {
    id: 'tok_2',
    name: 'Safari macOS - Mobile MacBook',
    last_used_at: '2026-08-05T14:22:00Z',
    expires_at: '2026-09-05T00:00:00Z',
    is_current: false,
    created_at: '2026-07-20T11:30:00Z',
  },
  {
    id: 'tok_3',
    name: 'CampaignHQ CLI Tool',
    last_used_at: '2026-07-30T18:45:00Z',
    expires_at: '2026-10-01T00:00:00Z',
    is_current: false,
    created_at: '2026-06-15T10:00:00Z',
  },
];

// Initial Organizations
const MOCK_ORGANIZATIONS: Organization[] = [
  {
    id: 1,
    name: 'Paystack Global Ltd',
    slug: 'paystack-global',
    member_email: 'marketing@paystack.com',
    wallet_balance_cents: 450000000, // ₦4,500,000.00
    credit_limit_cents: 1000000000, // ₦10,000,000.00
    billing_mode: 'invoice',
    status: 'active',
    campaigns_count: 14,
    members_count: 8,
    created_at: '2025-02-14T10:00:00Z',
  },
  {
    id: 2,
    name: 'Kuda Microfinance Bank',
    slug: 'kuda-bank',
    member_email: 'growth@kuda.com',
    wallet_balance_cents: 185000000, // ₦1,850,000.00
    credit_limit_cents: 0,
    billing_mode: 'wallet',
    status: 'active',
    campaigns_count: 9,
    members_count: 5,
    created_at: '2025-03-01T12:00:00Z',
  },
  {
    id: 3,
    name: 'Flutterwave Inc',
    slug: 'flutterwave',
    member_email: 'ads@flutterwave.com',
    wallet_balance_cents: 820000000, // ₦8,200,000.00
    credit_limit_cents: 2000000000, // ₦20,000,000.00
    billing_mode: 'invoice',
    status: 'active',
    campaigns_count: 22,
    members_count: 12,
    created_at: '2025-01-20T09:30:00Z',
  },
  {
    id: 4,
    name: 'Moniepoint Microfinance',
    slug: 'moniepoint',
    member_email: 'campaigns@moniepoint.com',
    wallet_balance_cents: 95000000, // ₦950,000.00
    credit_limit_cents: 0,
    billing_mode: 'wallet',
    status: 'active',
    campaigns_count: 6,
    members_count: 4,
    created_at: '2025-04-10T14:15:00Z',
  },
  {
    id: 5,
    name: 'Chowdeck Delivery',
    slug: 'chowdeck',
    member_email: 'promo@chowdeck.com',
    wallet_balance_cents: 12000000, // ₦120,000.00
    credit_limit_cents: 0,
    billing_mode: 'wallet',
    status: 'suspended',
    campaigns_count: 3,
    members_count: 2,
    created_at: '2025-05-18T16:40:00Z',
  },
];

// Initial Campaigns
const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: 'cmp_9801a1',
    title: 'Paystack Merchant Signups Q3 Nationwide Push',
    organization_id: 1,
    organization_name: 'Paystack Global Ltd',
    type_slug: 'x-follows',
    type_display_name: 'X (Twitter) Follows',
    platform: 'X (Twitter)',
    unit_price_cents: 25000, // ₦250.00 per unit
    total_units: 10000,
    completed_units: 6420,
    total_budget_cents: 250000000, // ₦2,500,000.00
    spend_cents: 160500000,
    status: 'active',
    created_at: '2026-08-01T10:00:00Z',
    assets: [
      {
        id: 'ast_1',
        type: 'url',
        title: 'Target Profile URL',
        url: 'https://x.com/paystack',
        status: 'approved',
      },
      {
        id: 'ast_2',
        type: 'image',
        title: 'Campaign Banner Graphic',
        url: 'https://images.unsplash.com/photo-1556742049-0a67daf40026?auto=format&fit=crop&w=600&q=80',
        status: 'approved',
      },
    ],
    sync_logs: [
      { id: 'sl_1', timestamp: '2026-08-01T10:05:00Z', status: 'success', message: 'Platform tracking initialized.' },
      { id: 'sl_2', timestamp: '2026-08-04T12:00:00Z', status: 'success', message: 'Batch sync complete. 6,420 engagements recorded.' },
    ],
  },
  {
    id: 'cmp_9802b2',
    title: 'Kuda App Downloads Android Campaign',
    organization_id: 2,
    organization_name: 'Kuda Microfinance Bank',
    type_slug: 'app-installs',
    type_display_name: 'Mobile App Installs',
    platform: 'Google Play',
    unit_price_cents: 50000, // ₦500.00 per unit
    total_units: 5000,
    completed_units: 0,
    total_budget_cents: 250000000,
    spend_cents: 0,
    status: 'pending_review',
    created_at: '2026-08-07T18:30:00Z',
    assets: [
      {
        id: 'ast_3',
        type: 'url',
        title: 'Google Play Store Link',
        url: 'https://play.google.com/store/apps/details?id=com.kudabank.app',
        status: 'pending',
      },
    ],
    sync_logs: [],
  },
  {
    id: 'cmp_9803c3',
    title: 'Flutterwave Send App Launch Review',
    organization_id: 3,
    organization_name: 'Flutterwave Inc',
    type_slug: 'app-reviews',
    type_display_name: 'App Store Ratings & Reviews',
    platform: 'iOS App Store',
    unit_price_cents: 75000,
    total_units: 2000,
    completed_units: 0,
    total_budget_cents: 150000000,
    spend_cents: 0,
    status: 'pending_review',
    created_at: '2026-08-06T14:10:00Z',
    assets: [
      {
        id: 'ast_4',
        type: 'text',
        title: 'Review Guidelines Prompt',
        url: 'Use Send App for cross-border money transfer and rate 5 stars.',
        status: 'pending',
      },
    ],
    sync_logs: [],
  },
  {
    id: 'cmp_9804d4',
    title: 'Moniepoint POS Agent Network Engagement',
    organization_id: 4,
    organization_name: 'Moniepoint Microfinance',
    type_slug: 'instagram-likes',
    type_display_name: 'Instagram Post Engagements',
    platform: 'Instagram',
    unit_price_cents: 15000,
    total_units: 8000,
    completed_units: 1200,
    total_budget_cents: 120000000,
    spend_cents: 18000000,
    status: 'sync_failed',
    created_at: '2026-08-05T09:00:00Z',
    assets: [
      {
        id: 'ast_5',
        type: 'url',
        title: 'Instagram Post URL',
        url: 'https://instagram.com/p/C8xyz123',
        status: 'approved',
      },
    ],
    sync_logs: [
      { id: 'sl_3', timestamp: '2026-08-06T11:20:00Z', status: 'failed', message: 'API Rate Limit exceeded on Instagram webhook handler.' },
    ],
  },
  {
    id: 'cmp_9805e5',
    title: 'Chowdeck Promo Voucher Reel Distribution',
    organization_id: 5,
    organization_name: 'Chowdeck Delivery',
    type_slug: 'tiktok-views',
    type_display_name: 'TikTok Video Views',
    platform: 'TikTok',
    unit_price_cents: 10000,
    total_units: 20000,
    completed_units: 0,
    total_budget_cents: 200000000,
    spend_cents: 0,
    status: 'rejected',
    rejection_reason: 'Asset text violates platform policies regarding unauthorized coupon distributions.',
    created_at: '2026-08-02T16:00:00Z',
    assets: [
      {
        id: 'ast_6',
        type: 'video',
        title: 'Promo Video Reel',
        url: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
        status: 'rejected',
        rejection_reason: 'Unverified promo claims in video narration.',
      },
    ],
    sync_logs: [],
  },
];

// Campaign Types
const MOCK_CAMPAIGN_TYPES: CampaignType[] = [
  {
    slug: 'x-follows',
    platform: 'X (Twitter)',
    action: 'Follow Account',
    display_name: 'X (Twitter) Follows',
    description: 'Direct follower growth on X platform accounts.',
    icon: 'Twitter',
    unit_label: 'Follower',
    default_unit_price_cents: 25000,
    min_unit_price_cents: 15000,
    max_unit_price_cents: 100000,
    required_fields_schema: JSON.stringify({ handle: { type: 'string', required: true } }, null, 2),
    requires_asset: true,
    sort_order: 1,
    enabled: true,
  },
  {
    slug: 'app-installs',
    platform: 'Android / iOS',
    action: 'Download & Install',
    display_name: 'Mobile App Installs',
    description: 'Verified mobile app installations from Play Store or App Store.',
    icon: 'Smartphone',
    unit_label: 'Install',
    default_unit_price_cents: 50000,
    min_unit_price_cents: 30000,
    max_unit_price_cents: 250000,
    required_fields_schema: JSON.stringify({ package_name: { type: 'string', required: true } }, null, 2),
    requires_asset: true,
    sort_order: 2,
    enabled: true,
  },
  {
    slug: 'app-reviews',
    platform: 'App Store / Play Store',
    action: 'Rate & Review',
    display_name: 'App Store Ratings & Reviews',
    description: 'User ratings and constructive app store reviews.',
    icon: 'Star',
    unit_label: 'Review',
    default_unit_price_cents: 75000,
    min_unit_price_cents: 50000,
    max_unit_price_cents: 350000,
    required_fields_schema: JSON.stringify({ app_link: { type: 'string', required: true } }, null, 2),
    requires_asset: false,
    sort_order: 3,
    enabled: true,
  },
  {
    slug: 'instagram-likes',
    platform: 'Instagram',
    action: 'Like & Engage',
    display_name: 'Instagram Post Engagements',
    description: 'Likes and comments on Instagram posts, reels, and stories.',
    icon: 'Instagram',
    unit_label: 'Engagement',
    default_unit_price_cents: 15000,
    min_unit_price_cents: 10000,
    max_unit_price_cents: 75000,
    required_fields_schema: JSON.stringify({ post_url: { type: 'string', required: true } }, null, 2),
    requires_asset: true,
    sort_order: 4,
    enabled: true,
  },
  {
    slug: 'tiktok-views',
    platform: 'TikTok',
    action: 'Watch & Share',
    display_name: 'TikTok Video Views',
    description: 'High completion rate video views and shares on TikTok.',
    icon: 'Video',
    unit_label: 'View',
    default_unit_price_cents: 10000,
    min_unit_price_cents: 5000,
    max_unit_price_cents: 50000,
    required_fields_schema: JSON.stringify({ video_url: { type: 'string', required: true } }, null, 2),
    requires_asset: true,
    sort_order: 5,
    enabled: true,
  },
];

// Wallet Fundings
const MOCK_FUNDINGS: WalletFunding[] = [
  {
    id: 'fnd_101',
    organization_id: 2,
    organization_name: 'Kuda Microfinance Bank',
    amount_cents: 500000000, // ₦5,000,000.00
    proof_url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    reference: 'REF-GTB-20260807-00912',
    status: 'pending',
    created_at: '2026-08-07T15:20:00Z',
  },
  {
    id: 'fnd_102',
    organization_id: 4,
    organization_name: 'Moniepoint Microfinance',
    amount_cents: 250000000, // ₦2,500,000.00
    proof_url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    reference: 'REF-UBA-20260806-00441',
    status: 'pending',
    created_at: '2026-08-06T11:05:00Z',
  },
  {
    id: 'fnd_103',
    organization_id: 1,
    organization_name: 'Paystack Global Ltd',
    amount_cents: 1000000000,
    proof_url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    reference: 'REF-ZEN-20260801-00101',
    status: 'confirmed',
    created_at: '2026-08-01T09:00:00Z',
  },
];

// Withdrawals
const MOCK_WITHDRAWALS: Withdrawal[] = [
  {
    id: 'wth_701',
    organization_id: 3,
    organization_name: 'Flutterwave Inc',
    amount_cents: 150000000, // ₦1,500,000.00
    bank_name: 'Access Bank Nigeria',
    account_number: '0123456789',
    account_name: 'Flutterwave Operating Account',
    status: 'pending',
    created_at: '2026-08-07T17:15:00Z',
  },
  {
    id: 'wth_702',
    organization_id: 2,
    organization_name: 'Kuda Microfinance Bank',
    amount_cents: 80000000, // ₦800,000.00
    bank_name: 'Guaranty Trust Bank (GTB)',
    account_number: '0987654321',
    account_name: 'Kuda Marketing Escrow',
    status: 'approved',
    created_at: '2026-08-06T14:00:00Z',
  },
  {
    id: 'wth_703',
    organization_id: 4,
    organization_name: 'Moniepoint Microfinance',
    amount_cents: 35000000,
    bank_name: 'First Bank of Nigeria',
    account_number: '1122334455',
    account_name: 'Moniepoint Payout Account',
    status: 'paid',
    created_at: '2026-08-04T10:30:00Z',
  },
];

// Refund Requests
const MOCK_REFUND_REQUESTS: RefundRequest[] = [
  {
    id: 'ref_301',
    funding_id: 'fnd_102',
    organization_name: 'Moniepoint Microfinance',
    amount_cents: 50000000, // ₦500,000.00
    reason: 'Duplicate wire transfer processed in error by finance operator.',
    status: 'pending',
    created_at: '2026-08-07T09:45:00Z',
  },
];

// Transactions
const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx_5501',
    wallet_id: 1,
    organization_id: 1,
    organization_name: 'Paystack Global Ltd',
    type: 'credit',
    amount_cents: 1000000000,
    description: 'Bank Wire Transfer Funding (REF-ZEN-20260801-00101)',
    reference: 'TX-FUND-001',
    created_at: '2026-08-01T09:05:00Z',
  },
  {
    id: 'tx_5502',
    wallet_id: 1,
    organization_id: 1,
    organization_name: 'Paystack Global Ltd',
    type: 'debit',
    amount_cents: 160500000,
    description: 'Campaign Spend Deduction: cmp_9801a1',
    reference: 'TX-CMP-9801',
    created_at: '2026-08-04T12:00:00Z',
  },
  {
    id: 'tx_5503',
    wallet_id: 2,
    organization_id: 2,
    organization_name: 'Kuda Microfinance Bank',
    type: 'adjustment',
    amount_cents: 20000000,
    description: 'Admin Manual Credit Adjustment (Reason: Promotional Bonus Credit)',
    reference: 'TX-ADJ-9921',
    created_at: '2026-08-05T14:30:00Z',
  },
];

// Invoices
const MOCK_INVOICES: Invoice[] = [
  {
    id: 'inv_8801',
    organization_id: 1,
    amount_cents: 500000000, // ₦5,000,000.00
    due_date: '2026-08-30',
    status: 'unpaid',
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'inv_8802',
    organization_id: 3,
    amount_cents: 1200000000, // ₦12,000,000.00
    due_date: '2026-08-15',
    status: 'paid',
    created_at: '2026-07-15T00:00:00Z',
  },
];

// Fee Components
const MOCK_FEE_COMPONENTS: FeeComponent[] = [
  { id: 'fee_1', name: 'Platform Base Commission', rate_percent: 7.5, enabled: true },
  { id: 'fee_2', name: 'Network Infrastructure Fee', rate_percent: 2.5, enabled: true },
  { id: 'fee_3', name: 'Express Moderation Handling', rate_percent: 1.5, enabled: false },
];

// Tax Setting
const MOCK_TAX_SETTING: TaxSetting = {
  enabled: true,
  label: 'VAT (Value Added Tax)',
  rate_percent: 7.5,
};

// Coupons
const MOCK_COUPONS: Coupon[] = [
  {
    id: 'cpn_1',
    code: 'NAIRA2026',
    type: 'percentage_discount',
    value: 10, // 10% off
    min_funding_cents: 50000000, // ₦500,000.00
    max_redemptions_total: 100,
    max_redemptions_per_org: 1,
    redemptions_count: 24,
    starts_at: '2026-08-01T00:00:00Z',
    expires_at: '2026-12-31T23:59:59Z',
    enabled: true,
  },
  {
    id: 'cpn_2',
    code: 'KUDAWELCOME',
    type: 'fixed_bonus',
    value: 5000000, // ₦50,000 bonus
    min_funding_cents: 20000000,
    max_redemptions_total: 50,
    max_redemptions_per_org: 1,
    redemptions_count: 12,
    starts_at: '2026-07-01T00:00:00Z',
    expires_at: '2026-09-30T23:59:59Z',
    enabled: true,
  },
];

// Support Tickets
const MOCK_TICKETS: SupportTicket[] = [
  {
    id: 'tkt_401',
    organization_id: 2,
    organization_name: 'Kuda Microfinance Bank',
    subject: 'Delay in campaign asset moderation approval',
    priority: 'high',
    status: 'open',
    assigned_admin_id: 101,
    assigned_admin_name: 'Babalola Gbolahan',
    created_at: '2026-08-07T16:00:00Z',
    updated_at: '2026-08-07T16:00:00Z',
    messages: [
      {
        id: 'msg_1',
        sender_type: 'user',
        sender_name: 'Kuda Growth Manager',
        content: 'Hi Support, our Android install campaign has been pending review for 24 hours. Can this be prioritized?',
        created_at: '2026-08-07T16:00:00Z',
      },
    ],
  },
  {
    id: 'tkt_402',
    organization_id: 4,
    organization_name: 'Moniepoint Microfinance',
    subject: 'Webhook sync failed error code 429',
    priority: 'urgent',
    status: 'pending',
    assigned_admin_id: undefined,
    assigned_admin_name: undefined,
    created_at: '2026-08-06T12:30:00Z',
    updated_at: '2026-08-06T14:10:00Z',
    messages: [
      {
        id: 'msg_2',
        sender_type: 'user',
        sender_name: 'Moniepoint Tech Lead',
        content: 'Our campaign status shows sync_failed. We hit rate limits on Instagram endpoint.',
        created_at: '2026-08-06T12:30:00Z',
      },
      {
        id: 'msg_3',
        sender_type: 'admin',
        sender_name: 'Babalola Gbolahan',
        content: 'We have queued an engine retry. Please check the sync-failed dashboard.',
        created_at: '2026-08-06T14:10:00Z',
      },
    ],
  },
];

// Audit Logs
const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log_9001',
    causer_type: 'AdminUser',
    causer_id: '101',
    causer_name: 'Babalola Gbolahan',
    subject_type: 'Coupon',
    subject_id: 'cpn_1',
    event: 'coupon.created',
    properties_before: {},
    properties_after: { code: 'NAIRA2026', type: 'percentage_discount', value: 10, enabled: true },
    created_at: '2026-08-01T10:00:00Z',
  },
  {
    id: 'log_9002',
    causer_type: 'AdminUser',
    causer_id: '101',
    causer_name: 'Babalola Gbolahan',
    subject_type: 'Organization',
    subject_id: '1',
    event: 'credit_limit.updated',
    properties_before: { credit_limit_cents: 500000000 },
    properties_after: { credit_limit_cents: 1000000000 },
    created_at: '2026-08-03T11:15:00Z',
  },
  {
    id: 'log_9003',
    causer_type: 'AdminUser',
    causer_id: '101',
    causer_name: 'Babalola Gbolahan',
    subject_type: 'TaxSetting',
    subject_id: 'global',
    event: 'tax.updated',
    properties_before: { rate_percent: 5.0 },
    properties_after: { rate_percent: 7.5 },
    created_at: '2026-08-04T15:20:00Z',
  },
];

// Platform Settings Registry
const MOCK_PLATFORM_SETTINGS: PlatformSetting[] = [
  { key: 'platform_name', type: 'string', description: 'Public facing platform branding name', value: 'CampaignHQ' },
  { key: 'minimum_deposit_cents', type: 'integer', description: 'Minimum required wire deposit in cents', value: 5000000 }, // ₦50,000
  { key: 'auto_approve_verified_advertisers', type: 'boolean', description: 'Automatically approve campaigns from tier-1 advertisers', value: false },
  { key: 'maintenance_mode', type: 'boolean', description: 'Put platform in read-only maintenance window', value: false },
  { key: 'support_email_notifications', type: 'string', description: 'Escalation email dispatch list', value: 'escalations@campaignhq.ng' },
];

interface AdminStoreState {
  currentAdmin: AdminUser | null;
  activeRoleOverride: Role | null;
  apiTokens: ApiToken[];
  roles: Role[];
  organizations: Organization[];
  campaigns: Campaign[];
  campaignTypes: CampaignType[];
  fundings: WalletFunding[];
  withdrawals: Withdrawal[];
  refundRequests: RefundRequest[];
  transactions: Transaction[];
  invoices: Invoice[];
  feeComponents: FeeComponent[];
  taxSetting: TaxSetting;
  coupons: Coupon[];
  supportTickets: SupportTicket[];
  auditLogs: AuditLog[];
  platformSettings: PlatformSetting[];

  // Action Helpers
  setActiveRoleOverride: (role: Role | null) => void;
  toggle2FA: (enabled: boolean) => void;
  revokeApiToken: (id: string) => void;
  approveCampaign: (id: string) => void;
  rejectCampaign: (id: string, reason: string) => void;
  cancelCampaign: (id: string) => void;
  retryCampaignSync: (id: string) => void;
  reviewAsset: (campaignId: string, assetId: string, status: 'approved' | 'rejected', reason?: string) => void;
  createCampaignType: (data: Partial<CampaignType>) => void;
  updateCampaignType: (slug: string, data: Partial<CampaignType>) => void;
  toggleCampaignType: (slug: string) => void;
  toggleOrgSuspension: (id: number) => void;
  toggleOrgBillingMode: (id: number, mode: 'wallet' | 'invoice') => void;
  updateOrgCreditLimit: (id: number, limitCents: number) => void;
  adjustWalletBalance: (orgId: number, amountCents: number, type: 'credit' | 'debit', reason: string) => void;
  confirmFunding: (id: string) => void;
  rejectFunding: (id: string, reason: string) => void;
  approveWithdrawal: (id: string) => void;
  rejectWithdrawal: (id: string) => void;
  markWithdrawalPaid: (id: string) => void;
  voidInvoice: (id: string) => void;
  markInvoicePaid: (id: string) => void;
  updateFeeComponent: (id: string, rate: number, enabled: boolean) => void;
  updateTaxSetting: (tax: TaxSetting) => void;
  createCoupon: (coupon: Partial<Coupon>) => void;
  updateCoupon: (id: string, patch: Partial<Coupon>) => void;
  deleteCoupon: (id: string) => void;
  assignTicket: (ticketId: string, adminId: number, adminName: string) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  addTicketMessage: (ticketId: string, content: string) => void;
  createRole: (role: Omit<Role, 'id' | 'assigned_users_count'>) => void;
  updateRolePermissions: (roleId: number, permissions: Permission[]) => void;
  deleteRole: (roleId: number) => void;
  updatePlatformSettings: (updated: Record<string, any>) => void;
}

export const useAdminStore = create<AdminStoreState>((set) => ({
  currentAdmin: MOCK_ADMIN,
  activeRoleOverride: null,
  apiTokens: MOCK_API_TOKENS,
  roles: MOCK_ROLES,
  organizations: MOCK_ORGANIZATIONS,
  campaigns: MOCK_CAMPAIGNS,
  campaignTypes: MOCK_CAMPAIGN_TYPES,
  fundings: MOCK_FUNDINGS,
  withdrawals: MOCK_WITHDRAWALS,
  refundRequests: MOCK_REFUND_REQUESTS,
  transactions: MOCK_TRANSACTIONS,
  invoices: MOCK_INVOICES,
  feeComponents: MOCK_FEE_COMPONENTS,
  taxSetting: MOCK_TAX_SETTING,
  coupons: MOCK_COUPONS,
  supportTickets: MOCK_TICKETS,
  auditLogs: MOCK_AUDIT_LOGS,
  platformSettings: MOCK_PLATFORM_SETTINGS,

  setActiveRoleOverride: (role) => set({ activeRoleOverride: role }),
  toggle2FA: (enabled) =>
    set((s) => ({
      currentAdmin: s.currentAdmin ? { ...s.currentAdmin, two_factor_enabled: enabled } : null,
    })),
  revokeApiToken: (id) => set((s) => ({ apiTokens: s.apiTokens.filter((t) => t.id !== id) })),

  approveCampaign: (id) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, status: 'approved' } : c)),
    })),
  rejectCampaign: (id, reason) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) =>
        c.id === id ? { ...c, status: 'rejected', rejection_reason: reason } : c
      ),
    })),
  cancelCampaign: (id) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, status: 'cancelled' } : c)),
    })),
  retryCampaignSync: (id) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) =>
        c.id === id
          ? {
              ...c,
              status: 'active',
              sync_logs: [
                ...c.sync_logs,
                { id: `sl_${Date.now()}`, timestamp: new Date().toISOString(), status: 'success', message: 'Manual sync retry initiated by admin.' },
              ],
            }
          : c
      ),
    })),
  reviewAsset: (campaignId, assetId, status, reason) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              assets: c.assets.map((a) =>
                a.id === assetId ? { ...a, status, rejection_reason: reason } : a
              ),
            }
          : c
      ),
    })),

  createCampaignType: (data) =>
    set((s) => ({
      campaignTypes: [
        ...s.campaignTypes,
        {
          slug: data.slug || 'new-type',
          platform: data.platform || 'General',
          action: data.action || 'Custom Action',
          display_name: data.display_name || 'New Type',
          description: data.description || '',
          icon: data.icon || 'Sparkles',
          unit_label: data.unit_label || 'Unit',
          default_unit_price_cents: data.default_unit_price_cents || 10000,
          min_unit_price_cents: data.min_unit_price_cents || 5000,
          max_unit_price_cents: data.max_unit_price_cents || 50000,
          required_fields_schema: data.required_fields_schema || '{}',
          requires_asset: data.requires_asset ?? true,
          sort_order: s.campaignTypes.length + 1,
          enabled: true,
        },
      ],
    })),

  updateCampaignType: (slug, data) =>
    set((s) => ({
      campaignTypes: s.campaignTypes.map((t) => (t.slug === slug ? { ...t, ...data } : t)),
    })),

  toggleCampaignType: (slug) =>
    set((s) => ({
      campaignTypes: s.campaignTypes.map((t) => (t.slug === slug ? { ...t, enabled: !t.enabled } : t)),
    })),

  toggleOrgSuspension: (id) =>
    set((s) => ({
      organizations: s.organizations.map((o) =>
        o.id === id ? { ...o, status: o.status === 'active' ? 'suspended' : 'active' } : o
      ),
    })),

  toggleOrgBillingMode: (id, mode) =>
    set((s) => ({
      organizations: s.organizations.map((o) => (o.id === id ? { ...o, billing_mode: mode } : o)),
    })),

  updateOrgCreditLimit: (id, limitCents) =>
    set((s) => ({
      organizations: s.organizations.map((o) => (o.id === id ? { ...o, credit_limit_cents: limitCents } : o)),
    })),

  adjustWalletBalance: (orgId, amountCents, type, reason) =>
    set((s) => {
      const org = s.organizations.find((o) => o.id === orgId);
      if (!org) return s;
      const delta = type === 'credit' ? amountCents : -amountCents;
      const newBal = Math.max(0, org.wallet_balance_cents + delta);

      const newTx: Transaction = {
        id: `tx_${Date.now()}`,
        wallet_id: orgId,
        organization_id: orgId,
        organization_name: org.name,
        type: 'adjustment',
        amount_cents: amountCents,
        description: `Admin Balance Adjustment (${type.toUpperCase()}): ${reason}`,
        reference: `ADJ-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      return {
        organizations: s.organizations.map((o) =>
          o.id === orgId ? { ...o, wallet_balance_cents: newBal } : o
        ),
        transactions: [newTx, ...s.transactions],
      };
    }),

  confirmFunding: (id) =>
    set((s) => {
      const funding = s.fundings.find((f) => f.id === id);
      if (!funding) return s;
      return {
        fundings: s.fundings.map((f) => (f.id === id ? { ...f, status: 'confirmed' } : f)),
        organizations: s.organizations.map((o) =>
          o.id === funding.organization_id
            ? { ...o, wallet_balance_cents: o.wallet_balance_cents + funding.amount_cents }
            : o
        ),
      };
    }),

  rejectFunding: (id, reason) =>
    set((s) => ({
      fundings: s.fundings.map((f) =>
        f.id === id ? { ...f, status: 'rejected', rejection_reason: reason } : f
      ),
    })),

  approveWithdrawal: (id) =>
    set((s) => ({
      withdrawals: s.withdrawals.map((w) => (w.id === id ? { ...w, status: 'approved' } : w)),
    })),

  rejectWithdrawal: (id) =>
    set((s) => ({
      withdrawals: s.withdrawals.map((w) => (w.id === id ? { ...w, status: 'rejected' } : w)),
    })),

  markWithdrawalPaid: (id) =>
    set((s) => ({
      withdrawals: s.withdrawals.map((w) => (w.id === id ? { ...w, status: 'paid' } : w)),
    })),

  voidInvoice: (id) =>
    set((s) => ({
      invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, status: 'void' } : inv)),
    })),

  markInvoicePaid: (id) =>
    set((s) => ({
      invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, status: 'paid' } : inv)),
    })),

  updateFeeComponent: (id, rate, enabled) =>
    set((s) => ({
      feeComponents: s.feeComponents.map((f) =>
        f.id === id ? { ...f, rate_percent: rate, enabled } : f
      ),
    })),

  updateTaxSetting: (tax) => set({ taxSetting: tax }),

  createCoupon: (data) =>
    set((s) => ({
      coupons: [
        {
          id: `cpn_${Date.now()}`,
          code: data.code || 'PROMO',
          type: data.type || 'percentage_discount',
          value: data.value || 10,
          min_funding_cents: data.min_funding_cents,
          max_redemptions_total: data.max_redemptions_total || 100,
          max_redemptions_per_org: data.max_redemptions_per_org || 1,
          redemptions_count: 0,
          starts_at: data.starts_at || new Date().toISOString(),
          expires_at: data.expires_at || new Date(Date.now() + 86400000 * 30).toISOString(),
          enabled: data.enabled ?? true,
        },
        ...s.coupons,
      ],
    })),

  updateCoupon: (id, patch) =>
    set((s) => ({
      coupons: s.coupons.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })),

  deleteCoupon: (id) => set((s) => ({ coupons: s.coupons.filter((c) => c.id !== id) })),

  assignTicket: (ticketId, adminId, adminName) =>
    set((s) => ({
      supportTickets: s.supportTickets.map((t) =>
        t.id === ticketId
          ? { ...t, assigned_admin_id: adminId, assigned_admin_name: adminName, updated_at: new Date().toISOString() }
          : t
      ),
    })),

  updateTicketStatus: (ticketId, status) =>
    set((s) => ({
      supportTickets: s.supportTickets.map((t) =>
        t.id === ticketId ? { ...t, status, updated_at: new Date().toISOString() } : t
      ),
    })),

  addTicketMessage: (ticketId, content) =>
    set((s) => ({
      supportTickets: s.supportTickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              updated_at: new Date().toISOString(),
              messages: [
                ...t.messages,
                {
                  id: `msg_${Date.now()}`,
                  sender_type: 'admin',
                  sender_name: s.currentAdmin?.name || 'Admin',
                  content,
                  created_at: new Date().toISOString(),
                },
              ],
            }
          : t
      ),
    })),

  createRole: (data) =>
    set((s) => ({
      roles: [
        ...s.roles,
        {
          id: s.roles.length + 1,
          name: data.name,
          permissions: data.permissions,
          assigned_users_count: 0,
        },
      ],
    })),

  updateRolePermissions: (roleId, permissions) =>
    set((s) => ({
      roles: s.roles.map((r) => (r.id === roleId ? { ...r, permissions } : r)),
    })),

  deleteRole: (roleId) => set((s) => ({ roles: s.roles.filter((r) => r.id !== roleId) })),

  updatePlatformSettings: (updated) =>
    set((s) => ({
      platformSettings: s.platformSettings.map((item) =>
        updated[item.key] !== undefined ? { ...item, value: updated[item.key] } : item
      ),
    })),
}));
