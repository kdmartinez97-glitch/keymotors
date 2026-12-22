import { create } from 'zustand';
import { User } from '../types';
import { api } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string; role?: string }>;
  register: (data: { nombre: string; apellidos: string; email: string; telefono: string; password: string }) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  setUser: (user: User | null) => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Inicializar desde localStorage si existe
  let initialToken = null;
  let initialUser = null;
  try {
    const saved = localStorage.getItem('keymotors_auth');
    if (saved) {
      const parsed = JSON.parse(saved);
      initialToken = parsed.token || null;
      initialUser = parsed.user || null;
    }
  } catch (e) {
    // ignorar error
  }

  return {
    user: initialUser,
    token: initialToken,
    isAuthenticated: !!initialToken,
    isLoading: false,

    login: async (email: string, password: string) => {
      set({ isLoading: true });
      try {
        const response: any = await api.post('/auth/login', { email, password });
        if (response.success && response.token) {
          localStorage.setItem('keymotors_auth', JSON.stringify({
            token: response.token,
            user: response.user
          }));
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true,
            isLoading: false
          });
          return { success: true, role: response.user.role };
        }
        set({ isLoading: false });
        return { success: false, message: response.message || 'Credenciales inválidas' };
      } catch (err: any) {
        set({ isLoading: false });
        return { success: false, message: err.message || 'Error al iniciar sesión' };
      }
    },

    register: async (userData) => {
      set({ isLoading: true });
      try {
        const response: any = await api.post('/auth/registro', userData);
        set({ isLoading: false });
        return { success: response.success, message: response.message };
      } catch (err: any) {
        set({ isLoading: false });
        return { success: false, message: err.message || 'Error al registrar cliente' };
      }
    },

    logout: () => {
      localStorage.removeItem('keymotors_auth');
      set({ user: null, token: null, isAuthenticated: false });
    },

    setUser: (user) => {
      try {
        const saved = localStorage.getItem('keymotors_auth');
        const token = saved ? JSON.parse(saved)?.token : get().token;
        if (token && user) {
          localStorage.setItem('keymotors_auth', JSON.stringify({ token, user }));
        }
      } catch {
        // ignorar
      }
      set({ user });
    },

    checkAuth: async () => {
      const token = get().token;
      if (!token) return;
      try {
        const res: any = await api.get('/auth/perfil');
        if (res.success && res.user) {
          localStorage.setItem('keymotors_auth', JSON.stringify({ token, user: res.user }));
          set({ user: res.user, isAuthenticated: true });
        } else {
          get().logout();
        }
      } catch {
        get().logout();
      }
    }
  };
});

