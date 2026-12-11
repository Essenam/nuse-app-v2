// Wording for PIN lockouts, which grow from 15 minutes to 24 hours (audit H3).

// "15 min", "1 h", "24 h".
export function waitLabel(secs: number): string {
  const min = Math.max(1, Math.ceil(secs / 60));
  return min < 60 ? `${min} min` : `${Math.ceil(min / 60)} h`;
}

// Button countdown: "14:59", or "23:59:59" for long lockouts.
export function countdown(secs: number): string {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), sec = secs % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? h + ':' : ''}${mm}:${String(sec).padStart(2, '0')}`;
}
