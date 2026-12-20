import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import { setAppLanguage } from '../i18n';
import { signInWithGooglePopup } from '../lib/firebaseClient';

export interface UserInfo {
  id: string | number;
  farmer_code?: string;
  name: string;
  email: string;
  mobile?: string | null;
  role: 'farmer' | 'officer' | 'admin';
  language: 'en' | 'te' | 'hi';
  is_active: boolean;
  onboarding_completed: boolean;
}

interface AuthContextValue {
  user: UserInfo | null;
  farmerProfile: any | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<UserInfo>;
  loginWithGoogle: (language?: 'en' | 'te' | 'hi') => Promise<UserInfo>;
  sendOtp: (mobile: string) => Promise<{ ok: boolean; mobile: string; demo_otp?: string; expires_in_sec: number }>;
  verifyOtp: (payload: { mobile: string; otp: string; name?: string; language?: 'en' | 'te' | 'hi' }) => Promise<UserInfo>;
  register: (payload: {
    name: string;
    email?: string;
    mobile: string;
    password: string;
    language: 'en' | 'te' | 'hi';
    role: 'farmer' | 'officer';
  }) => Promise<UserInfo>;
  enterDemo: (role?: 'farmer' | 'officer' | 'admin') => Promise<UserInfo>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setFarmerProfile(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: UserInfo; farmer_profile: any }>('/auth/me');
      setUser(data.user);
      setFarmerProfile(data.farmer_profile);
      if (data.user.language) {
        setAppLanguage(data.user.language);
      }
    } catch {
      setAuthToken(null);
      setUser(null);
      setFarmerProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (identifier: string, password: string) => {
    const data = await apiFetch<{ access_token: string; user: UserInfo }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setAuthToken(data.access_token);
    setUser(data.user);
    if (data.user.language) {
      setAppLanguage(data.user.language);
    }
    await refreshMe();
    return data.user;
  };

  const loginWithGoogle = async (language: 'en' | 'te' | 'hi' = 'en') => {
    const idToken = await signInWithGooglePopup();
    const data = await apiFetch<{ access_token: string; user: UserInfo }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, language }),
    });
    setAuthToken(data.access_token);
    setUser(data.user);
    if (data.user.language) {
      setAppLanguage(data.user.language);
    }
    await refreshMe();
    return data.user;
  };

  const sendOtp = async (mobile: string) => {
    return apiFetch<{ ok: boolean; mobile: string; demo_otp?: string; expires_in_sec: number }>('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    });
  };

  const verifyOtp = async (payload: { mobile: string; otp: string; name?: string; language?: 'en' | 'te' | 'hi' }) => {
    const data = await apiFetch<{ access_token: string; user: UserInfo }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.access_token);
    setUser(data.user);
    if (data.user.language) {
      setAppLanguage(data.user.language);
    }
    await refreshMe();
    return data.user;
  };

  const register = async (payload: {
    name: string;
    email?: string;
    mobile: string;
    password: string;
    language: 'en' | 'te' | 'hi';
    role: 'farmer' | 'officer';
  }) => {
    const data = await apiFetch<{ access_token: string; user: UserInfo }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.access_token);
    setUser(data.user);
    setAppLanguage(payload.language);
    await refreshMe();
    return data.user;
  };

  const enterDemo = async (role: 'farmer' | 'officer' | 'admin' = 'farmer') => {
    const data = await apiFetch<{ access_token: string; user: UserInfo }>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(data.access_token);
    setUser(data.user);
    await refreshMe();
    return data.user;
  };

  const logout = async () => {
    try {
      if (getAuthToken()) {
        await apiFetch('/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setFarmerProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, farmerProfile, loading, login, loginWithGoogle, sendOtp, verifyOtp, register, enterDemo, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
