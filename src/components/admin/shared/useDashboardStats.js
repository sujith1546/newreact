import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { fetchCached, getCached, subscribeCache, invalidateCache } from './adminQueryCache';

const STATS_KEY = 'stats:dashboard_overview';
const EMPTY_STATS = {
  unreadMessages: 0,
  totalMessages: 0,
  projectCount: 0,
  updateCount: 0,
  sessionCount: 0,
  skillCount: 0,
  certCount: 0,
  dbLatencyMs: null,
  loading: true,
};

async function loadOverviewStats() {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const [
    aiRes,
    messages,
    unread,
    projects,
    updates,
    skills,
    certs,
  ] = await Promise.all([
    Promise.resolve(
      supabase.from('chat_sessions').select('id', { count: 'exact', head: true })
    ).catch(() => ({ count: 0 })),
    supabase.from('contact_messages').select('id', { count: 'exact', head: true }),
    supabase.from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false)
      .eq('is_archived', false)
      .eq('is_spam', false),
    supabase.from('projects').select('id', { count: 'exact', head: true }),
    supabase.from('updates').select('id', { count: 'exact', head: true }),
    supabase.from('skills').select('id', { count: 'exact', head: true }),
    supabase.from('certifications').select('id', { count: 'exact', head: true }),
  ]);

  const elapsed = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));

  return {
    unreadMessages: unread?.count ?? 0,
    totalMessages: messages?.count ?? 0,
    projectCount: projects?.count ?? 0,
    updateCount: updates?.count ?? 0,
    sessionCount: aiRes?.count ?? 0,
    skillCount: skills?.count ?? 0,
    certCount: certs?.count ?? 0,
    dbLatencyMs: elapsed,
    loading: false,
  };
}

export function useDashboardStats() {
  const [stats, setStats] = useState(() => getCached(STATS_KEY) || EMPTY_STATS);

  useEffect(() => {
    let active = true;

    const run = (force = false) => {
      fetchCached(STATS_KEY, loadOverviewStats, { ttlMs: 25_000, force })
        .then((next) => {
          if (active && next) setStats(next);
        })
        .catch(() => {
          if (active) setStats((prev) => ({ ...prev, loading: false }));
        });
    };

    run(false);

    const unsub = subscribeCache(STATS_KEY, (next) => {
      if (active && next) setStats(next);
    });

    const handleRefresh = () => {
      invalidateCache('stats:');
      run(true);
    };

    window.addEventListener('pcms_force_refresh', handleRefresh);
    window.addEventListener('pcms_data_updated', handleRefresh);

    return () => {
      active = false;
      unsub();
      window.removeEventListener('pcms_force_refresh', handleRefresh);
      window.removeEventListener('pcms_data_updated', handleRefresh);
    };
  }, []);

  return stats;
}
