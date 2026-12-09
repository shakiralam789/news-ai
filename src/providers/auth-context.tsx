'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, User } from '../lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  requestSignupOtp: (email: string, password: string, name: string) => Promise<{ message: string; email: string }>;
  verifySignupOtp: (email: string, otp: string) => Promise<User>;
  requestForgotPasswordOtp: (email: string) => Promise<{ message: string; email: string }>;
  resetPasswordWithOtp: (email: string, otp: string, newPassword: string) => Promise<{ message: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ message: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Initialize synchronously from localStorage to prevent auth flicker on page reload
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bir_token');
    }
    return null;
  });

  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedUser = localStorage.getItem('bir_user');
        return storedUser ? JSON.parse(storedUser) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const storedToken = localStorage.getItem('bir_token');
      if (!storedToken) {
        setUser(null);
        setToken(null);
        setIsLoading(false);
        return;
      }
      setToken(storedToken);

      // Backend /auth/me returns the user object directly, or wrapped { user }
      const res = await api.get<any>('/auth/me');
      const userData: User = res?.user || res;

      if (userData && userData.id && userData.email) {
        setUser(userData);
        localStorage.setItem('bir_user', JSON.stringify(userData));
      } else {
        throw new Error('Invalid user profile response');
      }
    } catch (err: any) {
      // Only discard the session if explicitly unauthorized (token expired/invalid)
      const msg = err?.message || '';
      if (msg.includes('401') || msg.toLowerCase().includes('unauthorized') || msg.includes('jwt')) {
        localStorage.removeItem('bir_token');
        localStorage.removeItem('bir_user');
        setUser(null);
        setToken(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', {
      email,
      password,
    });
    localStorage.setItem('bir_token', res.token);
    localStorage.setItem('bir_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (email: string, password: string, name?: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', {
      email,
      password,
      name,
    });
    localStorage.setItem('bir_token', res.token);
    localStorage.setItem('bir_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  };

  const requestSignupOtp = async (email: string, password: string, name: string) => {
    return api.post<{ message: string; email: string }>('/auth/signup/request-otp', {
      email,
      password,
      name,
    });
  };

  const verifySignupOtp = async (email: string, otp: string): Promise<User> => {
    const res = await api.post<{ token: string; user: User; message: string }>('/auth/signup/verify-otp', {
      email,
      otp,
    });
    localStorage.setItem('bir_token', res.token);
    localStorage.setItem('bir_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const requestForgotPasswordOtp = async (email: string) => {
    return api.post<{ message: string; email: string }>('/auth/forgot-password/request-otp', {
      email,
    });
  };

  const resetPasswordWithOtp = async (email: string, otp: string, newPassword: string) => {
    return api.post<{ message: string }>('/auth/forgot-password/reset', {
      email,
      otp,
      newPassword,
    });
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    // Changing the password revokes all existing tokens; the response carries a fresh one
    // for this session so the user stays signed in here.
    const res = await api.post<{ message: string; token?: string }>('/users/me/change-password', {
      currentPassword,
      newPassword,
    });
    if (res.token) {
      localStorage.setItem('bir_token', res.token);
      setToken(res.token);
    }
    return { message: res.message };
  };

  const logout = () => {
    localStorage.removeItem('bir_token');
    localStorage.removeItem('bir_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        requestSignupOtp,
        verifySignupOtp,
        requestForgotPasswordOtp,
        resetPasswordWithOtp,
        changePassword,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
