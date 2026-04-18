import { useState, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Mic, MicOff, Trash2, Upload, Loader2, RefreshCw } from 'lucide-react';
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

export default function VoiceCorrectionsTab({ toast }: { toast: any }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [langFilter, setLangFilter] = useState<string>('all');
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [exporting, setExporting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
    } catch (e: any) {
      toast({ title: 'Delete failed', description: e?.message ?? 'unknown', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = async () => {
    const header = 'id,user_id,user_name,language,original_transcript,corrected_transcript,audio_path,created_at\n';
    const escape = (v: string) => `"${(v ?? '').replace(/\"/g, '""')}"`;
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
      const manifest: any[] = [];

      for (let i = 0; i < filtered.length; i++) {
        const r = filtered[i];
        manifest.push({
          id: r.id,
          user_id: r.user_id,
          user_name: profileMap[r.user_id]?.name ?? null,
          language: r.language,
          original_transcript: r.original_transcript,
          corrected_transcript: r.corrected_transcript,
          audio_file: r.audio_path ? `audio/${r.id}.webm` : null,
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
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `voice-corrections-${langFilter}-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Export ready', duration: 2000 });
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Export failed', description: e?.message ?? 'unknown', variant: 'destructive' });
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
            {filtered.length} record{filtered.length === 1 ? '' : 's'} · ZIP includes audio files + manifest.json for fine-tuning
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
  toast: any;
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
    } catch (e: any) {
      toast({ title: 'Mic denied', description: e?.message, variant: 'destructive' });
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

  const handleSave = async () => {
    if (!adminUserId) return;
    if (!corrected.trim()) {
      toast({ title: 'Add the correct transcript', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      let path: string | null = null;
      if (recordedBlob) {
        const ext = (recordedBlob.type.includes('webm') ? 'webm' : recordedBlob.type.split('/')[1]) || 'webm';
        path = `${adminUserId}/${Date.now()}-admin.${ext}`;
        const up = await supabase.storage
          .from('voice-corrections')
          .upload(path, recordedBlob, { contentType: recordedBlob.type || 'audio/webm', upsert: false });
        if (up.error) throw up.error;
      }
      const { error } = await supabase.from('voice_corrections').insert({
        user_id: adminUserId,
        language,
        original_transcript: original,
        corrected_transcript: corrected.trim(),
        audio_path: path,
      });
      if (error) throw error;
      toast({ title: 'Saved', duration: 1500 });
      reset();
      onUploaded();
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Save failed', description: e?.message ?? 'unknown', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div>
          <p className="text-sm font-semibold">Add a voice sample</p>
          <p className="text-xs text-muted-foreground">
            Record live or upload an audio file (.webm, .mp3, .wav, .m4a) and pair it with the correct transcript.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Select value={language} onValueChange={(v) => setLanguage(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ewe">Eʋegbe</SelectItem>
              <SelectItem value="fr">Français</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant={recording ? 'destructive' : 'outline'}
            onClick={recording ? stopRec : startRec}
            className="gap-2"
          >
            {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {recording ? 'Stop' : 'Record'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="gap-2"
          >
            <Upload className="w-4 h-4" /> Upload file
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => onPickFile(e.target.files?.[0])}
          />
        </div>

        {previewUrl && (
          <audio controls src={previewUrl} className="w-full h-10" />
        )}

        <Input
          placeholder="What the system heard (optional)"
          value={original}
          onChange={(e) => setOriginal(e.target.value)}
        />
        <Textarea
          placeholder="Correct transcript (required) — what was actually said"
          value={corrected}
          onChange={(e) => setCorrected(e.target.value)}
          className="min-h-[72px]"
        />

        <div className="flex gap-2">
          <Button variant="outline" onClick={reset} disabled={saving} className="flex-1">
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving || !corrected.trim()} className="flex-1 gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save sample
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
