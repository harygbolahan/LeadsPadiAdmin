export type Permission =
  | 'campaigns.approve'
  | 'campaigns.view'
  | 'users.view'
  | 'users.manage'
  | 'wallets.view'
  | 'wallets.adjust'
  | 'withdrawals.review'
  | 'coupons.manage'
  | 'settings.manage'
  | 'roles.manage'
  | 'support.manage'
  | 'audit_logs.view'
  | 'reports.view'
  | 'tutorials.manage'
  | 'referrals.manage';

export const ALL_PERMISSIONS: { key: Permission; label: string; description: string }[] = [
  { key: 'campaigns.view', label: 'View Campaigns', description: 'Can view campaigns' },
  { key: 'campaigns.approve', label: 'Approve Campaigns', description: 'Can approve, reject, cancel, and retry-sync campaigns' },
  { key: 'users.view', label: 'View Users', description: 'Can view advertiser user accounts' },
  { key: 'users.manage', label: 'Manage Users', description: 'Can suspend users, change billing mode, edit credit limits' },
  { key: 'wallets.view', label: 'View Wallets', description: 'Can view wallet balances and transactions' },
  { key: 'wallets.adjust', label: 'Adjust Wallets', description: 'Can credit/debit balances and freeze wallets' },
  { key: 'withdrawals.review', label: 'Review Withdrawals', description: 'Can approve, reject, or mark paid withdrawals' },
  { key: 'coupons.manage', label: 'Manage Coupons', description: 'Can create, edit, and delete promo coupons' },
  { key: 'settings.manage', label: 'Manage Settings', description: 'Can manage platform settings, campaign types, fee components, and tax' },
  { key: 'roles.manage', label: 'Manage Roles', description: 'Can manage roles, permissions, and admin assignments' },
  { key: 'support.manage', label: 'Manage Support', description: 'Can handle support tickets and reply' },
  { key: 'audit_logs.view', label: 'View Audit Logs', description: 'Can view system audit trails and state diffs' },
  { key: 'reports.view', label: 'View Reports', description: 'Can view financial revenue & reconciliation reports' },
  { key: 'tutorials.manage', label: 'Manage Tutorials', description: 'Can create, edit, and delete user-facing tutorial content' },
  { key: 'referrals.manage', label: 'Manage Referrals', description: 'Can view referral activity and approve/reject payout requests' },
];

export interface Role {
  id: number;
  name: string;
  permissions: Permission[];
  /** Absent (not `0`) on the create/update-permissions responses — those paths don't eager-load the count. */
  users_count?: number;
  created_at?: string;
}

export const SYSTEM_ROLE_NAMES = ['Super Admin', 'Finance', 'Moderator', 'Support'] as const;

export type TransactionType =
  | 'funding'
  | 'platform_fee'
  | 'tax'
  | 'reservation'
  | 'spend'
  | 'release'
  | 'correction'
  | 'manual_adjustment'
  | 'withdrawal'
  | 'refund'
  | 'coupon_credit';

/** Raw dump nested inside GET /wallets/{wallet} — distinct shape from WalletTransactionResource returned by GET /wallets/{wallet}/transactions. */
export interface WalletTransactionRaw {
  id: number;
  uuid: string;
  wallet_id: number;
  event_reference: string;
  type: TransactionType;
  balance_type: 'available' | 'reserved';
  direction: 'credit' | 'debit';
  amount_cents: number;
  campaign_id: number | null;
  reason: string | null;
  balance_after_cents: number;
  created_at: string;
}

export interface Wallet {
  id: number;
  uuid: string;
  user_id: number;
  currency_code: string;
  available_balance_cents: number;
  reserved_balance_cents: number;
  lifetime_funded_cents: number;
  lifetime_spent_cents: number;
  is_frozen: boolean;
  created_at: string;
  updated_at: string;
  user?: AdminUserDetail;
  /** Raw dump of the 10 most recent transactions, nested-in-show shape — see WalletTransaction for the dedicated-endpoint shape, they differ. */
  transactions?: WalletTransactionRaw[];
}

/**
 * Raw Eloquent dump — GET /admin/users, GET /admin/users/{user}, and the credit-limit
 * patch all return this shape (id is the internal int PK, use uuid for route params).
 * The billing/company fields used to live on the now-removed Organization model —
 * they were merged directly onto User in the org-removal migration, one advertiser
 * account per person.
 */
export interface AdminUserDetail {
  id: number;
  uuid: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  billing_mode: 'wallet' | 'invoice';
  invoice_credit_limit_cents: number | null;
  currency_code: string;
  company_registration_number: string | null;
  company_address: string | null;
  tax_id: string | null;
  trust_level: string;
  is_suspended: boolean;
  email_verified_at: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  wallet?: Wallet;
  /** Active campaigns only (list/show both filter to `status = active`) — not a total count. */
  campaigns_count?: number;
  /** Issued invoices only (`show` filters to `status = issued`) — absent on the list endpoint. */
  invoices_count?: number;
}

/** Curated UserResource — suspend/unsuspend/billing-mode return this instead of the raw shape above; `id` here IS the uuid, and it omits company/trust/credit-limit/wallet fields the raw dump has. */
export interface AdminUserActionResult {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  email_verified_at: string | null;
  two_factor_enabled: boolean;
  currency_code: string;
  billing_mode: 'wallet' | 'invoice';
  is_suspended: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export type CampaignStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'syncing'
  | 'active'
  | 'paused'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'sync_failed';

export interface Platform {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  is_enabled: boolean;
  /** Read-only — TaskFarm's TaskCategory.uuid, set the instant this Platform is pushed. */
  integration_category_uuid: string | null;
  /** Read-only — why the last push to TaskFarm failed; present only while the platform is unsynced. */
  sync_error?: string | null;
}

export interface CampaignType {
  id: string;
  slug: string;
  platform_id: string;
  platform: Platform | null;
  action: string;
  display_name: string;
  description: string | null;
  icon: string | null;
  unit_label: string;
  default_unit_price_cents: number;
  is_enabled: boolean;
  sort_order: number;
  /** Read-only — set the instant this CampaignType is pushed to TaskFarm. */
  integration_task_type: string | null;
  /** Read-only — set the instant this CampaignType is pushed to TaskFarm. */
  integration_category_uuid: string | null;
  /** Admin-editable — cents LeadsPadi pays the fulfillment partner per unit. Null means the partner's own default rate applies. */
  payout_rate_cents: number | null;
  /** Timestamp of the last successful push to TaskFarm. */
  payout_rate_synced_at: string | null;
}

export interface Tutorial {
  id: string;
  title: string;
  slug: string;
  content_type: 'video' | 'image' | 'text';
  media_url: string | null;
  body: string | null;
  sort_order: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferralCommission {
  id: string;
  source_type: 'first_funding' | 'recurring_funding';
  amount_cents: number;
  status: 'pending' | 'claimed' | 'paid';
  referred_user?: { name: string; username: string } | null;
  referrer?: { name: string; username: string; email: string } | null;
  created_at: string;
}

export interface ReferralPayoutRequest {
  id: string;
  amount_cents: number;
  status: 'pending' | 'approved' | 'rejected';
  rejected_reason: string | null;
  user?: { name: string; username: string; email: string } | null;
  resolved_at: string | null;
  created_at: string;
}

/** Curated advertiser summary embedded on Campaign — built from the `user` relation CampaignResource already eager-loads; not a full AdminUserDetail. */
export interface CampaignAdvertiser {
  id: string;
  name: string;
  username: string;
  email: string;
  trust_level: string;
  is_suspended: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  campaign_type: CampaignType;
  user_id: string;
  advertiser: CampaignAdvertiser | null;
  target_units: number;
  completed_units: number;
  unit_price_cents: number;
  budget_cents: number;
  spent_cents: number;
  fields: Record<string, unknown>;
  starts_at: string | null;
  ends_at: string | null;
  approved_at: string | null;
  cancelled_at: string | null;
  /** Conditional — only present on the payload at all when status === 'rejected'. */
  rejection_reason?: string;
  /** Why a campaign is stuck pre-live: set on `draft` (advertiser wallet couldn't be charged) or `sync_failed` / auto-`cancelled` (partner push failed). Null once launched. */
  launch_error: string | null;
  created_at: string;
  updated_at: string;
}

/** GET /wallets/{wallet}/transactions (WalletTransactionResource) — distinct from WalletTransactionRaw nested inside GET /wallets/{wallet}. */
export interface WalletTransaction {
  id: string;
  type: TransactionType;
  balance_type: 'available' | 'reserved';
  direction: 'credit' | 'debit';
  amount_cents: number;
  /** Integer cents despite lacking the `_cents` suffix. */
  balance_after: number;
  event_reference: string;
  campaign_id: string | null;
  notes: string | null;
  created_at: string;
}

export type FundingStatus = 'pending' | 'completed' | 'failed' | 'cancelled';
export type RefundStatus = 'none' | 'partial' | 'full';

/** Raw model dump — no dedicated Resource exists for this endpoint group. */
export interface WalletFunding {
  id: number;
  uuid: string;
  wallet_id: number;
  payment_provider_code: string;
  initiated_by_user_id: number;
  gross_amount_cents: number;
  fee_amount_cents: number;
  net_amount_cents: number;
  coupon_id: number | null;
  status: FundingStatus;
  provider_reference: string | null;
  idempotency_key: string | null;
  checkout_url: string | null;
  failure_reason: string | null;
  refunded_amount_cents: number;
  refund_status: RefundStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  wallet?: Wallet;
  initiatedBy?: { id: number; uuid: string; name: string; email: string };
}

export type WithdrawalStatus = 'pending' | 'approved' | 'rejected' | 'paid';

export interface Withdrawal {
  id: number;
  uuid: string;
  wallet_id: number;
  requested_by_user_id: number;
  amount_cents: number;
  destination_details: Record<string, string>;
  status: WithdrawalStatus;
  reviewed_by_admin_user_id: number | null;
  rejected_reason: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  wallet?: Wallet;
  requestedBy?: { id: number; uuid: string; name: string; email: string };
  reviewedByAdmin?: { id: number; name: string; email: string } | null;
}

export type FeeRateType = 'percentage' | 'flat';
export type FeeTriggerEvent = 'wallet_funding' | 'campaign_spend' | 'campaign_launch';

export interface FeeComponent {
  /** Primary key is the string `code`, not a uuid/id — used directly as the PATCH route param. */
  code: string;
  display_name: string;
  trigger_event: FeeTriggerEvent;
  rate_type: FeeRateType;
  /** Decimal-cast string, e.g. "2.5000" — parse before doing math. For `rate_type: "flat"`, this is itself a cents amount, not a major-unit price. */
  rate_value: string;
  is_enabled: boolean;
  updated_by_admin_user_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface TaxSetting {
  tax_enabled: boolean;
  tax_label: string;
  tax_rate_percentage: number;
}

export interface PaymentProviderAdmin {
  /** Primary key is the string `code`, not a uuid/id — used directly as the PATCH route param. */
  code: string;
  display_name: string;
  is_enabled: boolean;
  supported_currencies: string[];
  sort_order: number;
  /** Non-secret operational values only (e.g. min/max funding amounts, `enabled_banks` for pocketfi). */
  config: Record<string, unknown> | null;
  /** Which secret keys currently have a value — never the values themselves; the API is write-only for secrets. */
  secrets_configured: string[];
  /** Fixed, non-editable bank option list to pick `config.enabled_banks` from. Only set for pocketfi. */
  bank_catalog: { code: string; label: string }[] | null;
}

export interface UpdatePaymentProviderPayload {
  is_enabled?: boolean;
  supported_currencies?: string[];
  sort_order?: number;
  config?: Record<string, unknown>;
  /** Merged over existing secrets server-side — omit a key to leave it untouched, send '' to clear it. */
  secrets?: Record<string, string>;
}

/**
 * Singleton connection record linking this LeadsPadi instance to a partner's
 * TaskFarm instance (base URL + api_key + webhook_secret, produced by
 * TaskFarmAdmin's "Add Source → Issue Key → Rotate Secret" flow). Write-only
 * for secrets — the API never returns raw values, only which keys are set.
 */
export interface IntegrationConnection {
  base_url: string | null;
  is_connected: boolean;
  /** Subset of ['api_key', 'webhook_secret'] — whichever secrets currently have a value. */
  secrets_configured: string[];
  updated_at: string | null;
  /** Only on a save that changed the base URL / API key: result of pushing everything that hadn't reached TaskFarm. */
  sync?: IntegrationSyncSummary;
}

export interface IntegrationSyncSummary {
  attempted: number;
  succeeded: number;
  failed: number;
}

export interface IntegrationConnectionTestResult {
  ok: boolean;
  error: string | null;
}

export interface UpdateIntegrationConnectionPayload {
  base_url?: string;
  /** Save even if the pre-save connection test fails (e.g. TaskFarm is down right now). */
  skip_connection_test?: boolean;
  /** Merged over existing secrets server-side — omit a key to leave it untouched, send '' to clear it. */
  secrets?: {
    api_key?: string;
    webhook_secret?: string;
  };
}

/**
 * Singleton — Pusher (live chat) + support-bot LLM credentials, replacing
 * the `PUSHER_APP_*`/`GROQ_API_KEY`/`GEMINI_API_KEY` env vars. The three
 * Pusher identifiers (app id, app key, cluster) aren't security-sensitive —
 * the app key and cluster are already shipped to every browser via the
 * advertiser/admin frontends' own Pusher client config — so the API returns
 * them in full; only the app secret and the two LLM keys are write-only.
 */
export interface SupportChatCredentials {
  pusher_app_id: string | null;
  pusher_app_key: string | null;
  pusher_app_cluster: string | null;
  pusher_app_secret_configured: boolean;
  groq_api_key_configured: boolean;
  gemini_api_key_configured: boolean;
  /** Which keys currently have a DB override (vs falling back to .env). */
  secrets_configured: string[];
  updated_at: string | null;
}

export interface UpdateSupportChatCredentialsPayload {
  /** Merged over existing secrets server-side — omit a key to leave it untouched, send '' to clear it. */
  secrets: {
    pusher_app_id?: string;
    pusher_app_key?: string;
    pusher_app_secret?: string;
    pusher_app_cluster?: string;
    groq_api_key?: string;
    gemini_api_key?: string;
  };
}

export type CouponType = 'percentage_discount' | 'percentage_bonus' | 'fixed_bonus';

export interface Coupon {
  id: number;
  uuid: string;
  code: string;
  type: CouponType;
  /** Decimal-cast string, e.g. "10.0000" — percentage for the two percentage types, cents for fixed_bonus. */
  value: string;
  min_funding_cents: number | null;
  max_redemptions: number | null;
  max_redemptions_per_user: number | null;
  starts_at: string | null;
  expires_at: string | null;
  is_enabled: boolean;
  created_by_admin_user_id: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RevenueReportPoint {
  date: string;
  fee_revenue_cents: number;
  tax_revenue_cents: number;
  funding_volume_cents: number;
  withdrawal_volume_cents: number;
}

export interface RevenueReport {
  series: RevenueReportPoint[];
  /** Empty object whenever `to` is strictly before today. */
  today: Partial<Omit<RevenueReportPoint, 'date'>>;
  summary: Omit<RevenueReportPoint, 'date'>;
}

export interface SalesAnalysisCampaignTypeRow {
  campaign_type_id: string;
  display_name: string;
  unit_label: string;
  campaigns: number;
  units: number;
  revenue_cents: number;
  task_cost_cents: number;
  margin_cents: number;
  margin_percent: number;
  avg_selling_price_cents: number;
  avg_task_cost_cents: number;
  units_without_cost: number;
}

export interface SalesAnalysisPricingRow {
  campaign_type_id: string;
  display_name: string;
  unit_label: string;
  selling_price_cents: number;
  /** Null until the fulfilment partner's payout rate has been synced for this type. */
  task_cost_cents: number | null;
  margin_per_unit_cents: number | null;
  margin_percent: number | null;
}

export interface SalesAnalysisDayPoint {
  date: string;
  revenue_cents: number;
  task_cost_cents: number;
  fee_cents: number;
  funding_cents: number;
  withdrawal_cents: number;
  transactions: number;
  gross_margin_cents: number;
  profit_cents: number;
}

export interface SalesAnalysis {
  range: { from: string; to: string };
  money_in: { funding_cents: number; funding_count: number; refunds_cents: number };
  money_out: {
    withdrawals_cents: number;
    withdrawals_count: number;
    pending_withdrawals_cents: number;
    pending_withdrawals_count: number;
  };
  sales: {
    campaigns: number;
    units: number;
    revenue_cents: number;
    task_cost_cents: number;
    gross_margin_cents: number;
    gross_margin_percent: number;
    units_without_cost: number;
  };
  profit: {
    gross_margin_cents: number;
    fee_revenue_cents: number;
    total_profit_cents: number;
    tax_collected_cents: number;
  };
  transactions: { total_count: number; by_type: { type: string; count: number; cents: number }[] };
  by_campaign_type: SalesAnalysisCampaignTypeRow[];
  pricing: SalesAnalysisPricingRow[];
  series: SalesAnalysisDayPoint[];
}

export interface ReconciliationReport {
  has_drift: boolean;
  /** Freeform JSON written by an out-of-scope reconciliation job — shape is genuinely undocumented, render defensively. */
  wallets_with_drift: unknown[];
  last_checked_at: string | null;
}

export type TicketStatus = 'open' | 'pending' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';
/** Who's currently responsible for replying — orthogonal to `TicketStatus`. Informational only for admins (the bot never runs on the admin side). */
export type TicketMode = 'bot' | 'awaiting_human' | 'human';
export type TicketMessageSenderType = 'advertiser' | 'admin' | 'bot';

export interface TicketPersonRef {
  id: string;
  name: string;
  email: string;
}

/** `id` is the admin's internal integer id, not a uuid — unlike TicketPersonRef used for `opened_by`. */
export interface TicketAdminRef {
  id: number;
  name: string;
  email: string;
}

export interface TicketMessage {
  id: number;
  sender_type: TicketMessageSenderType;
  author_user: TicketPersonRef | null;
  author_admin: TicketAdminRef | null;
  body: string | null;
  /** Absolute URL — null unless this message carries an image attachment (png/jpg/jpeg/webp, max 5MB). */
  attachment_url: string | null;
  attachment_mime_type: string | null;
  attachment_original_name: string | null;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  subject: string;
  priority: TicketPriority;
  status: TicketStatus;
  mode: TicketMode;
  opened_by: TicketPersonRef;
  assigned_to_admin: TicketAdminRef | null;
  claimed_at: string | null;
  resolved_at: string | null;
  last_message_at: string | null;
  /** Unread count for the viewing side (admin, since this type is only ever used in the admin app). */
  unread_count: number;
  /** Empty on the list endpoint — only populated by the show/assign/status/messages action responses. */
  messages: TicketMessage[];
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  /** Internal integer id — pass to GET /audit-logs/{entry}. */
  id: number;
  log_name: string;
  /** The actual semantic action name (e.g. "role_permissions_updated") — `event` itself is almost always null in this codebase. */
  description: string;
  event: string | null;
  subject_type: string | null;
  subject_id: number | null;
  causer_type: string | null;
  causer_id: number | null;
  causer_name: string | null;
  /** Freeform JSON, shape set entirely by whoever logged the entry — `before`/`after`/`updated_keys` are common but not guaranteed. */
  properties: Record<string, unknown>;
  created_at: string;
}

export interface PlatformSetting {
  key: string;
  type: 'string' | 'boolean' | 'integer' | 'json';
  description: string;
  value: unknown;
}
