import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Megaphone,
  Layers,
  Users,
  Wallet,
  Receipt,
  RotateCcw,
  Tags,
  Percent,
  CreditCard,
  Landmark,
  Link2,
  BarChart3,
  LifeBuoy,
  History,
  ShieldCheck,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import type { Permission } from '@/types/admin';
import { Button } from '@/components/ui/button';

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
      { label: 'Users', to: '/admin/users', icon: Users, permission: 'users.view' },
      { label: 'Wallet Fundings', to: '/admin/wallet-fundings', icon: Wallet, permission: 'wallets.view' },
      // { label: 'Withdrawals Queue', to: '/admin/withdrawals', icon: Receipt, permission: 'withdrawals.review' },
      { label: 'Refund Requests', to: '/admin/refund-requests', icon: RotateCcw, permission: 'wallets.view' },
    ],
  },
  {
    groupName: 'Marketing & Rates',
    items: [
      // { label: 'Coupons', to: '/admin/coupons', icon: Tags, permission: 'coupons.manage' },
      { label: 'Fees & Tax Settings', to: '/admin/settings/fees-tax', icon: Percent, permission: 'settings.manage' },
      { label: 'Payment Providers', to: '/admin/settings/payment-providers', icon: CreditCard, permission: 'settings.manage' },
      { label: 'Platform Treasury', to: '/admin/platform-treasury', icon: Landmark, permission: 'wallets.view' },
      { label: 'TaskFarm Integration', to: '/admin/settings/integration-connection', icon: Link2, permission: 'settings.manage' },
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

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

function NavItemRow({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  const hasAccess = item.permission ? useAdminPermission(item.permission) : true;
  if (!hasAccess) return null;

  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      end={item.to === '/admin/dashboard' || item.to === '/admin/campaigns'}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
          isActive
            ? 'bg-sidebar-primary text-white shadow-md shadow-sidebar-primary/40'
            : 'text-white/60 hover:bg-white/8 hover:text-white/90'
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-150',
              isActive
                ? 'bg-white/20'
                : 'bg-white/5 group-hover:bg-white/10'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

export function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full" style={{ background: 'var(--sidebar)' }}>
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/7">
        <div className="flex items-center gap-3">
          {/* Logo mark */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-white font-extrabold text-base shadow-lg shadow-sidebar-primary/40">
            C
            {/* Glow accent */}
            <span className="absolute inset-0 rounded-xl opacity-30 blur-sm bg-sidebar-primary" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-bold text-white text-[15px] tracking-tight">
              CampaignHQ
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-primary mt-0.5">
              Admin Console
            </span>
          </div>
        </div>
        {onMobileClose && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onMobileClose}
            className="md:hidden p-1.5 text-white/50 hover:text-white hover:bg-white/10 rounded-lg"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupName} className="space-y-0.5">
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-white/30">
              {group.groupName}
            </div>
            {group.items.map((item) => (
              <NavItemRow key={item.to} item={item} onClick={onMobileClose} />
            ))}
          </div>
        ))}
      </div>

      {/* Footer — version + live indicator */}
      <div className="border-t border-white/7 px-5 py-4 flex items-center justify-between">
        <span className="text-[11px] text-white/30 font-medium">v1.0.0</span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          Live
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col h-screen sticky top-0" style={{ background: 'var(--sidebar)' }}>
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring' as const, damping: 25, stiffness: 200 }}
              className="relative z-10 w-72 h-full shadow-2xl"
            >
              {sidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
