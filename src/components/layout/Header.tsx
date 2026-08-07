import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Moon, Sun, UserCheck, KeyRound, LogOut, ChevronDown, Check, Menu } from 'lucide-react';
import { useAdminStore, MOCK_ROLES } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const currentAdmin = useAdminStore((s) => s.currentAdmin);
  const activeRoleOverride = useAdminStore((s) => s.activeRoleOverride);
  const setActiveRoleOverride = useAdminStore((s) => s.setActiveRoleOverride);

  const [isDarkMode, setIsDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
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

  const effectiveRole = activeRoleOverride || currentAdmin?.role;

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-border bg-card/80 px-4 md:px-6 backdrop-blur-md">
      {/* Mobile Menu Button & Role Switcher Tester Tool */}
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

        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="h-9 gap-1.5 border-primary/30 bg-primary/5 hover:bg-primary/10 text-xs font-semibold text-primary"
          >
            <Shield className="h-4 w-4 text-primary shrink-0" />
            <span className="hidden sm:inline">Testing Role: </span>
            <strong className="underline">{effectiveRole?.name}</strong>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </Button>

          {showRoleDropdown && (
            <div
              className="absolute left-0 mt-2 w-64 rounded-xl border bg-card p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100"
              onMouseLeave={() => setShowRoleDropdown(false)}
            >
              <div className="px-3 py-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Simulate Admin Role
              </div>
              <div className="space-y-1">
                {MOCK_ROLES.map((role) => {
                  const isSelected = effectiveRole?.id === role.id;
                  return (
                    <button
                      key={role.id}
                      onClick={() => {
                        setActiveRoleOverride(role);
                        setShowRoleDropdown(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <div className="flex flex-col text-left">
                        <span>{role.name}</span>
                        <span className={`text-[10px] ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                          {role.permissions.length} permissions
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {currentAdmin?.two_factor_enabled ? (
          <Badge variant="success" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            <KeyRound className="h-3 w-3" /> 2FA Active
          </Badge>
        ) : (
          <Badge variant="warning" className="hidden lg:inline-flex items-center gap-1 text-[11px]">
            2FA Required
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
              {currentAdmin?.name.charAt(0)}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-foreground leading-tight">
                {currentAdmin?.name}
              </span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                {currentAdmin?.email}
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
                <p className="text-xs font-semibold">{currentAdmin?.name}</p>
                <p className="text-[11px] text-muted-foreground">{currentAdmin?.email}</p>
              </div>

              <Link
                to="/admin/profile"
                onClick={() => setShowUserDropdown(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              >
                <UserCheck className="h-4 w-4 text-primary" />
                <span>Account & 2FA Settings</span>
              </Link>
              <Link
                to="/admin/login"
                onClick={() => setShowUserDropdown(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
