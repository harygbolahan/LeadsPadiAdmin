import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Moon, Sun, UserCheck, KeyRound, LogOut, ChevronDown, Menu } from 'lucide-react';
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

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-border bg-card/80 px-4 md:px-6 backdrop-blur-md">
      {/* Mobile Menu Button & Role Badges */}
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="md:hidden h-9 w-9 p-0 text-foreground"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        )}

        <Badge variant="primary" className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold">
          <Shield className="h-4 w-4 shrink-0" />
          {admin?.roles.join(', ') || 'No Role Assigned'}
        </Badge>

        {admin?.two_factor_enabled ? (
          <Badge variant="success" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            <KeyRound className="h-3 w-3" /> 2FA Active
          </Badge>
        ) : (
          <Badge variant="warning" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            2FA Not Enabled
          </Badge>
        )}
      </div>

      {/* Right User Area */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Dark Mode Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleDarkMode}
          className="h-9 w-9 rounded-full p-0 text-muted-foreground hover:bg-muted"
        >
          {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          <span className="sr-only">Toggle theme</span>
        </Button>

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2 rounded-full border p-1 pr-2 sm:pr-3 transition-colors hover:bg-muted"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
              {admin?.name.charAt(0)}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-foreground leading-tight">
                {admin?.name}
              </span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                {admin?.email}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>

          {showUserDropdown && (
            <div
              className="absolute right-0 mt-2 w-56 rounded-xl border bg-card p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100"
              onMouseLeave={() => setShowUserDropdown(false)}
            >
              <div className="px-3 py-2 border-b mb-1">
                <p className="text-xs font-semibold">{admin?.name}</p>
                <p className="text-[11px] text-muted-foreground">{admin?.email}</p>
              </div>

              <Link
                to="/admin/profile"
                onClick={() => setShowUserDropdown(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              >
                <UserCheck className="h-4 w-4 text-primary" />
                <span>Account & 2FA Settings</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
