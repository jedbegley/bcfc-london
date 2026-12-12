import { notFound } from 'next/navigation';
import WrappedArticle from '../../wrapped/WrappedArticle';
import { isWrappedPublished } from '../../wrapped/isPublished';
import { wrappedArticle } from '../../wrapped/release';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  if (!await isWrappedPublished()) return { robots: { index: false, follow: false } };
  const origin = 'https://www.bcfclondon.co.uk';
  const shareImage = {
    url: origin + '/news/bcfc-wrapped-2026-share.jpg',
    width: 1200,
    height: 630,
    alt: 'Bristol City crest above 2026 Wrapped, Out Now',
  };
  return {
    title: wrappedArticle.title,
    description: wrappedArticle.summary,
    alternates: { canonical: origin + wrappedArticle.link },
    openGraph: {
      type: 'article',
      title: wrappedArticle.title,
      description: wrappedArticle.summary,
      url: origin + wrappedArticle.link,
      images: [shareImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: wrappedArticle.title,
      description: wrappedArticle.summary,
      images: [shareImage],
    },
  };
}

export default async function Page() {
  if (!await isWrappedPublished()) notFound();
  return <main><WrappedArticle /></main>;
}
