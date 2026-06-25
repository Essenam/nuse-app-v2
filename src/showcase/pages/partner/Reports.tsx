import { REPORTS } from '../../data/reports';
import ReportCard from '../../components/ReportCard';
import { FileText, Calendar } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

export default function Reports() {
  const { tr } = useShowcaseLang();
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <FileText size={22} style={{ color: 'var(--sc-primary)' }} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{tr('Reports', 'Rapports')}</h1>
              <ComingSoonBadge variant="dev" />
            </div>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              {tr('Generate and download portfolio, impact, risk and financial reports.', 'Générez et téléchargez des rapports de portefeuille, d’impact, de risque et financiers.')}
            </p>
          </div>
        </div>
        <button
          className="sc-btn text-sm flex items-center gap-2"
          onClick={() => comingSoonToast(tr('Scheduled reports', 'Rapports planifiés'))}
        >
          <Calendar size={14} /> {tr('Schedule new report', 'Planifier un rapport')}
          <ComingSoonBadge variant="soon" size="xs" className="ml-1" />
        </button>
      </header>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {REPORTS.map((r) => (
          <ReportCard key={r.id} report={r} />
        ))}
      </div>
    </div>
  );
}
