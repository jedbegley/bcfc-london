import WrappedEntry from './WrappedEntry';

export const metadata = {
  title: '2026 Wrapped | BCFC London',
  robots: { index: false, follow: false, nocache: true },
};

export default async function WrappedPage({ searchParams }) {
  const { view } = await searchParams;
  return <WrappedEntry key={view ?? 'club'} view={view ?? 'club'} />;
}
