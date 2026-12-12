import Image from 'next/image';
import { wrappedArticle } from './release';
import styles from './wrapped.module.css';

export default function WrappedArticle({ preview = false }) {
  return <article className={styles.launchArticle}>
    <Image src="/news/bcfc-wrapped-2026-article.jpg" alt={wrappedArticle.imageAlt}
      width={1200} height={630} sizes="(max-width: 760px) 94vw, 760px" />
    <p>{wrappedArticle.displayDate}</p>
    <h1>{wrappedArticle.title}</h1>
    <p>{wrappedArticle.summary}</p>
    <p>Tap or swipe through the story to relive the goals, the awards and the moments we’ll still be talking about next season.</p>
    <a className={styles.launchButton} href={preview ? '/wrapped?view=preview' : '/wrapped?from=news'}>View our 2026 Wrapped</a>
  </article>;
}
