import { notFound } from 'next/navigation';
import WrappedArticle from '../../wrapped/WrappedArticle';
import { isWrappedPublished } from '../../wrapped/isPublished';
import { wrappedArticle } from '../../wrapped/release';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  if (!await isWrappedPublished()) return { robots: { index: false, follow: false } };
  const origin = 'https://www.bcfclondon.co.uk';
  return {
    title: wrappedArticle.title,
    description: wrappedArticle.summary,
    alternates: { canonical: origin + wrappedArticle.link },
    openGraph: {
      type: 'article',
      title: wrappedArticle.title,
      description: wrappedArticle.summary,
      url: origin + wrappedArticle.link,
      images: [{ url: origin + wrappedArticle.image, width: 1200, height: 630, alt: wrappedArticle.imageAlt }],
    },
  };
}

export default async function Page() {
  if (!await isWrappedPublished()) notFound();
  return <main><WrappedArticle /></main>;
}
