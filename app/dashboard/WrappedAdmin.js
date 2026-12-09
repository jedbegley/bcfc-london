"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../browserSupabase';
import WrappedArticle from '../wrapped/WrappedArticle';
import styles from '../wrapped/wrapped.module.css';

export default function WrappedAdmin() {
  const [published, setPublished] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    supabase.from('wrapped_editions').select('published').eq('edition', 2026)
      .abortSignal(controller.signal).maybeSingle().then(({ data }) => {
        if (!controller.signal.aborted) setPublished(data?.published ?? null);
      });
    return () => controller.abort();
  }, []);

  async function changeRelease() {
    const next = !published;
    if (!window.confirm(next ? 'Publish Club Wrapped, the featured article and the dashboard shortcut?' : 'Unpublish Club Wrapped, the article and the dashboard shortcut? Previously delivered notifications cannot be recalled.')) return;
    setBusy(true);
    setMessage('');
    try {
      const { data, error } = await supabase.rpc('set_wrapped_2026_publication', { p_publish: next });
      if (error) throw error;
      setPublished(data);
      window.dispatchEvent(new Event('bcfc-wrapped-release'));
      setMessage(data ? 'Club Wrapped is live. You can send an announcement separately below.' : 'Club Wrapped is private.');
    } catch {
      setMessage('The release could not be changed. Refresh to check the current status.');
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.launchAdmin}>
    <h2>Club Wrapped release</h2>
    <p>{published === null ? 'Publication status unavailable.' : published ? 'Published' : 'Private preview'}</p>
    <p><a href="/wrapped?view=preview">Preview Club Wrapped</a></p>
    <details><summary>Preview the featured article</summary><WrappedArticle preview /></details>
    <button className={styles.launchButton} type="button" disabled={busy || published === null} onClick={changeRelease}>
      {published ? 'Unpublish Club Wrapped' : 'Publish Club Wrapped'}
    </button>
    <p role="status">{message}</p>
  </section>;
}
