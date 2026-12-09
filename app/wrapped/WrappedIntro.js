import styles from './wrappedIntro.module.css';

export default function WrappedIntro({ failed, needsLogin, login, exitTo, onRetry }) {
  return (
    <main className={styles.intro} aria-label="BCFC London Wrapped">
      <div className={styles.graphics} aria-hidden="true" />
      <div className={styles.content}>
        <img className={styles.crest} src="/icons/bcfc-wrapped-crest.webp" alt="BCFC London club crest" width="160" height="160" />
        <h1 className={styles.title}><span>2026</span><strong>Wrapped</strong></h1>
        {failed ? (
          <div className={styles.actions}>
            <p role="alert">Wrapped is unavailable right now.</p>
            {needsLogin ? <a className={styles.button} href={login}>Sign in</a> :
              <button className={styles.button} type="button" onClick={onRetry}>Try again</button>}
            <a href={exitTo}>Go back</a>
          </div>
        ) : (
          <div className={styles.loading} role="status">
            <p>Reliving our year…</p>
            <div className={styles.track} aria-hidden="true"><span /></div>
          </div>
        )}
      </div>
    </main>
  );
}
