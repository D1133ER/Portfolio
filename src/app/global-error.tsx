'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Portfolio] Root error:', error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: '#000080',
            color: '#fff',
            fontFamily: 'Tahoma, Arial, sans-serif',
          }}
        >
          <div style={{ maxWidth: 650, width: '100%' }}>
            <div
              style={{
                display: 'inline-block',
                padding: '2px 8px',
                marginBottom: 24,
                fontSize: 15,
                fontWeight: 700,
                background: '#aaa',
                color: '#000080',
              }}
            >
              Windows
            </div>
            <div style={{ fontSize: 15, lineHeight: 1.6, display: 'grid', gap: 16 }}>
              <p style={{ margin: 0 }}>
                A problem has been detected and the portfolio has been stopped to
                prevent damage to your browsing experience.
              </p>
              <p style={{ margin: 0, fontWeight: 700, fontFamily: 'monospace' }}>
                APPLICATION_ERROR
              </p>
              <p style={{ margin: 0 }}>
                This usually happens right after the site is updated while your
                browser still has an older copy cached. Reloading the page fixes it.
              </p>
            </div>
            <div style={{ marginTop: 36, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '10px 24px',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#fff',
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.5)',
                  cursor: 'pointer',
                }}
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={() => reset()}
                style={{
                  padding: '10px 24px',
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.8)',
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.3)',
                  cursor: 'pointer',
                }}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
