'use client';

import { useEffect, useState } from 'react';
import styles from './wrapped.module.css';

export default function WrappedLinks() {
  const [published, setPublished] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetch('/api/wrapped?view=status', { cache: 'no-store', signal: request.signal })
      .then((response) => { if (!request.signal.aborted) setPublished(response.ok); })
      .catch(() => {});
    return () => request.abort();
  }, []);

  if (!published) return null;
  return <section className={styles.banner} aria-label="2026 Wrapped">
    <h2>Your 2026 Wrapped is here</h2>
    <a href="/wrapped">Explore the Club Wrapped</a>
  </section>;
}
