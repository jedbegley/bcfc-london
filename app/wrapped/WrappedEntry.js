'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../browserSupabase';
import Story from './Story';
import WrappedIntro from './WrappedIntro';
import styles from './wrappedIntro.module.css';

const LOAD_TIMEOUT = 15000;

export default function WrappedEntry({ view, exitTo }) {
  const [result, setResult] = useState(null);
  const [signedIn, setSignedIn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const preview = view === 'preview';

  useEffect(() => {
    let request;
    let account;
    let timeout = setTimeout(() => setResult({ unavailable: true }), LOAD_TIMEOUT);

    async function load(session) {
      clearTimeout(timeout);
      request?.abort();
      const controller = new AbortController();
      request = controller;
      setResult(null);
      setSignedIn(Boolean(session));

      timeout = setTimeout(() => {
        controller.abort();
        setResult({ unavailable: true });
      }, LOAD_TIMEOUT);

      try {
        const headers = session ? { Authorization: `Bearer ${session.access_token}` } : {};
        const response = await fetch(`/api/wrapped?view=${encodeURIComponent(view)}`, {
          headers, signal: controller.signal, cache: 'no-store',
        });
        const payload = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setResult(payload?.club?.slides?.length ? payload : { unavailable: true });
      } catch {
        if (!controller.signal.aborted) setResult({ unavailable: true });
      } finally {
        if (request === controller) clearTimeout(timeout);
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT'].includes(event)) return;
      const nextAccount = session?.user.id ?? null;
      if (account === nextAccount) return;
      account = nextAccount;
      void load(session);
    });

    return () => {
      subscription.unsubscribe();
      request?.abort();
      clearTimeout(timeout);
    };
  }, [view, attempt]);

  if (!result || result.unavailable) {
    return <WrappedIntro failed={Boolean(result)} needsLogin={preview && !signedIn}
      login={'/login?next=' + encodeURIComponent('/wrapped?view=' + view)}
      exitTo={preview && signedIn ? '/dashboard' : exitTo}
      onRetry={() => { setResult(null); setAttempt(current => current + 1); }} />;
  }

  return <div className={styles.arrival}><Story {...result.club} preview={preview} exitTo={exitTo} /></div>;
}
