import { redirect } from 'next/navigation';
import WrappedEntry from './WrappedEntry';

export const metadata = {
  title: '2026 Wrapped | BCFC London',
  robots: { index: false, follow: false, nocache: true },
};

export default async function WrappedPage({ searchParams }) {
  const { view, from } = await searchParams;
  if (view === 'preview-player' || view === 'preview-example') redirect('/wrapped?view=preview');
  if (view === 'player') redirect('/wrapped');
  return <WrappedEntry key={view ?? 'club'} view={view ?? 'club'} exitTo={from === 'dashboard' ? '/dashboard' : from === 'news' ? '/news/bcfc-london-2026-wrapped' : '/'} />;
}
