'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../browserSupabase';
import Story from './Story';
import { playerSlides } from './playerSlides.mjs';
import styles from './wrapped.module.css';

export default function WrappedEntry({ view }) {
  const [result, setResult] = useState(null);
  const [signedIn, setSignedIn] = useState(false);
  const preview = view.startsWith('preview');

  useEffect(() => {
    let request;
    let account;
    async function load(session) {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      setResult(null);
      setSignedIn(Boolean(session));
      try {
        const headers = session ? { Authorization: `Bearer ${session.access_token}` } : {};
        const response = await fetch(`/api/wrapped?view=${encodeURIComponent(view)}`, { headers, signal: controller.signal, cache: 'no-store' });
        const payload = response.ok ? await response.json() : { unavailable: true };
        if (!controller.signal.aborted) setResult(payload);
      } catch {
        if (!controller.signal.aborted) setResult({ unavailable: true });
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
    };
  }, [view]);

  const needsLogin = (preview || view === 'player') && !signedIn;
  const login = '/login?next=' + encodeURIComponent('/wrapped?view=' + view);
  if (!result || result.unavailable) return (
    <main className={styles.waiting}>
      <img src="/icons/bcfc-192.png" alt="BCFC London" width="74" height="74" />
      <h1>{result ? 'Wrapped is unavailable' : 'Loading Wrapped…'}</h1>
      {result && <a href={needsLogin ? login : signedIn ? '/dashboard' : '/'}>{needsLogin ? 'Sign in' : signedIn ? 'Return to the dashboard' : 'Back to BCFC London'}</a>}
    </main>
  );

  const story = result.player ? playerSlides(result.player) : result.club;
  return <Story
    {...story}
    preview={preview}
    eligible={result.eligible}
    player={Boolean(result.player)}
  />;
}
