import { useSharedWithPartner } from '../../data/entrepreneur';
import { Shield, Check, EyeOff } from 'lucide-react';
import ComingSoonBadge from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

export default function Transparency() {
  const shared = useSharedWithPartner();
  const { tr } = useShowcaseLang();
  const NOT_SHARED = [
    tr('Individual customer names', 'Noms des clients individuels'),
    tr('Personal bank account details', 'Détails de compte bancaire personnel'),
    tr('Private notes', 'Notes privées'),
    tr('Transactions you mark as personal', 'Transactions marquées comme personnelles'),
  ];

  return (
    <div className="p-4 space-y-4 pb-6">
      <header className="flex items-center gap-3">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}
        >
          <Shield size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold">{tr('Shared with Your Partner Organization', 'Partagé avec votre organisation partenaire')}</h1>
            <ComingSoonBadge variant="preview" size="xs" />
          </div>
          <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {tr('You control and understand the business information shared with your partner.', 'Vous contrôlez et comprenez les informations business partagées avec votre partenaire.')}
          </p>
        </div>
      </header>

      <div className="sc-card p-4">
        <h2 className="text-xs font-bold uppercase mb-3" style={{ color: 'var(--sc-success)' }}>
          {tr('What is shared', 'Ce qui est partagé')}
        </h2>
        <div className="space-y-3">
          {shared.map((s) => (
            <div key={s.label} className="flex items-start gap-2">
              <Check size={16} style={{ color: 'var(--sc-success)' }} className="mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold">{s.label}</div>
                <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                  {s.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sc-card p-4">
        <h2 className="text-xs font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
          {tr('What is never shared', 'Ce qui n’est jamais partagé')}
        </h2>
        <div className="space-y-2">
          {NOT_SHARED.map((s) => (
            <div key={s} className="flex items-center gap-2">
              <EyeOff size={14} style={{ color: 'var(--sc-muted)' }} />
              <span className="text-sm">{s}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl p-4 text-sm"
        style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
      >
        {tr('Your data, your decision. You can pause sharing at any time from settings.', 'Vos données, votre décision. Vous pouvez suspendre le partage à tout moment depuis les paramètres.')}
      </div>
    </div>
  );
}
