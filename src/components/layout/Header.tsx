import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Moon, Sun, UserCheck, LogOut, ChevronDown, Menu, Search } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const admin = useAuthStore((s) => s.admin);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const stored = localStorage.getItem('admin_theme');
    if (stored) return stored === 'dark';
    return document.documentElement.classList.contains('dark');
  });

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const toggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('admin_theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('admin_theme', 'dark');
      setIsDarkMode(true);
    }
  };

  const handleLogout = async () => {
    setShowUserDropdown(false);
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      navigate(`/admin/campaigns?query=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  const initials = admin?.name
    ? admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'AD';

  return (
    <header className="sticky top-0 z-40 flex h-15 w-full items-center justify-between border-b border-border bg-card px-4 md:px-6 shadow-xs">
      {/* Left: Mobile Menu Toggle + Admin Search Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="md:hidden h-9 w-9 p-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        )}

        {/* Global Admin Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md hidden sm:block">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search campaigns, advertisers, or tickets..."
            className="w-full h-9 rounded-lg border border-border bg-background pl-9 pr-4 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-muted-foreground"
          />
        </form>
      </div>

      {/* Right: Role indicator + Theme toggle + User Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        
        {/* Role badge */}
        <div className="hidden md:flex items-center gap-1.5 rounded-md bg-muted border border-border px-2.5 py-1 text-xs font-medium text-foreground">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="capitalize">
            {admin?.roles.join(', ') || 'Super Admin'}
          </span>
        </div>

        {/* Dark mode toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleDarkMode}
          className="h-9 w-9 p-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer shrink-0"
          aria-label="Toggle dark mode"
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </Button>

        {/* Divider */}
        <div className="h-5 w-px bg-border mx-0.5" />

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 transition-colors hover:bg-muted cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs">
              {initials}
            </div>
            <div className="hidden md:flex flex-col text-left leading-none">
              <span className="text-xs font-semibold text-foreground">{admin?.name || 'Admin User'}</span>
              <span className="text-[10px] text-muted-foreground mt-0.5">{admin?.email || 'admin@campaignhq.com'}</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-0.5" />
          </button>

          {showUserDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowUserDropdown(false)} />
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-md z-50">
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="text-xs font-semibold text-foreground truncate">{admin?.name || 'Admin Console'}</p>
                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">{admin?.email || 'admin@campaignhq.com'}</p>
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
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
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
