import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { loginAppUser } from '@/api/auth';
import { setSessionExpiredListener } from '@/api/client';
import { queryClient } from '@/lib/query-client';
import type { LoginPayload } from '@/types/api';
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
  setPasswordUpdatedFlag,
} from '@/utils/storage';

interface AuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  hasUpdatedPassword: boolean;
  signIn: (payload: LoginPayload) => Promise<boolean>;
  markPasswordUpdated: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasUpdatedPassword, setHasUpdatedPassword] = useState(true);

  const handleSessionExpired = useCallback(() => {
    queryClient.clear();
    setIsAuthenticated(false);
    setHasUpdatedPassword(true);
  }, []);

  useEffect(() => {
    setSessionExpiredListener(handleSessionExpired);
    return () => setSessionExpiredListener(null);
  }, [handleSessionExpired]);

  useEffect(() => {
    async function restoreSession() {
      try {
        const session = await loadAuthSession();
        if (session.accessToken && session.refreshToken) {
          setIsAuthenticated(true);
          setHasUpdatedPassword(session.hasUpdatedPassword);
        }
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  const signIn = useCallback(async (payload: LoginPayload) => {
    const response = await loginAppUser(payload);
    await saveAuthSession(
      response.token.access_token,
      response.token.refresh_token,
      response.has_updated_password
    );
    setIsAuthenticated(true);
    setHasUpdatedPassword(response.has_updated_password);
    return response.has_updated_password;
  }, []);

  const markPasswordUpdated = useCallback(async () => {
    await setPasswordUpdatedFlag(true);
    setHasUpdatedPassword(true);
  }, []);

  const signOut = useCallback(async () => {
    await clearAuthSession();
    queryClient.clear();
    setIsAuthenticated(false);
    setHasUpdatedPassword(true);
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
      isAuthenticated,
      hasUpdatedPassword,
      signIn,
      markPasswordUpdated,
      signOut,
    }),
    [
      isLoading,
      isAuthenticated,
      hasUpdatedPassword,
      signIn,
      markPasswordUpdated,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
