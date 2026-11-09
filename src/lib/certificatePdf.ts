// Nuse certificate of completion — generated on the phone with jsPDF.
import jsPDF from 'jspdf';
import { pick, type Program, type Lang } from '@/lib/learningApi';
import { t } from '@/lib/i18n';

const GOLD: [number, number, number] = [196, 145, 38];
const TERRA: [number, number, number] = [176, 84, 52];
const INK: [number, number, number] = [51, 38, 27];

// Built-in Helvetica only covers Latin-1: swap curly quotes and similar.
const safe = (s: string) => s
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/\u2026/g, '...').replace(/[\u202F\u00A0]/g, ' ').replace(/[\u2013\u2014]/g, '-');

export function downloadCertificate(program: Program, recipient: string, issuedAt: string, lang: Lang) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297, H = 210, cx = W / 2;

  doc.setFillColor(253, 248, 238); doc.rect(0, 0, W, H, 'F');
  doc.setDrawColor(...GOLD); doc.setLineWidth(2); doc.rect(10, 10, W - 20, H - 20);
  doc.setDrawColor(...TERRA); doc.setLineWidth(0.5); doc.rect(14, 14, W - 28, H - 28);

  doc.setTextColor(...TERRA); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text('NUSE', cx, 32, { align: 'center' });

  doc.setTextColor(...INK); doc.setFontSize(28);
  doc.text(safe(pick(program, 'certificate_title', lang)), cx, 52, { align: 'center' });

  doc.setFont('helvetica', 'normal'); doc.setFontSize(13);
  doc.text(safe(t('lpCertFor')), cx, 70, { align: 'center' });

  doc.setFont('helvetica', 'bold'); doc.setFontSize(30); doc.setTextColor(...GOLD);
  doc.text(safe(recipient || '-'), cx, 88, { align: 'center' });

  doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.setTextColor(...INK);
  doc.text(safe(pick(program, 'certificate_body', lang)), cx, 104, { align: 'center', maxWidth: 220 });

  doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
  doc.text(safe(`« ${pick(program, 'title', lang)} »`), cx, 120, { align: 'center', maxWidth: 230 });

  const date = new Date(issuedAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(13);
  doc.text(safe(t('lpCertOn', { date })), cx, 136, { align: 'center' });

  doc.setFontSize(9); doc.setTextColor(110, 95, 80);
  doc.text(safe(pick(program, 'certificate_note', lang)), cx, 178, { align: 'center', maxWidth: 240 });

  const name = safe(recipient || 'nuse').replace(/[^\w-]+/g, '_');
  doc.save(`${lang === 'fr' ? 'attestation' : 'certificate'}-nuse-${name}.pdf`);
}
