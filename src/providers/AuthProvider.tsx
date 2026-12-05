import type { Session } from '@supabase/supabase-js';
import type { components } from '../api/schema';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { typedApi } from '../services/api';
import { supabase } from '../services/supabaseClient';
import { runtime } from '../config/runtime';

export type AppUser = components['schemas']['UserResponse'];
export const ACCOUNT_LOAD_TIMEOUT_MS = 12_000;
const PROFILE_SAVE_TIMEOUT_MS = 12_000;

export class ProfileSaveTimeout extends Error {
  constructor() {
    super('The profile save request timed out');
  }
}

interface AuthState {
  session: Session | null;
  user: AppUser | null;
  loading: boolean;
  accountUnavailable: boolean;
  profileMissing: boolean;
  retryAccount: () => void;
  createProfile: (profile: components['schemas']['UserBootstrapRequest'], requestKey: string) => Promise<void>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const localSession = runtime.localAuthToken ? {
  access_token: runtime.localAuthToken,
  refresh_token: '',
  expires_in: 86_400,
  token_type: 'bearer',
  user: { id: 'local-development-user' },
} as Session : null;

function isMissingProfile(response: Response, error: unknown): boolean {
  return response.status === 404 && typeof error === 'object' && error !== null
    && 'detail' in error && error.detail === 'ApnaTask profile not found';
}

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountUnavailable, setAccountUnavailable] = useState(false);
  const [profileMissing, setProfileMissing] = useState(false);
  const pending = useRef<{ controller: AbortController; userId?: string } | null>(null);
  const loadedUser = useRef<AppUser | null>(null);
  const currentSession = useRef<Session | null>(null);

  const loadAccount = useCallback(async (knownSession?: Session | null) => {
    pending.current?.controller.abort();
    const controller = new AbortController();
    const attempt = { controller, userId: knownSession?.user.id ?? currentSession.current?.user.id };
    pending.current = attempt;
    if (!loadedUser.current || (knownSession !== undefined && knownSession?.user.id !== currentSession.current?.user.id)) {
      loadedUser.current = null;
      setUser(null);
      setLoading(true);
    }
    setAccountUnavailable(false);

    const deadline = setTimeout(() => controller.abort(), ACCOUNT_LOAD_TIMEOUT_MS);
    try {
      const account = await Promise.race([
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener('abort', () => reject(new Error('Account request stopped')), { once: true });
        }),
        (async () => {
          let activeSession = knownSession;
          if (activeSession === undefined) {
            const { data, error } = await supabase.auth.getSession();
            if (error) throw error;
            activeSession = data.session;
          }
          if (controller.signal.aborted) throw new Error('Account request stopped');
          if (activeSession?.user.id !== currentSession.current?.user.id) {
            loadedUser.current = null;
            setUser(null);
            setLoading(true);
          }
          currentSession.current = activeSession;
          attempt.userId = activeSession?.user.id;
          setSession(activeSession);

          if (!activeSession) return { user: null, profileMissing: false };

          const { data, error, response } = await typedApi.GET('/api/v2/me', {
            headers: { Authorization: `Bearer ${activeSession.access_token}` },
            signal: controller.signal,
          });
          if (isMissingProfile(response, error)) return { user: null, profileMissing: true };
          if (!data) throw new Error('Unable to load your ApnaTask profile');
          return { user: data, profileMissing: false };
        })(),
      ]);
      if (pending.current !== attempt) return;
      loadedUser.current = account.user;
      setUser(account.user);
      setProfileMissing(account.profileMissing);
    } catch (error) {
      if (pending.current !== attempt) return;
      setProfileMissing(false);
      if (!loadedUser.current) setAccountUnavailable(true);
      throw error;
    } finally {
      clearTimeout(deadline);
      if (pending.current === attempt) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, []);

  const retryAccount = useCallback(() => {
    void loadAccount(localSession ?? undefined).catch(() => undefined);
  }, [loadAccount]);

  const createProfile = useCallback<AuthState['createProfile']>(async (profile, requestKey) => {
    const activeSession = currentSession.current;
    if (!activeSession) throw new Error('No active ApnaTask session');

    const controller = new AbortController();
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      const { data } = await Promise.race([
        new Promise<never>((_resolve, reject) => {
          deadline = setTimeout(() => {
            reject(new ProfileSaveTimeout());
            controller.abort();
          }, PROFILE_SAVE_TIMEOUT_MS);
        }),
        typedApi.POST('/api/v2/auth/bootstrap', {
          body: profile,
          headers: {
            Authorization: `Bearer ${activeSession.access_token}`,
            'Idempotency-Key': requestKey,
          },
          signal: controller.signal,
        }),
      ]);
      const sessionUnchanged = currentSession.current?.user.id === activeSession.user.id;
      const issuedForSession = activeSession === localSession || data?.id === activeSession.user.id;
      if (!data || !sessionUnchanged || !issuedForSession) {
        throw new Error('Unable to confirm the saved ApnaTask profile');
      }

      const activeLoad = pending.current;
      pending.current = null;
      activeLoad?.controller.abort();
      loadedUser.current = data;
      setUser(data);
      setProfileMissing(false);
      setAccountUnavailable(false);
      setLoading(false);
    } finally {
      clearTimeout(deadline);
    }
  }, []);

  useEffect(() => {
    retryAccount();
    const subscription = localSession ? undefined : supabase.auth.onAuthStateChange((event, nextSession) => {
      // The explicit session read reports startup errors. INITIAL_SESSION can emit null on failure.
      if (event === 'INITIAL_SESSION') return;
      if (nextSession && nextSession.user.id === currentSession.current?.user.id) {
        currentSession.current = nextSession;
        setSession(nextSession);
        if (event !== 'USER_UPDATED' && (loadedUser.current || pending.current?.userId === nextSession.user.id)) return;
      }
      void loadAccount(nextSession).catch(() => undefined);
    }).data.subscription;
    return () => {
      const active = pending.current;
      pending.current = null;
      active?.controller.abort();
      subscription?.unsubscribe();
    };
  }, [loadAccount, retryAccount]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      user,
      loading,
      accountUnavailable,
      profileMissing,
      retryAccount,
      createProfile,
      refresh: () => loadAccount(currentSession.current),
      signOut: async () => {
        if (runtime.localAuthToken) {
          await loadAccount(null);
          return;
        }
        const { error } = await supabase.auth.signOut();
        if (!error) await loadAccount(null);
      },
    }),
    [accountUnavailable, createProfile, loadAccount, loading, profileMissing, retryAccount, session, user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useSession must be used within AuthProvider');
  return context;
}
