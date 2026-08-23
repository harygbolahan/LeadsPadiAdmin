import { create } from 'zustand';
import { apiClient, getAuthToken, setAuthToken, type ApiEnvelope } from '@/lib/apiClient';
import { disconnectEchoClient } from '@/lib/echoClient';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  two_factor_enabled: boolean;
  roles: string[];
  last_login_at: string | null;
  created_at: string;
}

interface AuthResult {
  admin: AdminUser;
  token: string;
  two_factor_setup_required: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
  device_name?: string;
  totp_code?: string;
}

interface AuthState {
  admin: AdminUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  twoFactorSetupRequired: boolean;
  initialize: () => Promise<void>;
  fetchMe: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<AuthResult>;
  logout: () => Promise<void>;
  setAdmin: (admin: AdminUser) => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  admin: null,
  isAuthenticated: false,
  isInitializing: true,
  twoFactorSetupRequired: false,

  initialize: async () => {
    if (!getAuthToken()) {
      set({ isInitializing: false });
      return;
    }
    await get().fetchMe();
  },

  fetchMe: async () => {
    try {
      const { data: admin } = await apiClient.get<ApiEnvelope<AdminUser>>('/auth/me');
      set({ admin, isAuthenticated: true, isInitializing: false });
    } catch {
      setAuthToken(null);
      set({ admin: null, isAuthenticated: false, isInitializing: false });
    }
  },

  login: async (payload) => {
    const { data } = await apiClient.post<ApiEnvelope<AuthResult>>('/auth/login', payload);
    setAuthToken(data.token);
    // `login`'s own `admin` payload doesn't eager-load `roles` (only `/auth/me` does) —
    // fetch it immediately so every consumer of `admin.roles` can rely on it always
    // being an array, never undefined.
    set({ isAuthenticated: true, isInitializing: false, twoFactorSetupRequired: data.two_factor_setup_required });
    await get().fetchMe();
    return data;
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // best-effort revoke — clear local session regardless of API outcome
    } finally {
      setAuthToken(null);
      disconnectEchoClient();
      set({ admin: null, isAuthenticated: false, twoFactorSetupRequired: false });
    }
  },

  setAdmin: (admin) => set({ admin }),
}));
