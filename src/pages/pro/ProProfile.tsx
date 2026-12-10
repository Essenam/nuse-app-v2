import { errorMessage } from '@/lib/errors';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sparkles, Target, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { upsertProGoal, type ProGoal } from '@/lib/proApi';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

const GOAL_TYPES: { type: ProGoal['type']; label: string }[] = [
  { type: 'weekly_sales',    label: 'Objectif ventes hebdomadaires (CFA)' },
  { type: 'monthly_sales',  label: 'Objectif ventes mensuelles (CFA)' },
  { type: 'monthly_profit', label: 'Objectif bénéfice mensuel (CFA)' },
  { type: 'monthly_savings', label: 'Objectif épargne mensuelle (CFA)' },
];

export default function ProProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [goals, setGoals] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const handleSaveGoals = async () => {
    if (!user) return;
    setBusy(true);
    try {
      for (const [type, raw] of Object.entries(goals)) {
        const target = Number(raw);
        if (!isNaN(target) && target > 0) {
          await upsertProGoal({ user_id: user.id, type: type as ProGoal['type'], target });
        }
      }
      toast({ title: 'Objectifs enregistrés' });
    } catch (e: unknown) {
      toast({ title: 'Erreur', description: errorMessage(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Profil Pro</h1>
        <p className="text-sm text-muted-foreground">Vos informations et objectifs</p>
      </div>

      {/* Pro badge */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="pt-4 pb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-bold">{profile?.name}</p>
            <p className="text-xs text-muted-foreground">{profile?.phone}</p>
            <p className="text-xs font-medium text-primary mt-0.5">Compte Pro</p>
          </div>
        </CardContent>
      </Card>

      {/* Goals */}
      <Card>
        <CardHeader className="pb-2 pt-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm">Mes objectifs</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {GOAL_TYPES.map(({ type, label }) => (
            <div key={type} className="space-y-1">
              <Label className="text-xs text-muted-foreground">{label}</Label>
              <Input
                type="number"
                inputMode="numeric"
                placeholder="0"
                value={goals[type] ?? ''}
                onChange={(e) => setGoals((prev) => ({ ...prev, [type]: e.target.value }))}
              />
            </div>
          ))}
          <Button size="sm" onClick={handleSaveGoals} disabled={busy} className="mt-2">
            {busy ? '…' : 'Enregistrer les objectifs'}
          </Button>
        </CardContent>
      </Card>

      {/* Account info */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="text-sm font-semibold">Compte</h3>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nom</Label>
            <p className="text-sm">{profile?.name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Téléphone</Label>
            <p className="text-sm">{profile?.phone ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Activité</Label>
            <p className="text-sm">{(profile?.business_types ?? []).join(', ') || '—'}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5 mt-2">
            <LogOut className="w-4 h-4" /> Se déconnecter
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
