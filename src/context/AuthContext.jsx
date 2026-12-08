import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  setRememberSessionPreference,
  generateSessionNonce,
  touchLastActive,
  clearSessionNonce,
  setSessionLocked,
  broadcastSecurityEvent,
} from '../lib/sessionSecurity';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    // Get initial session non-blockingly for public routes
    supabase.auth.getSession().then(({ data: { session: nextSession } }) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email, password, remember = false) => {
    setRememberSessionPreference(remember);
    const res = await supabase.auth.signInWithPassword({ email, password });
    if (res.data?.session) {
      generateSessionNonce();
      touchLastActive();
      setSessionLocked(false);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    clearSessionNonce();
    setSessionLocked(false);
    broadcastSecurityEvent('LOGOUT_SESSION');
    return supabase.auth.signOut();
  }, []);

  const value = useMemo(() => ({
    session,
    user,
    loading,
    login,
    logout
  }), [session, user, loading, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
