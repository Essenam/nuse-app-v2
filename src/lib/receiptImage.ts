// Draws a shareable sale receipt as a PNG (canvas). Colors come from the
// app's theme tokens so the receipt matches Nuse.
import logoUrl from '@/assets/logo.png';

export type ReceiptData = {
  number: string; date: string; seller: string; sellerPhone?: string;
  customer?: string; item: string; amount: number; locale: string;
  labels: { title: string; to: string; from: string; item: string; total: string; thanks: string; madeWith: string; no: string };
};

export function receiptNumber(txId: string, date: string): string {
  return `NU-${date.replace(/-/g, '').slice(2)}-${txId.replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}

const token = (name: string, a = 1) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `hsl(${v.split(' ').join(' ')} / ${a})` : '#000';
};

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = '';
  for (const w of words) { const n = cur ? `${cur} ${w}` : w; if (ctx.measureText(n).width > max && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s * 0.3);
  ctx.bezierCurveTo(x - s / 2, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s / 2, y + s * 0.6, x + s / 2, y + s * 0.3);
  ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s * 0.3);
  ctx.fill(); ctx.restore();
}

export async function drawReceipt(d: ReceiptData): Promise<Blob> {
  const W = 720, H = 1040;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const primary = token('--primary'), rose = token('--secondary'), soft = token('--secondary', 0.14), bg = token('--background'), fg = token('--foreground'), muted = token('--muted-foreground'), card = token('--card');
  const font = (w: number, s: number, serif = false) => `${w} ${s}px ${serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;

  // backdrop with soft dots
  ctx.fillStyle = soft; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = token('--secondary', 0.25);
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 137) % W, (i * 263) % H, 3 + (i % 3), 0, Math.PI * 2); ctx.fill(); }

  // ticket with scalloped bottom
  const x = 60, y = 50, w = W - 120, h = H - 130, r = 28;
  ctx.save();
  ctx.shadowColor = token('--primary', 0.18); ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = card; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  const bumps = 14, bw = w / bumps;
  for (let i = bumps; i > 0; i--) ctx.arc(x + (i - 0.5) * bw, y + h, bw / 2, 0, Math.PI, false);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); ctx.fill();
  ctx.restore();

  // header band
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, 170, [r, r, 0, 0]); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
  const logo = await loadImg(logoUrl);
  if (logo) { const lh = 90, lw = (logo.width / logo.height) * lh; ctx.drawImage(logo, W / 2 - lw / 2, y + 22, lw, lh); }
  ctx.textAlign = 'center'; ctx.fillStyle = primary; ctx.font = font(700, 30, true);
  ctx.fillText(d.labels.title, W / 2, y + 148);
  heart(ctx, W / 2 - 150, y + 126, 22, rose); heart(ctx, W / 2 + 150, y + 126, 22, rose);

  // meta
  let cy = y + 220;
  ctx.font = font(500, 22); ctx.fillStyle = muted;
  ctx.fillText(`${d.labels.no} ${d.number}  ·  ${new Date(d.date + 'T12:00:00').toLocaleDateString(d.locale, { day: 'numeric', month: 'long', year: 'numeric' })}`, W / 2, cy);

  const row = (label: string, value: string) => {
    cy += 62; ctx.textAlign = 'left'; ctx.font = font(500, 22); ctx.fillStyle = muted; ctx.fillText(label, x + 44, cy);
    ctx.textAlign = 'right'; ctx.font = font(700, 26); ctx.fillStyle = fg; ctx.fillText(value.slice(0, 32), x + w - 44, cy);
  };
  cy += 10;
  row(d.labels.from, d.seller);
  if (d.sellerPhone) row('', d.sellerPhone);
  if (d.customer) row(d.labels.to, d.customer);

  // dashed divider
  cy += 40; ctx.setLineDash([10, 10]); ctx.strokeStyle = token('--secondary', 0.6); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 30, cy); ctx.lineTo(x + w - 30, cy); ctx.stroke(); ctx.setLineDash([]);

  // item
  cy += 56; ctx.textAlign = 'left'; ctx.font = font(500, 22); ctx.fillStyle = muted; ctx.fillText(d.labels.item, x + 44, cy);
  ctx.font = font(600, 28); ctx.fillStyle = fg;
  for (const l of wrap(ctx, d.item, w - 88)) { cy += 42; ctx.fillText(l, x + 44, cy); }

  // total pill
  cy += 50;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 30, cy, w - 60, 120, 60); ctx.fillStyle = primary; ctx.fill(); ctx.restore();
  ctx.textAlign = 'left'; ctx.font = font(600, 24); ctx.fillStyle = token('--primary-foreground'); ctx.fillText(d.labels.total, x + 70, cy + 70);
  ctx.textAlign = 'right'; ctx.font = font(800, 46);
  ctx.fillText(`${d.amount.toLocaleString(d.locale)} F`, x + w - 70, cy + 76);

  // thanks
  cy += 200; ctx.textAlign = 'center'; ctx.font = font(700, 30, true); ctx.fillStyle = primary; ctx.fillText(d.labels.thanks, W / 2, cy);
  heart(ctx, W / 2, cy + 22, 26, rose);

  // footer
  ctx.font = font(600, 22); ctx.fillStyle = primary; ctx.fillText(d.labels.madeWith, W / 2, H - 40);

  return new Promise(res => c.toBlob(b => res(b!), 'image/png'));
}
