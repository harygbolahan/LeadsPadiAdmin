import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Megaphone,
  Layers,
  Building2,
  Wallet,
  Receipt,
  RotateCcw,
  Tags,
  Percent,
  BarChart3,
  LifeBuoy,
  History,
  ShieldCheck,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import type { Permission } from '@/types/admin';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  permission?: Permission | Permission[];
}

interface NavGroup {
  groupName: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupName: 'Overview',
    items: [{ label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard }],
  },
  {
    groupName: 'Moderation',
    items: [
      { label: 'Campaign Queue', to: '/admin/campaigns', icon: Megaphone, permission: 'campaigns.view' },
      { label: 'Sync-Failed Queue', to: '/admin/campaigns/sync-failed', icon: ShieldAlert, permission: 'campaigns.view' },
      { label: 'Campaign Types', to: '/admin/campaign-types', icon: Layers, permission: 'settings.manage' },
    ],
  },
  {
    groupName: 'Advertisers & Wallets',
    items: [
      { label: 'Organizations', to: '/admin/organizations', icon: Building2, permission: 'advertisers.view' },
      { label: 'Wallet Fundings', to: '/admin/wallet-fundings', icon: Wallet, permission: 'wallets.view' },
      { label: 'Withdrawals Queue', to: '/admin/withdrawals', icon: Receipt, permission: 'withdrawals.review' },
      { label: 'Refund Requests', to: '/admin/refund-requests', icon: RotateCcw, permission: 'wallets.view' },
    ],
  },
  {
    groupName: 'Marketing & Rates',
    items: [
      { label: 'Coupons', to: '/admin/coupons', icon: Tags, permission: 'coupons.manage' },
      { label: 'Fees & Tax Settings', to: '/admin/settings/fees-tax', icon: Percent, permission: 'settings.manage' },
    ],
  },
  {
    groupName: 'Operations',
    items: [
      { label: 'Financial Reports', to: '/admin/reports', icon: BarChart3, permission: 'reports.view' },
      { label: 'Support Tickets', to: '/admin/support-tickets', icon: LifeBuoy, permission: 'support.manage' },
    ],
  },
  {
    groupName: 'Administration',
    items: [
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: History, permission: 'audit_logs.view' },
      { label: 'Roles & Permissions', to: '/admin/roles', icon: ShieldCheck, permission: 'roles.manage' },
      { label: 'Platform Settings', to: '/admin/settings', icon: Settings, permission: 'settings.manage' },
    ],
  },
];

function NavItemRow({ item }: { item: NavItem }) {
  const hasAccess = item.permission ? useAdminPermission(item.permission) : true;
  if (!hasAccess) return null;

  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      end={item.to === '/admin/dashboard' || item.to === '/admin/campaigns'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all',
          isActive
            ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{item.label}</span>
    </NavLink>
  );
}

export function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-sidebar-border bg-sidebar flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-extrabold shadow-md text-lg">
          C
        </div>
        <div className="flex flex-col">
          <span className="font-bold tracking-tight text-sidebar-foreground text-base leading-tight">
            CampaignHQ
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
            Admin Console
          </span>
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupName} className="space-y-1">
            <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">
              {group.groupName}
            </div>
            {group.items.map((item) => (
              <NavItemRow key={item.to} item={item} />
            ))}
          </div>
        ))}
      </div>

      {/* Footer info */}
      <div className="border-t border-sidebar-border p-4 text-xs text-muted-foreground flex items-center justify-between">
        <span>v1.0.0-scaffold</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          API Scaffolding
        </span>
      </div>
    </aside>
  );
}
