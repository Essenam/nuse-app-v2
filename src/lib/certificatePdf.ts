// Nuse certificate of completion — drawn on a canvas (real serif fonts, accents,
// guillemets) and wrapped into a landscape A4 PDF with jsPDF.
// All wording comes from the learning_programs row (editable in Admin → Apprendre).
import jsPDF from 'jspdf';
import logoUrl from '@/assets/logo.png';
import { pick, type Program, type Lang } from '@/lib/learningApi';
import { t } from '@/lib/i18n';

// Design canvas: A4 landscape ratio, drawn at 2× for print sharpness.
const W = 1600, H = Math.round(1600 / Math.SQRT2); // 1131
const SCALE = 2;

const C = {
  page: '#EEE9E3', paper: '#FCF9F3', paperWarm: '#F8F1E7',
  plum: '#3F1A4F', name: '#7A1A5C', gold: '#C9A04F', bronze: '#A8773A',
  muted: '#7A6676', body: '#4A4048', leaf: 'rgba(201,160,79,0.22)', rule: '#DCC9A8',
};
const SERIF = 'Georgia, "Times New Roman", "DejaVu Serif", serif';
const SANS = '"Helvetica Neue", Helvetica, Arial, "DejaVu Sans", sans-serif';

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>(res => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null); img.src = src;
  });
}

/** Draw text with manual letter spacing, centred or aligned. */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, align: 'center' | 'left' | 'right' = 'center') {
  const chars = [...text];
  const width = chars.reduce((w, ch) => w + ctx.measureText(ch).width, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const prev = ctx.textAlign; ctx.textAlign = 'left';
  for (const ch of chars) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + spacing; }
  ctx.textAlign = prev;
}

/** Centred text that shrinks until it fits maxWidth. */
function fit(ctx: CanvasRenderingContext2D, text: string, y: number, weight: string, size: number, family: string, maxWidth: number, min = 28) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; if (ctx.measureText(text).width <= maxWidth) break; s -= 2; } while (s > min);
  ctx.fillText(text, W / 2, y);
}

function corner(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) {
  ctx.fillStyle = C.bronze;
  ctx.fillRect(dx > 0 ? x : x - 104, y + (dy > 0 ? 0 : -8), 104, 8);
  ctx.fillRect(x + (dx > 0 ? 0 : -8), dy > 0 ? y : y - 68, 8, 68);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + dx * 10, y + dy * 90); ctx.lineTo(x + dx * 10, y + dy * 10); ctx.lineTo(x + dx * 126, y + dy * 10);
  ctx.stroke();
}

function leaves(ctx: CanvasRenderingContext2D, x: number, y: number, mirror: boolean) {
  ctx.save(); ctx.translate(x, y); if (mirror) ctx.scale(-1, 1);
  ctx.strokeStyle = C.leaf; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const path = (pts: number[]) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); ctx.stroke(); };
  path([0, 0, 40, 30, 90, 50, 140, 42]);   // lower sweep
  path([0, 0, 30, -18, 60, -40, 80, -60]); // upper sweep
  path([48, 18, 40, -10, 50, -30, 60, -40]);
  path([75, 48, 72, 20, 82, 0, 100, -20]);
  path([0, 0, -12, 40, -6, 70, 12, 100]);
  ctx.restore();
}

export async function renderCertificateCanvas(program: Program, recipient: string, issuedAt: string, lang: Lang) {
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE; canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';

  // Page + paper
  ctx.fillStyle = C.page; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, C.paper); g.addColorStop(1, C.paperWarm);
  ctx.fillStyle = g; ctx.fillRect(26, 26, W - 52, H - 52);

  // Frames: plum outside, gold inside
  ctx.strokeStyle = C.plum; ctx.lineWidth = 3; ctx.strokeRect(45, 45, W - 90, H - 90);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5; ctx.strokeRect(57, 57, W - 114, H - 114);

  // Corner brackets
  corner(ctx, 64, 64, 1, 1); corner(ctx, W - 64, 64, -1, 1);
  corner(ctx, 64, H - 64, 1, -1); corner(ctx, W - 64, H - 64, -1, -1);

  // Faint leaves on both sides
  leaves(ctx, 118, H / 2 + 175, false); leaves(ctx, W - 118, H / 2 + 175, true);

  // Logo (crop the whitespace of the square file)
  const logo = await loadImage(logoUrl);
  if (logo) {
    const s = logo.width / 500;
    ctx.drawImage(logo, 165 * s, 70 * s, 175 * s, 280 * s, W / 2 - 37, 98, 75, 120);
  }

  // Kicker + divider
  ctx.fillStyle = C.muted; ctx.font = `700 17px ${SANS}`;
  spaced(ctx, pick(program, 'certificate_kicker', lang).toLocaleUpperCase(lang), W / 2, 272, 5);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(W / 2 - 258, 316); ctx.lineTo(W / 2 - 62, 316); ctx.moveTo(W / 2 + 62, 316); ctx.lineTo(W / 2 + 258, 316); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.save(); ctx.translate(W / 2, 316); ctx.rotate(Math.PI / 4); ctx.fillRect(-9, -9, 18, 18); ctx.restore();

  // Title
  ctx.fillStyle = C.plum;
  fit(ctx, pick(program, 'certificate_title', lang), 412, '700', 72, SERIF, 1200);

  // Awarded to
  ctx.fillStyle = C.muted; ctx.font = `400 22px ${SANS}`;
  ctx.fillText(pick(program, 'certificate_awarded', lang), W / 2, 482);

  // Recipient
  ctx.fillStyle = C.name;
  fit(ctx, recipient.trim() || '—', 582, '700', 70, SERIF, 1150);

  // Body + program + closing
  ctx.fillStyle = C.body; ctx.font = `400 23px ${SANS}`;
  ctx.fillText(pick(program, 'certificate_body', lang), W / 2, 668);
  ctx.fillStyle = C.plum;
  const quoted = lang === 'fr' ? `« ${pick(program, 'title', lang)} »` : `“${pick(program, 'title', lang)}”`;
  fit(ctx, quoted, 722, '700', 36, SERIF, 1150, 22);
  ctx.fillStyle = C.body; ctx.font = `400 23px ${SANS}`;
  ctx.fillText(pick(program, 'certificate_closing', lang), W / 2, 768);

  // Level seal
  const sy = 868, level = program.level_number ?? 1;
  ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(W / 2, sy, 54, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, sy, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(W / 2, sy, 45, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = C.plum; ctx.font = `700 13px ${SANS}`;
  spaced(ctx, t('lpCertLevel').toLocaleUpperCase(lang), W / 2, sy - 9, 2);
  ctx.font = `700 32px ${SERIF}`; ctx.fillText(String(level).padStart(2, '0'), W / 2, sy + 26);

  // Footer rules + labels
  const fy = 948;
  ctx.strokeStyle = C.rule; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(225, fy); ctx.lineTo(670, fy); ctx.moveTo(W - 670, fy); ctx.lineTo(W - 225, fy); ctx.stroke();
  const date = new Date(issuedAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillStyle = C.muted; ctx.font = `400 17px ${SANS}`;
  spaced(ctx, t('lpCertIssued', { date }).toLocaleUpperCase(lang), 447, fy + 36, 1.5);
  const levelName = pick(program, 'level_name', lang);
  spaced(ctx, `${t('lpCertLevel')} ${level}${levelName ? ` · ${levelName}` : ''}`.toLocaleUpperCase(lang), W - 447, fy + 36, 1.5);

  // Small print (honest note: not an accredited qualification)
  const note = pick(program, 'certificate_note', lang);
  if (note) {
    ctx.fillStyle = 'rgba(122,102,118,0.75)'; ctx.font = `italic 400 12.5px ${SANS}`;
    fit(ctx, note, H - 82, 'italic 400', 12.5, SANS, 1250, 9);
  }
  return canvas;
}

export async function downloadCertificate(program: Program, recipient: string, issuedAt: string, lang: Lang) {
  const canvas = await renderCertificateCanvas(program, recipient, issuedAt, lang);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210);
  const name = (recipient || 'nuse').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_');
  doc.save(`${lang === 'fr' ? 'attestation' : 'certificate'}-nuse-${name}.pdf`);
}
