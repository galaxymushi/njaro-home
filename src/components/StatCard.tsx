import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  delay?: number;
}

export default function StatCard({ icon: Icon, label, value, sub, accent = 'emerald', delay = 0 }: StatCardProps) {
  const accents: Record<string, string> = {
    emerald: 'from-blue-500/20 to-blue-600/5 text-blue-500',
    gold: 'from-sky-500/20 to-sky-600/5 text-sky-500',
    terracotta: 'from-indigo-500/20 to-indigo-600/5 text-indigo-500',
    sky: 'from-cyan-500/20 to-cyan-600/5 text-cyan-500',
    rose: 'from-blue-400/20 to-blue-500/5 text-blue-400',
  };
  return (
    <div
      className="glass rounded-3xl p-5 relative overflow-hidden animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full bg-gradient-to-br ${accents[accent]} blur-2xl opacity-70`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-dim)] mb-2">{label}</p>
          <p className="text-2xl font-display font-extrabold text-[var(--text)]">{value}</p>
          {sub && <p className="text-xs text-[var(--text-dim)] mt-1">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center bg-gradient-to-br ${accents[accent]}`}>
          <Icon className="w-5 h-5" strokeWidth={2.2} />
        </div>
      </div>
    </div>
  );
}
