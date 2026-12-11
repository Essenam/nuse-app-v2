// This week's money in / money out bars on the Record page.
// Kept in its own file so the charting library loads after the page (audit H5).
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export interface WeekPoint { name: string; income: number; expenses: number }

export default function WeekChart({ data }: { data: WeekPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} barGap={2}>
        <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis hide />
        <Tooltip
          formatter={(val: number) => `${val.toLocaleString()} CFA`}
          contentStyle={{ borderRadius: 8, fontSize: 12 }}
        />
        <Bar dataKey="income"   fill="hsl(var(--success))"   radius={[4, 4, 0, 0]} maxBarSize={18} />
        <Bar dataKey="expenses" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}
