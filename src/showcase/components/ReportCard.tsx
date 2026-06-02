import { FileText, Download } from 'lucide-react';
import { Report } from '../data/reports';
import ComingSoonBadge, { comingSoonToast } from './ComingSoonBadge';

const TYPE_COLOR: Record<Report['type'], string> = {
  portfolio: 'var(--sc-primary)',
  impact: 'var(--sc-success)',
  risk: 'var(--sc-danger)',
  coaching: 'var(--sc-gold)',
  financial: 'var(--sc-primary)',
};

export default function ReportCard({ report }: { report: Report }) {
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
            <div className="font-semibold">{report.title}</div>
            <ComingSoonBadge variant="preview" size="xs" />
          </div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {report.period} · {report.pages} pages · generated {report.generatedDays}d ago
          </div>
        </div>
      </div>
      <div className="text-xs space-y-1" style={{ color: 'var(--sc-muted)' }}>
        {report.sections.slice(0, 4).map((s) => (
          <div key={s}>• {s}</div>
        ))}
        {report.sections.length > 4 && <div>+ {report.sections.length - 4} more sections</div>}
      </div>
      <div className="flex gap-2 pt-1 items-center flex-wrap">
        <button
          className="sc-btn text-xs px-3 py-1.5 flex items-center gap-1.5"
          onClick={() => comingSoonToast('PDF download')}
        >
          <Download size={13} /> Download PDF
        </button>
        <button
          className="sc-btn-ghost text-xs px-3 py-1.5"
          onClick={() => comingSoonToast('Report preview')}
        >
          Preview
        </button>
        <ComingSoonBadge variant="soon" size="xs" />
      </div>
    </div>
  );
}

