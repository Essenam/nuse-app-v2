import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Shield, ShieldOff, UserPlus, Trash2, Plus, KeyRound, Copy, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getAllProfiles, getAllTransactions, getAllRoles, addRole, removeRole, getCustomCategories, addCustomCategory, deleteCustomCategory, getAllLessonProgress, adminCreateUser, adminResetPin } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function Admin() {
  useLanguage();
  const { isAdmin, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  if (!isAdmin) return <div className="p-8 text-center text-muted-foreground">Access denied</div>;

  return (
    <div className="pb-20 px-4 pt-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold mb-4 flex items-center gap-2">
        🛡️ {t('admin')}
        <span className={`text-xs px-2 py-0.5 rounded-full ${isSuperAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          {isSuperAdmin ? 'Super Admin' : 'Admin'}
        </span>
      </h1>
      <Tabs defaultValue="users">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="users" className="flex-1">{t('users')}</TabsTrigger>
          <TabsTrigger value="categories" className="flex-1">{t('categories')}</TabsTrigger>
          <TabsTrigger value="stats" className="flex-1">{t('stats')}</TabsTrigger>
          <TabsTrigger value="content" className="flex-1">{t('content')}</TabsTrigger>
        </TabsList>

        <TabsContent value="users"><UsersTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="categories"><CategoriesTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="stats"><StatsTab /></TabsContent>
        <TabsContent value="content"><ContentTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function UsersTab({ queryClient, toast, isSuperAdmin }: { queryClient: any; toast: any; isSuperAdmin: boolean }) {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);
  const [pinDialog, setPinDialog] = useState<{ pin: string; label: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });
  const { data: roles = [] } = useQuery({ queryKey: ['admin-roles'], queryFn: getAllRoles });

  const isUserAdmin = (userId: string) => roles.some(r => r.user_id === userId && r.role === 'admin');

  const toggleAdmin = async (userId: string) => {
    if (isUserAdmin(userId)) await removeRole(userId, 'admin');
    else await addRole(userId, 'admin');
    queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
  };

  const handleAddUser = async () => {
    if (!newName.trim() || !newPhone.trim()) return;
    setAdding(true);
    try {
      const { pin } = await adminCreateUser(newName.trim(), newPhone.trim());
      setNewName(''); setNewPhone('');
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, label: t('userCreatedPin') });
    } catch (err: any) {
      toast({ title: err.message, variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const handleResetPin = async (userId: string) => {
    if (!confirm(t('confirmResetPin'))) return;
    try {
      const { pin } = await adminResetPin(userId);
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, label: t('pinResetTo') });
    } catch (err: any) {
      toast({ title: err.message, variant: 'destructive' });
    }
  };

  const copyPin = async (pin: string) => {
    await navigator.clipboard.writeText(pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4" /> {t('addUser')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder={t('name')} value={newName} onChange={e => setNewName(e.target.value)} className="h-10" />
            <Input placeholder={t('phone')} type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="h-10" />
            <Button onClick={handleAddUser} disabled={adding} className="h-10 whitespace-nowrap">{adding ? '...' : t('addUser')}</Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">A 4-digit PIN will be generated and shown to you.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 p-0 sm:p-4">
          <h3 className="text-sm font-semibold mb-3 px-4 sm:px-0">{t('totalUsers')}: {profiles.length}</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('phone')}</TableHead>
                  <TableHead>{t('pendingPin')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name || '—'}</TableCell>
                    <TableCell>{p.phone || '—'}</TableCell>
                    <TableCell>
                      {p.must_change_pin && p.initial_pin ? (
                        <button
                          onClick={() => setPinDialog({ pin: p.initial_pin, label: t('pendingPin') })}
                          className="font-mono text-sm bg-primary/10 text-primary px-2 py-0.5 rounded hover:bg-primary/20"
                        >
                          {p.initial_pin}
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => handleResetPin(p.id)} className="gap-1 h-7">
                          <KeyRound className="w-3 h-3" /> {t('resetPin')}
                        </Button>
                        {isSuperAdmin && (
                          <Button
                            size="sm"
                            variant={isUserAdmin(p.id) ? 'default' : 'outline'}
                            onClick={() => toggleAdmin(p.id)}
                            className="gap-1 h-7"
                          >
                            {isUserAdmin(p.id) ? <ShieldOff className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                            {isUserAdmin(p.id) ? t('removeAdmin') : t('addAdmin')}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!pinDialog} onOpenChange={(o) => !o && setPinDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{pinDialog?.label}</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="text-5xl font-bold tracking-[0.3em] font-mono text-primary">{pinDialog?.pin}</div>
            <Button variant="outline" onClick={() => pinDialog && copyPin(pinDialog.pin)} className="gap-2">
              {copied ? <><Check className="w-4 h-4" /> {t('copied')}</> : <><Copy className="w-4 h-4" /> {t('copyPin')}</>}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              This PIN stays visible here until the user changes it on first login.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setPinDialog(null)} className="w-full">OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriesTab({ queryClient, toast, isSuperAdmin }: { queryClient: any; toast: any; isSuperAdmin: boolean }) {
  const [catType, setCatType] = useState<string>('business_type');
  const [newId, setNewId] = useState('');
  const [newIcon, setNewIcon] = useState('');
  const [newLabel, setNewLabel] = useState('');

  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: getCustomCategories });

  const filtered = categories.filter(c => c.type === catType);

  const handleAdd = async () => {
    if (!newId || !newLabel) return;
    await addCustomCategory({
      type: catType,
      category_id: newId.trim(),
      icon: newIcon || '➕',
      label_key: newLabel.trim(),
      sort_order: filtered.length,
    });
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    setNewId(''); setNewIcon(''); setNewLabel('');
    toast({ title: 'Category added!', duration: 2000 });
  };

  const handleDelete = async (id: string) => {
    await deleteCustomCategory(id);
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    toast({ title: t('deleted'), duration: 2000 });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {['business_type', 'income', 'expense', 'work_location'].map(ct => (
          <Button key={ct} variant={catType === ct ? 'default' : 'outline'} size="sm" onClick={() => setCatType(ct)}>
            {ct.replace('_', ' ')}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Plus className="w-4 h-4" /> {t('addCategory')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder="ID (e.g. crafts)" value={newId} onChange={e => setNewId(e.target.value)} className="h-10" />
            <Input placeholder="Icon (emoji)" value={newIcon} onChange={e => setNewIcon(e.target.value)} className="h-10 w-20" />
            <Input placeholder="Label key" value={newLabel} onChange={e => setNewLabel(e.target.value)} className="h-10" />
            <Button onClick={handleAdd} className="h-10">{t('addCategory')}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {filtered.map(c => (
          <Card key={c.id}>
            <CardContent className="py-3 px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{c.icon}</span>
                <div>
                  <p className="font-medium text-sm">{c.label_key}</p>
                  <p className="text-xs text-muted-foreground">{c.category_id}</p>
                </div>
              </div>
              {isSuperAdmin && (
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No custom categories yet</p>}
      </div>
    </div>
  );
}

function StatsTab() {
  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });
  const { data: transactions = [] } = useQuery({ queryKey: ['admin-transactions'], queryFn: getAllTransactions });

  const totalIncome = transactions.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
  const totalExpenses = transactions.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);

  const categoryBreakdown = transactions.reduce((acc, tx) => {
    const key = `${tx.type}:${tx.category || 'other'}`;
    acc[key] = (acc[key] || 0) + Number(tx.amount);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <StatBox label={t('totalUsers')} value={String(profiles.length)} />
        <StatBox label={t('totalTransactions')} value={String(transactions.length)} />
        <StatBox label={t('totalIncome')} value={`${totalIncome.toLocaleString()} CFA`} className="text-success" />
        <StatBox label={t('totalExpenses')} value={`${totalExpenses.toLocaleString()} CFA`} className="text-destructive" />
      </div>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Category Breakdown</h3>
          <div className="space-y-2">
            {Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]).map(([key, amount]) => {
              const [type, cat] = key.split(':');
              return (
                <div key={key} className="flex justify-between items-center text-sm">
                  <span className="capitalize">{t(cat)} ({type})</span>
                  <span className={`font-bold ${type === 'income' ? 'text-success' : 'text-destructive'}`}>{amount.toLocaleString()} CFA</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ContentTab() {
  const { data: lessonProgress = [] } = useQuery({ queryKey: ['admin-lesson-progress'], queryFn: getAllLessonProgress });

  const lessonStats = lessonProgress.reduce((acc, lp) => {
    if (!acc[lp.lesson_id]) acc[lp.lesson_id] = { completed: 0, total: 0, totalScore: 0 };
    acc[lp.lesson_id].total++;
    if (lp.completed) acc[lp.lesson_id].completed++;
    acc[lp.lesson_id].totalScore += lp.quiz_score || 0;
    return acc;
  }, {} as Record<string, { completed: number; total: number; totalScore: number }>);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Lesson Completion Stats</h3>
          {Object.keys(lessonStats).length === 0 ? (
            <p className="text-sm text-muted-foreground">No lesson data yet</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(lessonStats).map(([lessonId, stats]) => (
                <div key={lessonId} className="flex justify-between items-center">
                  <span className="text-sm font-medium">Lesson {lessonId}</span>
                  <div className="text-xs text-muted-foreground">
                    {stats.completed}/{stats.total} completed · Avg score: {stats.total > 0 ? Math.round(stats.totalScore / stats.total) : 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatBox({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 px-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className={`text-lg font-bold ${className}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
