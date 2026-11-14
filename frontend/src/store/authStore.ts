import { create } from 'zustand';
import { UserProfile } from '../types';
import { MOCK_USER } from '../mock/mockData';

interface LoginCredentials {
  upiId: string;
  pin: string;
}

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  setUser: (user: UserProfile | null) => void;
  initializeAuth: () => Promise<void>;
}

const STORAGE_KEYS = {
  TOKEN: 'offline_upi_auth_token',
  USER: 'offline_upi_user_meta',
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true, // Start in loading state until initializeAuth resolves

  /**
   * Initializes authentication state from local persistence on app startup.
   * NOTE: Only public user metadata and non-sensitive demo tokens are persisted.
   * Private cryptographic keys are NEVER written to browser storage.
   */
  initializeAuth: async () => {
    try {
      const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER);

      if (storedToken && storedUser) {
        const parsedUser: UserProfile = JSON.parse(storedUser);
        set({
          token: storedToken,
          user: parsedUser,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch (err) {
      console.warn('Failed to restore auth session from storage:', err);
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  /**
   * Authenticates user against demo credentials.
   * Structured for seamless swap with Axios POST /api/auth/login returning a real JWT.
   */
  login: async ({ upiId, pin }: LoginCredentials) => {
    set({ isLoading: true });

    // Simulate network authentication handshake
    await new Promise((resolve) => setTimeout(resolve, 600));

    // Basic client-side validation
    if (!upiId.trim() || !upiId.includes('@')) {
      set({ isLoading: false });
      return { success: false, message: 'Please provide a valid UPI ID (e.g. user@bank).' };
    }

    if (!pin || pin.length !== 4) {
      set({ isLoading: false });
      return { success: false, message: 'UPI PIN must be 4 digits.' };
    }

    // Demo authentication success payload
    // Structured for future JWT backend integration: { token: 'jwt...', user: { ... } }
    const demoToken = `mock-jwt-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const authUser: UserProfile = {
      ...MOCK_USER,
      upiId: upiId.toLowerCase().trim(),
    };

    try {
      localStorage.setItem(STORAGE_KEYS.TOKEN, demoToken);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(authUser));
    } catch (storageErr) {
      console.warn('Could not persist session token:', storageErr);
    }

    set({
      user: authUser,
      token: demoToken,
      isAuthenticated: true,
      isLoading: false,
    });

    return { success: true };
  },

  /**
   * Clears authenticated session and tokens from memory and persistence.
   */
  logout: () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
    } catch (err) {
      console.warn('Could not remove session token:', err);
    }

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setUser: (user: UserProfile | null) => {
    set({ user });
  },
}));
