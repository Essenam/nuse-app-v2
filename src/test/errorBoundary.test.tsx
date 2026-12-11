import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ErrorBoundary from '@/components/ErrorBoundary';

function Broken(): JSX.Element { throw new Error('boom'); }

describe('ErrorBoundary', () => {
  it('shows a friendly retry screen instead of a blank page', () => {
    localStorage.setItem('nuse_lang', 'fr');
    const report = vi.fn();
    window.__nuseReportError = report;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><Broken /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Réessayer')).toBeTruthy();
    expect(report).toHaveBeenCalled();
  });
});
