'use client';

import { useEffect, useState } from 'react';
import styles from './wrapped.module.css';

export default function WrappedLinks() {
  const [published, setPublished] = useState(false);
  useEffect(() => {
    let request;
    function load() {
      request?.abort();
      const current = new AbortController();
      request = current;
      fetch('/api/wrapped?view=status', { cache: 'no-store', signal: current.signal })
        .then(response => { if (!current.signal.aborted) setPublished(response.ok); })
        .catch(() => {});
    }
    load();
    window.addEventListener('bcfc-wrapped-release', load);
    return () => {
      request?.abort();
      window.removeEventListener('bcfc-wrapped-release', load);
    };
  }, []);

  if (!published) return null;
  return <section className={styles.banner} aria-label="2026 Wrapped">
    <h2>Your 2026 Wrapped is here</h2>
    <a href="/wrapped?from=dashboard">Explore the Club Wrapped</a>
  </section>;
}
