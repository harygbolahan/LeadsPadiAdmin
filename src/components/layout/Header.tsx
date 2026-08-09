import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Moon, Sun, UserCheck, KeyRound, LogOut, ChevronDown, Menu, Bell } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const admin = useAuthStore((s) => s.admin);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const [isDarkMode, setIsDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const toggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDarkMode(true);
    }
  };

  const handleLogout = async () => {
    setShowUserDropdown(false);
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const initials = admin?.name
    ? admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <header className="sticky top-0 z-40 flex h-[60px] w-full items-center justify-between border-b border-border bg-card px-4 md:px-6 shadow-card">
      {/* Left: mobile menu + role indicator */}
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="md:hidden h-9 w-9 p-0 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        )}

        {/* Role badge */}
        <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-primary/8 border border-primary/15 px-3 py-1.5">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold text-primary">
            {admin?.roles.join(', ') || 'No Role'}
          </span>
        </div>

        {/* 2FA status */}
        {admin?.two_factor_enabled ? (
          <Badge variant="success" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            <KeyRound className="h-3 w-3" /> 2FA Active
          </Badge>
        ) : (
          <Badge variant="warning" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            2FA Off
          </Badge>
        )}
      </div>

      {/* Right: actions + user profile */}
      <div className="flex items-center gap-2">
        {/* Bell (placeholder) */}
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 p-0 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground relative"
        >
          <Bell className="h-4 w-4" />
          <span className="sr-only">Notifications</span>
        </Button>

        {/* Dark mode toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleDarkMode}
          className="h-9 w-9 p-0 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          <span className="sr-only">Toggle theme</span>
        </Button>

        {/* Divider */}
        <div className="h-6 w-px bg-border mx-1" />

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-1.5 transition-all hover:border-primary/30 hover:bg-muted/60"
          >
            {/* Avatar */}
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs shadow-sm">
              {initials}
            </div>
            <div className="hidden md:flex flex-col text-left leading-none">
              <span className="text-xs font-semibold text-foreground">{admin?.name}</span>
              <span className="text-[10px] text-muted-foreground mt-0.5">{admin?.email}</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-0.5" />
          </button>

          {showUserDropdown && (
            <>
              {/* Backdrop to close */}
              <div className="fixed inset-0 z-40" onClick={() => setShowUserDropdown(false)} />
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 shadow-card-lg z-50 animate-in fade-in zoom-in-95 duration-100">
                {/* User info header */}
                <div className="px-3 py-2.5 mb-1 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs">
                      {initials}
                    </div>
                    <div className="flex flex-col leading-none">
                      <p className="text-xs font-semibold text-foreground">{admin?.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-[130px]">{admin?.email}</p>
                    </div>
                  </div>
                </div>

                <Link
                  to="/admin/profile"
                  onClick={() => setShowUserDropdown(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <UserCheck className="h-4 w-4 text-primary" />
                  <span>Account & 2FA Settings</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/8 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
