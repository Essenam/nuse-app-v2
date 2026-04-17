// WhatsApp deep-link helpers. No hardcoded numbers or messages — both are passed in by callers.

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const text = encodeURIComponent(message || '');
  return digits
    ? `https://wa.me/${digits}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function openWhatsApp(phone: string, message: string): void {
  const url = buildWhatsAppLink(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');
}

// Substitute {pin} (and other named placeholders) into a localized template.
export function formatMessage(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.split(`{${k}}`).join(String(v)),
    template
  );
}
