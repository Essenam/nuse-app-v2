import { ReactNode } from 'react';

export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Mobile: full screen */}
      <div className="lg:hidden min-h-screen" style={{ background: 'var(--sc-ivory)' }}>
        {children}
      </div>
      {/* Desktop: framed */}
      <div className="hidden lg:flex min-h-screen items-center justify-center py-10" style={{ background: 'linear-gradient(180deg,hsl(276 52% 12%),hsl(276 52% 8%))' }}>
        <div
          className="relative"
          style={{
            width: 400,
            height: 820,
            borderRadius: 48,
            background: '#0c0c0c',
            padding: 12,
            boxShadow: '0 30px 60px rgba(0,0,0,.45)',
          }}
        >
          <div
            className="overflow-y-auto"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 36,
              background: 'var(--sc-ivory)',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
