// Client-side PDF generator for the MFI Impact Report. Uses jsPDF + autoTable.
// Output is generated in the currently selected demo language (EN or FR) via t().

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { t } from '@/lib/i18n';
import { demoClients, demoStats } from './partnerDemoData';

function loanStatusLabel(s: 'active' | 'eligible' | 'building'): string {
  if (s === 'active') return t('pd_impact_loan_active');
  if (s === 'eligible') return t('pd_impact_loan_eligible');
  return t('pd_impact_loan_building');
}

export function generateImpactReportPdf(partnerName: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = margin;

  // Header
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('NUSE', margin, y);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(partnerName, pageWidth - margin, y, { align: 'right' });
  y += 24;

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(t('pd_impact_title'), margin, y);
  y += 18;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(110);
  doc.text(t('pd_impact_period'), margin, y);
  doc.setTextColor(0);
  y += 22;

  // Three pillars summary
  const sectionRow = (label: string, value: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(label, margin + 12, y);
    doc.setFont('helvetica', 'bold');
    doc.text(value, pageWidth - margin, y, { align: 'right' });
    y += 16;
  };

  const sectionHeader = (title: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setFillColor(245, 240, 230);
    doc.rect(margin, y - 12, pageWidth - margin * 2, 18, 'F');
    doc.text(title, margin + 6, y);
    y += 18;
  };

  sectionHeader(t('pd_impact_book_section'));
  sectionRow(t('pd_impact_revenue_lift'), `+${demoStats.avgRevenueLift}%`);
  sectionRow(t('pd_impact_positive_cashflow'), `${demoStats.positiveCashflowPct}%`);
  sectionRow(t('pd_impact_women_led'), String(demoStats.womenLed));
  y += 6;

  sectionHeader(t('pd_impact_edu_section'));
  sectionRow(t('pd_impact_lessons_total'), String(demoStats.lessonsThisMonth));
  sectionRow(t('pd_impact_quiz_avg'), '82%');
  y += 6;

  sectionHeader(t('pd_impact_loan_section'));
  sectionRow(t('pd_impact_ready_count'), String(demoClients.filter((c) => c.loanStatus !== 'building').length));
  sectionRow(t('pd_impact_avg_score'), String(demoStats.avgScore));
  y += 12;

  // Per-client table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(t('pd_impact_table_title'), margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[
      t('pd_impact_col_name'),
      t('pd_impact_col_revenue'),
      t('pd_impact_col_lift'),
      t('pd_impact_col_lessons'),
      t('pd_impact_col_score'),
      t('pd_impact_col_loan'),
    ]],
    body: demoClients.map((c) => [
      c.name,
      `${c.monthlyRevenue.toLocaleString()} CFA`,
      `+${c.revenueLiftPct}%`,
      String(c.lessonsCompleted),
      String(c.nuseScore),
      loanStatusLabel(c.loanStatus),
    ]),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [201, 162, 39], textColor: 255 },
    alternateRowStyles: { fillColor: [250, 247, 240] },
  });

  // Footer
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y;
  doc.setFontSize(9);
  doc.setTextColor(140);
  doc.text(t('pd_impact_footer'), margin, finalY + 24);

  doc.save(`nuse-impact-report-${partnerName.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}
