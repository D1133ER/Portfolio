import type { Metadata } from 'next';
import PortfolioApp from '@/components/PortfolioApp';

// The interactive app lives at /desktop; the crawlable landing page is the
// static shell served at `/` (see src/app/api/shell/route.ts + next.config.ts).
// Keep /desktop out of the index so it doesn't compete with the canonical `/`.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default async function DesktopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const enter = params.enter === '1' ? 'desktop' : undefined;

  return <PortfolioApp initialPhase={enter} />;
}
