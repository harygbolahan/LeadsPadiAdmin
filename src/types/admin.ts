export type Permission =
  | 'campaigns.approve'
  | 'campaigns.view'
  | 'advertisers.view'
  | 'advertisers.manage'
  | 'wallets.view'
  | 'wallets.adjust'
  | 'withdrawals.review'
  | 'coupons.manage'
  | 'settings.manage'
  | 'roles.manage'
  | 'support.manage'
  | 'audit_logs.view'
  | 'reports.view';

export const ALL_PERMISSIONS: { key: Permission; label: string; description: string }[] = [
  { key: 'campaigns.view', label: 'View Campaigns', description: 'Can view campaigns and assets' },
  { key: 'campaigns.approve', label: 'Approve Campaigns', description: 'Can approve or reject campaigns and assets' },
  { key: 'advertisers.view', label: 'View Advertisers', description: 'Can view advertiser organizations' },
  { key: 'advertisers.manage', label: 'Manage Advertisers', description: 'Can suspend orgs, change billing mode, edit credit limits' },
  { key: 'wallets.view', label: 'View Wallets', description: 'Can view wallet balances and transactions' },
  { key: 'wallets.adjust', label: 'Adjust Wallets', description: 'Can credit/debit balances and freeze wallets' },
  { key: 'withdrawals.review', label: 'Review Withdrawals', description: 'Can approve, reject, or mark paid withdrawals' },
  { key: 'coupons.manage', label: 'Manage Coupons', description: 'Can create, edit, and delete promo coupons' },
  { key: 'settings.manage', label: 'Manage Settings', description: 'Can manage platform settings, campaign types, fee components, and tax' },
  { key: 'roles.manage', label: 'Manage Roles', description: 'Can manage roles, permissions, and admin assignments' },
  { key: 'support.manage', label: 'Manage Support', description: 'Can handle support tickets and reply' },
  { key: 'audit_logs.view', label: 'View Audit Logs', description: 'Can view system audit trails and state diffs' },
  { key: 'reports.view', label: 'View Reports', description: 'Can view financial revenue & reconciliation reports' },
];

export interface Role {
  id: number;
  name: string;
  permissions: Permission[];
  assigned_users_count: number;
  is_system?: boolean;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  two_factor_enabled: boolean;
  two_factor_secret?: string;
  created_at: string;
}

export interface ApiToken {
  id: string;
  name: string;
  last_used_at: string | null;
  expires_at: string | null;
  is_current: boolean;
  created_at: string;
}

export interface Organization {
  id: number;
  name: string;
  slug: string;
  member_email: string;
  wallet_balance_cents: number;
  credit_limit_cents: number;
  billing_mode: 'wallet' | 'invoice';
  status: 'active' | 'suspended';
  campaigns_count: number;
  members_count: number;
  created_at: string;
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

export interface Asset {
  id: string;
  type: 'image' | 'video' | 'text' | 'url';
  url: string;
  title: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
}

export interface SyncLog {
  id: string;
  timestamp: string;
  status: 'success' | 'failed' | 'in_progress';
  message: string;
}

export interface Campaign {
  id: string;
  title: string;
  organization_id: number;
  organization_name: string;
  type_slug: string;
  type_display_name: string;
  platform: string;
  unit_price_cents: number;
  total_units: number;
  completed_units: number;
  total_budget_cents: number;
  spend_cents: number;
  status: CampaignStatus;
  rejection_reason?: string;
  created_at: string;
  assets: Asset[];
  sync_logs: SyncLog[];
}

export interface CampaignType {
  slug: string;
  platform: string;
  action: string;
  display_name: string;
  description: string;
  icon: string;
  unit_label: string;
  default_unit_price_cents: number;
  min_unit_price_cents: number;
  max_unit_price_cents: number;
  required_fields_schema: string;
  requires_asset: boolean;
  sort_order: number;
  enabled: boolean;
}

export interface Transaction {
  id: string;
  wallet_id: number;
  organization_id: number;
  organization_name: string;
  type: 'credit' | 'debit' | 'refund' | 'fee' | 'adjustment';
  amount_cents: number;
  description: string;
  reference: string;
  created_at: string;
}

export interface WalletFunding {
  id: string;
  organization_id: number;
  organization_name: string;
  amount_cents: number;
  proof_url: string;
  reference: string;
  status: 'pending' | 'confirmed' | 'rejected';
  rejection_reason?: string;
  created_at: string;
}

export interface Withdrawal {
  id: string;
  organization_id: number;
  organization_name: string;
  amount_cents: number;
  bank_name: string;
  account_number: string;
  account_name: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  created_at: string;
}

export interface RefundRequest {
  id: string;
  funding_id: string;
  organization_name: string;
  amount_cents: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface Invoice {
  id: string;
  organization_id: number;
  amount_cents: number;
  due_date: string;
  status: 'unpaid' | 'paid' | 'void';
  created_at: string;
}

export interface FeeComponent {
  id: string;
  name: string;
  rate_percent: number;
  enabled: boolean;
}

export interface TaxSetting {
  enabled: boolean;
  label: string;
  rate_percent: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage_discount' | 'percentage_bonus' | 'fixed_bonus';
  value: number; // e.g. 15 for 15% or cents for fixed_bonus
  min_funding_cents?: number;
  max_redemptions_total: number;
  max_redemptions_per_org: number;
  redemptions_count: number;
  starts_at: string;
  expires_at: string;
  enabled: boolean;
}

export interface TicketMessage {
  id: string;
  sender_type: 'user' | 'admin';
  sender_name: string;
  content: string;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  organization_id: number;
  organization_name: string;
  subject: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'pending' | 'resolved' | 'closed';
  assigned_admin_id?: number;
  assigned_admin_name?: string;
  created_at: string;
  updated_at: string;
  messages: TicketMessage[];
}

export interface AuditLog {
  id: string;
  causer_type: string;
  causer_id: string;
  causer_name: string;
  subject_type: string;
  subject_id: string;
  event: string;
  properties_before: Record<string, any>;
  properties_after: Record<string, any>;
  created_at: string;
}

export interface PlatformSetting {
  key: string;
  type: 'string' | 'boolean' | 'integer' | 'json';
  description: string;
  value: any;
}
