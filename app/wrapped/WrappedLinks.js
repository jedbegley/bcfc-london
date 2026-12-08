'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../browserSupabase';
import styles from './wrapped.module.css';

export default function WrappedLinks() {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    let request;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT'].includes(event)) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      setStatus(null);
      const headers = session ? { Authorization: `Bearer ${session.access_token}` } : {};
      fetch('/api/wrapped?view=status', { headers, cache: 'no-store', signal: controller.signal })
        .then((response) => response.ok ? response.json() : null)
        .then((payload) => { if (!controller.signal.aborted) setStatus(payload); })
        .catch(() => {});
    });
    return () => {
      subscription.unsubscribe();
      request?.abort();
    };
  }, []);

  if (!status) return null;
  return <section className={styles.banner} aria-label="2026 Wrapped">
    <h2>Your 2026 Wrapped is here</h2>
    <a href="/wrapped">Explore the Club Wrapped</a>
    {status.eligible && <a href="/wrapped?view=player">Discover your Player Wrapped</a>}
  </section>;
}
