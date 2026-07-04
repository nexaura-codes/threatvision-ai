import { create } from 'zustand';
import { User } from '../types';
import { authAPI } from '../services/api';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  login: (credentials: any) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('access_token'),
  loading: false,
  error: null,

  login: async (credentials) => {
    set({ loading: true, error: null });
    try {
      const data = await authAPI.login(credentials);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      set({ isAuthenticated: true, loading: false });
      // Fetch user profile after login
      const profile = await authAPI.getMe();
      set({ user: profile });
    } catch (err: any) {
      set({
        error: err.response?.data?.detail || 'Invalid email or password',
        loading: false,
        isAuthenticated: false,
      });
      throw err;
    }
  },

  register: async (registerData) => {
    set({ loading: true, error: null });
    try {
      const data = await authAPI.register(registerData);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      set({ isAuthenticated: true, loading: false });
      const profile = await authAPI.getMe();
      set({ user: profile });
    } catch (err: any) {
      set({
        error: err.response?.data?.detail || 'Registration failed. Try again.',
        loading: false,
        isAuthenticated: false,
      });
      throw err;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await authAPI.logout();
    } catch (e) {
      // Proceed with local logout even if server request fails
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ user: null, isAuthenticated: false, loading: false });
  },

  fetchCurrentUser: async () => {
    if (!localStorage.getItem('access_token')) {
      set({ user: null, isAuthenticated: false });
      return;
    }
    set({ loading: true });
    try {
      const profile = await authAPI.getMe();
      set({ user: profile, isAuthenticated: true, loading: false });
    } catch (err) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
