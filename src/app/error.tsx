'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Portfolio] Client error:', error);
  }, [error]);

  return (
    <div
      className="min-h-[100dvh] flex flex-col items-center justify-center p-6 font-[Tahoma,Arial,sans-serif]"
      style={{ background: '#000080' }}
    >
      <div
        className="fixed inset-0 pointer-events-none z-10"
        style={{
          background:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.1) 2px, rgba(0,0,0,0.1) 4px)',
        }}
      />

      <div className="max-w-[650px] w-full text-white relative z-20">
        <div className="mb-6">
          <span
            className="inline-block px-2 py-0.5 text-[15px] font-bold"
            style={{ background: '#aaa', color: '#000080' }}
          >
            Windows
          </span>
        </div>

        <div className="text-[15px] leading-relaxed space-y-4">
          <p>
            A problem has been detected and the portfolio has been stopped to
            prevent damage to your browsing experience.
          </p>

          <p className="font-bold font-mono text-[14px] tracking-wide">
            APPLICATION_ERROR
          </p>

          <p>
            This usually happens right after the site is updated while your
            browser still has an older copy cached. Reloading the page fixes it.
          </p>

          <p className="font-bold mt-6">Technical information:</p>
          <p className="font-mono text-[13px] break-words">
            *** STOP: 0x00000000 ({error?.digest ? `digest ${error.digest}` : 'client exception'})
          </p>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-block px-6 py-2.5 text-[13px] font-bold text-white border border-white/50 hover:bg-white/10 transition-colors cursor-pointer"
          >
            Reload page
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-block px-6 py-2.5 text-[13px] font-bold text-white/80 border border-white/30 hover:bg-white/10 transition-colors cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 text-[13px] font-bold text-white/80 border border-white/30 hover:bg-white/10 transition-colors"
          >
            Return to Desktop
          </Link>
        </div>
      </div>
    </div>
  );
}
