const STATUS_LABELS_SW: Record<string, string> = {
  active: 'hai',
  paid: 'imelipwa',
  approved: 'imeidhinishwa',
  completed: 'imekamilika',
  present: 'amehudhuria',
  pending: 'inasubiri',
  scheduled: 'imepangwa',
  overdue: 'imechelewa',
  rejected: 'imekataliwa',
  absent: 'hajahudhuria',
  inactive: 'haitumiki',
};

export default function Badge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    paid: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    approved: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    completed: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    present: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    pending: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
    scheduled: 'bg-cyan-500/15 text-cyan-500 border-cyan-500/30',
    overdue: 'bg-red-500/15 text-red-400 border-red-500/30',
    rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
    absent: 'bg-red-500/15 text-red-400 border-red-500/30',
    inactive: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  };
  return (
    <span className={`inline-block text-[10px] px-2.5 py-1 rounded-full border font-bold uppercase tracking-wide ${map[status] || map.pending}`}>
      {STATUS_LABELS_SW[status] || status}
    </span>
  );
}
