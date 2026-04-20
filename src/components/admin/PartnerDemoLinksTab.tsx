// Admin tool: generate personalized /partner-demo?for=... links for MFI prospects.
// Pure client-side (no DB) — admins type a partner name, get a copyable link they can email/WhatsApp.
// Recent generated links are remembered in localStorage so the admin can re-copy without retyping.

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy, ExternalLink, Trash2, Link2 } from 'lucide-react';
import type { useToast } from '@/hooks/use-toast';

const LS_KEY = 'nuse_admin_partner_demo_links_v1';
const MAX_RECENT = 20;

type RecentLink = { name: string; url: string; createdAt: string };

function loadRecent(): RecentLink[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as RecentLink[]) : [];
  } catch {
    return [];
  }
}

function saveRecent(items: RecentLink[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(items.slice(0, MAX_RECENT)));
  } catch {
    /* ignore quota */
  }
}

export default function PartnerDemoLinksTab({
  toast,
}: {
  toast: ReturnType<typeof useToast>['toast'];
}) {
  const [name, setName] = useState('');
  const [recent, setRecent] = useState<RecentLink[]>(() => loadRecent());

  // Build the link off the current origin so it works in preview, published, and custom domains.
  const origin = useMemo(
    () => (typeof window !== 'undefined' ? window.location.origin : 'https://nuse-app.lovable.app'),
    [],
  );

  const trimmed = name.trim();
  const previewUrl = trimmed
    ? `${origin}/partner-demo?for=${encodeURIComponent(trimmed)}`
    : `${origin}/partner-demo`;

  useEffect(() => {
    saveRecent(recent);
  }, [recent]);

  const copy = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Copied', description: label });
    } catch {
      toast({ title: 'Copy failed', description: 'Select and copy manually.', variant: 'destructive' });
    }
  };

  const handleGenerate = async () => {
    if (!trimmed) return;
    await copy(previewUrl, `Demo link for ${trimmed}`);
    setRecent((prev) => {
      const without = prev.filter((r) => r.name.toLowerCase() !== trimmed.toLowerCase());
      return [{ name: trimmed, url: previewUrl, createdAt: new Date().toISOString() }, ...without];
    });
    setName('');
  };

  const removeRecent = (url: string) => {
    setRecent((prev) => prev.filter((r) => r.url !== url));
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Link2 className="w-4 h-4" /> Partner demo links
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Generate a personalized demo URL for an MFI prospect. They open it without a Lovable login,
              accept the NDA by typing the same name, and explore the demo.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. FUCEC-Togo"
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleGenerate();
              }}
            />
            <Button onClick={handleGenerate} disabled={!trimmed} className="gap-1">
              <Copy className="w-4 h-4" /> Generate &amp; copy
            </Button>
          </div>

          <div className="bg-muted/40 rounded-md p-2 text-xs font-mono break-all">{previewUrl}</div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => copy(previewUrl, 'Link copied')}
              disabled={!trimmed}
              className="gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy link
            </Button>
            <Button size="sm" variant="outline" asChild disabled={!trimmed}>
              <a href={previewUrl} target="_blank" rel="noreferrer" className="gap-1 flex items-center">
                <ExternalLink className="w-3.5 h-3.5" /> Open
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {recent.length > 0 && (
        <Card>
          <CardContent className="pt-6 space-y-2">
            <h3 className="text-sm font-semibold">Recent links</h3>
            <ul className="divide-y">
              {recent.map((r) => (
                <li key={r.url} className="py-2 flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{r.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{r.url}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => copy(r.url, `Copied ${r.name}`)} className="gap-1">
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <a href={r.url} target="_blank" rel="noreferrer">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeRecent(r.url)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
