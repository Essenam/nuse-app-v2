import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '@/lib/i18n';

// Audit M5: a crash in one screen used to leave a blank white page.
// This shows a friendly screen with "Try again" instead, and hands the error
// to window.__nuseReportError when a monitoring tool (e.g. Sentry) is plugged in.
type Props = { children: ReactNode };
type State = { failed: boolean };

declare global {
  interface Window { __nuseReportError?: (error: unknown, info?: unknown) => void }
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Nuse crashed', error, info.componentStack);
    try { window.__nuseReportError?.(error, { componentStack: info.componentStack }); } catch { /* ignore */ }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-6 text-center bg-background">
        <div className="text-5xl" aria-hidden>🙏</div>
        <h1 className="text-xl font-extrabold">{t('crashTitle')}</h1>
        <p className="text-sm text-muted-foreground max-w-xs">{t('crashBody')}</p>
        <button
          onClick={() => window.location.reload()}
          className="nuse-cta h-12 px-6 rounded-2xl font-bold"
        >
          {t('crashRetry')}
        </button>
        <a href="/home" className="text-sm font-semibold text-primary underline">{t('crashHome')}</a>
      </div>
    );
  }
}
