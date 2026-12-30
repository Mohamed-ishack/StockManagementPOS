import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { User, UserRole } from '../types';
import { STORAGE_KEYS } from '../utils';
import authService from '../services/authService';
import type { LoginPayload } from '../services/authService';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normalizeRole = (r: string): string =>
  String(r || '').replace(/^ROLE_/, '').toUpperCase();

const normalizeUser = (u: User | null): User | null => {
  if (!u) return null;
  return {
    ...u,
    roles: (u.roles || []).map((r) => normalizeRole(r) as UserRole),
  };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem(STORAGE_KEYS.USER);
    if (!cached) return null;
    try {
      return normalizeUser(JSON.parse(cached));
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (storedToken) {
        try {
          const freshUser = await authService.getCurrentUser();
          const normalized = normalizeUser(freshUser);
          setUser(normalized);
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalized));
        } catch {
          // Token expired or invalid
          setToken(null);
          setUser(null);
          localStorage.removeItem(STORAGE_KEYS.TOKEN);
          localStorage.removeItem(STORAGE_KEYS.USER);
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (payload: LoginPayload) => {
    const data = await authService.login(payload);
    const normalized = normalizeUser(data.user);
    setToken(data.accessToken);
    setUser(normalized);
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.accessToken);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalized));
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  };

  const hasRole = (roles: UserRole | UserRole[]): boolean => {
    if (!user) return false;
    if (user.superAdmin) return true;
    const requiredRoles = (Array.isArray(roles) ? roles : [roles]).map(normalizeRole);
    const userRoles = (user.roles || []).map(normalizeRole);
    return userRoles.some((role) => requiredRoles.includes(role));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
