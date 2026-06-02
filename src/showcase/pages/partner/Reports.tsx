import { REPORTS } from '../../data/reports';
import ReportCard from '../../components/ReportCard';
import { FileText, Calendar } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

export default function Reports() {
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <FileText size={22} style={{ color: 'var(--sc-primary)' }} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">Reports</h1>
              <ComingSoonBadge variant="dev" />
            </div>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              Generate and download portfolio, impact, risk and financial reports.
            </p>
          </div>
        </div>
        <button
          className="sc-btn text-sm flex items-center gap-2"
          onClick={() => comingSoonToast('Scheduled reports')}
        >
          <Calendar size={14} /> Schedule new report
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

