import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, ClientBalance } from '../types';
import { apiRequest, setStoredToken, removeStoredToken, getStoredToken } from '../api/client';

interface AuthContextType {
  user: User | null;
  balance: ClientBalance | null;
  unreadNotificationsCount: number;
  isLoading: boolean;
  hasAdmin: boolean | null;
  checkBootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (formData: FormData) => Promise<{ status: string; message: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState<ClientBalance | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);

  const checkBootstrap = async () => {
    try {
      const res = await apiRequest<{ hasAdmin: boolean }>('/api/auth/status/bootstrap');
      setHasAdmin(res.hasAdmin);
    } catch (err) {
      console.error('Failed to check admin bootstrap status:', err);
    }
  };

  const refreshUser = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setBalance(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{ user: User; balance: ClientBalance | null; unreadNotificationsCount: number }>('/api/auth/me');
      setUser(data.user);
      setBalance(data.balance);
      setUnreadNotificationsCount(data.unreadNotificationsCount || 0);
    } catch (err) {
      console.warn('Session verification failed:', err);
      removeStoredToken();
      setUser(null);
      setBalance(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkBootstrap();
    refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshUser();
    return res.user;
  };

  const register = async (formData: FormData): Promise<{ status: string; message: string }> => {
    return await apiRequest<{ status: string; message: string }>('/api/auth/register', {
      method: 'POST',
      body: formData,
      isFormData: true
    });
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.warn('Logout request failed:', err);
    } finally {
      removeStoredToken();
      setUser(null);
      setBalance(null);
      setUnreadNotificationsCount(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        balance,
        unreadNotificationsCount,
        isLoading,
        hasAdmin,
        checkBootstrap,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
