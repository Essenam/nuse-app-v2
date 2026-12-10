import { errorMessage, type ToastFn } from '@/lib/errors';
import { useState, useRef, useMemo } from 'react';
import { csvCell } from '@/lib/csv';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Mic, MicOff, Trash2, Upload, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

type Row = {
  id: string;
  user_id: string;
  language: string;
  original_transcript: string;
  corrected_transcript: string;
  audio_path: string | null;
  created_at: string;
  consent_to_training: boolean;
  reviewed_for_training: boolean;
  training_approved_at: string | null;
};

type Profile = { id: string; name: string | null; phone: string | null };

async function fetchCorrections(): Promise<Row[]> {
  const { data, error } = await supabase
    .from('voice_corrections')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as Row[];
}

async function fetchProfilesLite(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('id,name,phone');
  if (error) throw error;
  return (data ?? []) as Profile[];
}

async function signedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('voice-corrections')
    .createSignedUrl(path, 60 * 10);
  if (error) {
    console.error('signed url', error);
    return null;
  }
  return data.signedUrl;
}

export default function VoiceCorrectionsTab({ toast }: { toast: ToastFn }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [langFilter, setLangFilter] = useState<string>('all');
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [exporting, setExporting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const { data: rows = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-voice-corrections'],
    queryFn: fetchCorrections,
  });
  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles-lite'],
    queryFn: fetchProfilesLite,
  });

  const profileMap = useMemo(() => {
    const m: Record<string, Profile> = {};
    profiles.forEach((p) => (m[p.id] = p));
    return m;
  }, [profiles]);

  const filtered = useMemo(
    () => (langFilter === 'all' ? rows : rows.filter((r) => r.language === langFilter)),
    [rows, langFilter],
  );

  const ensureAudio = async (row: Row) => {
    if (!row.audio_path || audioUrls[row.id]) return;
    const url = await signedUrl(row.audio_path);
    if (url) setAudioUrls((prev) => ({ ...prev, [row.id]: url }));
  };

  const handleDelete = async (row: Row) => {
    if (!confirm('Delete this correction?')) return;
    setDeletingId(row.id);
    try {
      if (row.audio_path) {
        await supabase.storage.from('voice-corrections').remove([row.audio_path]);
      }
      const { error } = await supabase.from('voice_corrections').delete().eq('id', row.id);
      if (error) throw error;
      toast({ title: 'Deleted', duration: 1500 });
      qc.invalidateQueries({ queryKey: ['admin-voice-corrections'] });
    } catch (e: unknown) {
      toast({ title: 'Delete failed', description: errorMessage(e) ?? 'unknown', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  // Copy a consented recording to the anonymized voice-training bucket.
  // The path in voice-training uses only {language}/{uuid}.webm — no user_id.
  const handleApproveForTraining = async (row: Row) => {
    if (!row.consent_to_training) {
      toast({ title: 'No consent on this recording', variant: 'destructive' });
      return;
    }
    if (!row.audio_path) {
      toast({ title: 'No audio file to approve', variant: 'destructive' });
      return;
    }
    setApprovingId(row.id);
    try {
      // Download from voice-corrections (has user_id in path)
      const { data: blob, error: dlErr } = await supabase.storage
        .from('voice-corrections')
        .download(row.audio_path);
      if (dlErr || !blob) throw dlErr ?? new Error('Download failed');

      // Re-upload to voice-training with anonymized path
      const ext = row.audio_path.split('.').pop() ?? 'webm';
      const anonPath = `${row.language}/${row.id}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('voice-training')
        .upload(anonPath, blob, { contentType: blob.type || 'audio/webm', upsert: true });
      if (upErr) throw upErr;

      // Mark reviewed in DB
      const { error: dbErr } = await supabase
        .from('voice_corrections')
        .update({ reviewed_for_training: true, training_approved_at: new Date().toISOString() })
        .eq('id', row.id);
      if (dbErr) throw dbErr;

      toast({ title: '✓ Approved for training', duration: 2000 });
      qc.invalidateQueries({ queryKey: ['admin-voice-corrections'] });
    } catch (e: unknown) {
      toast({ title: 'Approval failed', description: errorMessage(e) ?? 'unknown', variant: 'destructive' });
    } finally {
      setApprovingId(null);
    }
  };

  const handleExportCsv = async () => {
    const header = 'id,user_id,user_name,language,original_transcript,corrected_transcript,audio_path,created_at\n';
    const escape = (v: string) => csvCell(v);
    const lines = filtered
      .map((r) =>
        [
          r.id,
          r.user_id,
          profileMap[r.user_id]?.name ?? '',
          r.language,
          r.original_transcript,
          r.corrected_transcript,
          r.audio_path ?? '',
          r.created_at,
        ]
          .map((v) => escape(String(v)))
          .join(','),
      )
      .join('\n');
    const blob = new Blob([header + lines], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-corrections-${langFilter}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportZip = async () => {
    setExporting(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const manifest: { id: string; language: string; original_transcript: string; corrected_transcript: string; audio_file: string | null; reviewed_for_training: boolean; created_at: string }[] = [];

      // Only export consented rows — no user PII in the ZIP
      const exportable = filtered.filter((r) => r.consent_to_training);

      for (let i = 0; i < exportable.length; i++) {
        const r = exportable[i];
        // Manifest has NO user_id or user_name — anonymized for training
        manifest.push({
          id: r.id,
          language: r.language,
          original_transcript: r.original_transcript,
          corrected_transcript: r.corrected_transcript,
          audio_file: r.audio_path ? `audio/${r.id}.webm` : null,
          reviewed_for_training: r.reviewed_for_training,
          created_at: r.created_at,
        });
        if (r.audio_path) {
          const { data, error } = await supabase.storage
            .from('voice-corrections')
            .download(r.audio_path);
          if (!error && data) {
            zip.file(`audio/${r.id}.webm`, data);
          }
        }
      }
      zip.file('manifest.json', JSON.stringify(manifest, null, 2));
      if (exportable.length === 0) {
        toast({ title: 'No consented recordings to export', variant: 'destructive' });
        setExporting(false);
        return;
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `voice-corrections-${langFilter}-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Export ready', duration: 2000 });
    } catch (e: unknown) {
      console.error(e);
      toast({ title: 'Export failed', description: errorMessage(e) ?? 'unknown', variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <UploadCard toast={toast} onUploaded={() => refetch()} adminUserId={user?.id} />

      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={langFilter} onValueChange={setLangFilter}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All languages</SelectItem>
                <SelectItem value="ewe">Eʋegbe</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1">
              <RefreshCw className="w-4 h-4" /> Refresh
            </Button>
            <div className="flex-1" />
            <Button variant="outline" size="sm" onClick={handleExportCsv} className="gap-1">
              <Download className="w-4 h-4" /> CSV
            </Button>
            <Button size="sm" onClick={handleExportZip} disabled={exporting} className="gap-1">
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              ZIP (audio + JSON)
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {filtered.length} record{filtered.length === 1 ? '' : 's'} ·{' '}
            {filtered.filter((r) => r.consent_to_training).length} consented ·{' '}
            {filtered.filter((r) => r.reviewed_for_training).length} approved for training ·{' '}
            ZIP is anonymized (no user PII)
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No corrections yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Lang</TableHead>
                  <TableHead>Original</TableHead>
                  <TableHead>Correction</TableHead>
                  <TableHead>Audio</TableHead>
                  <TableHead>Training</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => {
                  const p = profileMap[row.user_id];
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(row.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs max-w-[120px] truncate" title={`${p?.name ?? ''} · ${p?.phone ?? ''}`}>
                        {p?.name || row.user_id.slice(0, 8)}
                      </TableCell>
                      <TableCell className="text-xs">{row.language}</TableCell>
                      <TableCell className="text-xs max-w-[200px]">
                        <span className="text-muted-foreground line-clamp-2">{row.original_transcript || '—'}</span>
                      </TableCell>
                      <TableCell className="text-xs max-w-[240px]">
                        <span className="line-clamp-2 font-medium">{row.corrected_transcript}</span>
                      </TableCell>
                      <TableCell>
                        {row.audio_path ? (
                          audioUrls[row.id] ? (
                            <audio controls src={audioUrls[row.id]} className="h-8 max-w-[180px]" />
                          ) : (
                            <Button variant="outline" size="sm" onClick={() => ensureAudio(row)}>
                              Load
                            </Button>
                          )
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {row.consent_to_training ? (
                          row.reviewed_for_training ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                              <ShieldCheck className="w-3 h-3" /> Approved
                            </span>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleApproveForTraining(row)}
                              disabled={approvingId === row.id}
                              className="gap-1 text-xs h-7"
                            >
                              {approvingId === row.id
                                ? <Loader2 className="w-3 h-3 animate-spin" />
                                : <ShieldCheck className="w-3 h-3" />}
                              Approve
                            </Button>
                          )
                        ) : (
                          <span className="text-[10px] text-muted-foreground">No consent</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(row)}
                          disabled={deletingId === row.id}
                          className="text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UploadCard({
  toast,
  onUploaded,
  adminUserId,
}: {
  toast: ToastFn;
  onUploaded: () => void;
  adminUserId: string | undefined;
}) {
  const [language, setLanguage] = useState<'ewe' | 'fr' | 'en'>('ewe');
  const [original, setOriginal] = useState('');
  const [corrected, setCorrected] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setBlob = (b: Blob) => {
    setRecordedBlob(b);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(b));
  };

  const startRec = async () => {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast({ title: 'Recording not supported', variant: 'destructive' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const mr = new MediaRecorder(stream, { mimeType: mime });
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setBlob(new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' }));
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch (e: unknown) {
      toast({ title: 'Mic denied', description: errorMessage(e), variant: 'destructive' });
    }
  };
  const stopRec = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const onPickFile = (f: File | undefined) => {
    if (!f) return;
    setBlob(f);
  };

  const reset = () => {
    setOriginal('');
    setCorrected('');
    setRecordedBlob(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!corrected.trim()) {
      toast({ title: 'Correction text required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      let audioPath: string | null = null;
      if (recordedBlob) {
        const ext = recordedBlob.type.includes('webm') ? 'webm' : 'ogg';
        const userId = adminUserId ?? 'admin';
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('voice-corrections')
          .upload(path, recordedBlob, { contentType: recordedBlob.type, upsert: false });
        if (upErr) throw upErr;
        audioPath = path;
      }
      const { error } = await supabase.from('voice_corrections').insert({
        user_id: adminUserId,
        language,
        original_transcript: original.trim() || null,
        corrected_transcript: corrected.trim(),
        audio_path: audioPath,
        consent_to_training: true,
        reviewed_for_training: false,
      });
      if (error) throw error;
      toast({ title: 'Saved', duration: 1500 });
      reset();
      onUploaded();
    } catch (e: unknown) {
      toast({ title: 'Save failed', description: errorMessage(e) ?? 'unknown', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold flex-1">Add training sample</p>
          <Select value={language} onValueChange={(v) => (v === 'ewe' || v === 'fr' || v === 'en') && setLanguage(v)}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ewe">Eʋegbe</SelectItem>
              <SelectItem value="fr">Français</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Textarea
          placeholder="Original transcript (what was said)"
          value={original}
          onChange={(e) => setOriginal(e.target.value)}
          rows={2}
        />
        <Textarea
          placeholder="Corrected transcript *"
          value={corrected}
          onChange={(e) => setCorrected(e.target.value)}
          rows={2}
        />

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={recording ? 'destructive' : 'outline'}
            size="sm"
            onClick={recording ? stopRec : startRec}
            className="gap-1"
          >
            {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {recording ? 'Stop' : 'Record'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="gap-1"
          >
            <Upload className="w-4 h-4" /> Upload audio
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => onPickFile(e.target.files?.[0])}
          />
          {previewUrl && (
            <audio controls src={previewUrl} className="h-8 flex-1 min-w-[140px]" />
          )}
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={handleSubmit} disabled={saving || !corrected.trim()} className="gap-1">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Save sample
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>Reset</Button>
        </div>
      </CardContent>
    </Card>
  );
}
