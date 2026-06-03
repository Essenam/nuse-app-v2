import { FileText, Download } from 'lucide-react';
import { Report, useReportText } from '../data/reports';
import ComingSoonBadge, { comingSoonToast } from './ComingSoonBadge';
import { useShowcaseLang } from '../i18n';

const TYPE_COLOR: Record<Report['type'], string> = {
  portfolio: 'var(--sc-primary)',
  impact: 'var(--sc-success)',
  risk: 'var(--sc-danger)',
  financial: 'var(--sc-primary)',
};

export default function ReportCard({ report }: { report: Report }) {
  const { tr } = useShowcaseLang();
  const text = useReportText();
  const t = text(report);
  return (
    <div className="sc-card p-5 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--sc-primary-50)', color: TYPE_COLOR[report.type] }}
        >
          <FileText size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-semibold">{t.title}</div>
            <ComingSoonBadge variant="preview" size="xs" />
          </div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {t.period} · {tr(`${report.pages} pages`, `${report.pages} pages`)} ·{' '}
            {tr(`generated ${report.generatedDays}d ago`, `généré il y a ${report.generatedDays}j`)}
          </div>
        </div>
      </div>
      <div className="text-xs space-y-1" style={{ color: 'var(--sc-muted)' }}>
        {t.sections.slice(0, 4).map((s, i) => (
          <div key={i}>• {s}</div>
        ))}
        {t.sections.length > 4 && (
          <div>+ {tr(`${t.sections.length - 4} more sections`, `${t.sections.length - 4} sections de plus`)}</div>
        )}
      </div>
      <div className="flex gap-2 pt-1 items-center flex-wrap">
        <button
          className="sc-btn text-xs px-3 py-1.5 flex items-center gap-1.5"
          onClick={() => comingSoonToast(tr('PDF download', 'Téléchargement PDF'))}
        >
          <Download size={13} /> {tr('Download PDF', 'Télécharger PDF')}
        </button>
        <button
          className="sc-btn-ghost text-xs px-3 py-1.5"
          onClick={() => comingSoonToast(tr('Report preview', 'Aperçu du rapport'))}
        >
          {tr('Preview', 'Aperçu')}
        </button>
        <ComingSoonBadge variant="soon" size="xs" />
      </div>
    </div>
  );
}
