import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { isProtectedAppPath } from '@/lib/authPaths';
import {
  clearStoredUser,
  consumeSessionExpiredFlag,
  getStoredUser,
  invalidateSessionCache,
  validateSession,
  type AuthUser,
} from '@/lib/authSession';

type AuthSessionContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  validateSession: (force?: boolean) => Promise<boolean>;
  signOutLocal: () => void;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

export function useAuthSession() {
  const ctx = useContext(AuthSessionContext);
  if (!ctx) {
    throw new Error('useAuthSession must be used within AuthSessionProvider');
  }
  return ctx;
}

export function useOptionalAuthSession(): AuthSessionContextValue | null {
  return useContext(AuthSessionContext);
}

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredUser()));
  const [sessionExpiredOpen, setSessionExpiredOpen] = useState(false);

  const runValidation = useCallback(async (force = false) => {
    if (!force && !getStoredUser()) {
      setIsLoading(false);
      setUser(null);
      return false;
    }
    setIsLoading(true);
    const result = await validateSession(force);
    setUser(result.user);
    setIsLoading(false);
    return result.valid;
  }, []);

  const signOutLocal = useCallback(() => {
    clearStoredUser();
    setUser(null);
    invalidateSessionCache();
  }, []);

  useEffect(() => {
    if (getStoredUser()) {
      void runValidation();
    } else {
      setIsLoading(false);
    }

    if (consumeSessionExpiredFlag()) {
      setSessionExpiredOpen(true);
    }

    const onSessionExpired = () => {
      signOutLocal();
      if (!isProtectedAppPath(window.location.pathname)) return;
      setSessionExpiredOpen(true);
      navigate('/login', { replace: true });
    };

    window.addEventListener('auth:session-expired', onSessionExpired);
    return () => window.removeEventListener('auth:session-expired', onSessionExpired);
  }, [navigate, runValidation, signOutLocal]);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      user,
      isAuthenticated: !!user?.id,
      isLoading,
      validateSession: runValidation,
      signOutLocal,
    }),
    [user, isLoading, runValidation, signOutLocal]
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
      <AlertDialog open={sessionExpiredOpen} onOpenChange={setSessionExpiredOpen}>
        <AlertDialogContent className="rounded-2xl w-[calc(100vw-2rem)] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Session expired</AlertDialogTitle>
            <AlertDialogDescription>
              Your session is no longer valid. Please sign in again to continue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              className="bg-[#131b2e] hover:bg-[#252f4a] text-white rounded-lg"
              onClick={() => {
                setSessionExpiredOpen(false);
                navigate('/login', { replace: true });
              }}
            >
              Go to login
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AuthSessionContext.Provider>
  );
}
