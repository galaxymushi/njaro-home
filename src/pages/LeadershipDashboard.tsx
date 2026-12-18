import { useEffect, useState, useMemo } from 'react';
import { Wallet, Users, HandCoins, CalendarClock, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, CartesianGrid } from 'recharts';
import StatCard from '../components/StatCard';
import Loader from '../components/Loader';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate, initials } from '../lib/format';

export default function LeadershipDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<any[]>([]);
  const [contributions, setContributions] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  const groupId = profile?.group_id;

  useEffect(() => {
    if (!groupId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [m, c, l, mt, tx] = await Promise.all([
          fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/transactions?group_id=${groupId}`).then(r => r.json()),
        ]);
        setMembers(m); setContributions(c); setLoans(l); setMeetings(mt); setTransactions(tx);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [groupId]);

  const totalSavings = useMemo(() => contributions.reduce((s, c) => s + Number(c.amount), 0), [contributions]);
  const activeLoans = useMemo(() => loans.filter(l => l.status === 'active' || l.status === 'overdue'), [loans]);
  const totalLoanValue = useMemo(() => activeLoans.reduce((s, l) => s + (Number(l.total_repayable) - Number(l.amount_repaid)), 0), [activeLoans]);
  const pendingLoans = useMemo(() => loans.filter(l => l.status === 'pending'), [loans]);
  const upcomingMeetings = useMemo(() => meetings.filter(m => m.status !== 'completed' && new Date(m.meeting_date) >= new Date(new Date().toDateString())).sort((a,b) => new Date(a.meeting_date).getTime() - new Date(b.meeting_date).getTime()), [meetings]);

  const monthlyData = useMemo(() => {
    const map: Record<string, number> = {};
    contributions.forEach(c => {
      const d = new Date(c.paid_at);
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      map[key] = (map[key] || 0) + Number(c.amount);
    });
    return Object.entries(map)
      .map(([month, amount]) => ({ month, amount }))
      .sort((a, b) => new Date(`${a.month} 1`).getTime() - new Date(`${b.month} 1`).getTime())
      .slice(-6);
  }, [contributions]);

  const incomeExpense = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    transactions.forEach(t => {
      const d = new Date(t.occurred_at);
      const key = d.toLocaleDateString('en-US', { month: 'short' });
      if (!map[key]) map[key] = { income: 0, expense: 0 };
      map[key][t.type as 'income' | 'expense'] += Number(t.amount);
    });
    return Object.entries(map)
      .map(([month, v]) => ({ month, ...v }))
      .sort((a, b) => new Date(`${a.month} 1`).getTime() - new Date(`${b.month} 1`).getTime());
  }, [transactions]);

  const fundBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    contributions.forEach(c => { map[c.fund_type] = (map[c.fund_type] || 0) + Number(c.amount); });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [contributions]);

  const COLORS = ['#1456c9', '#3b82f6', '#0ea5e9', '#6366f1'];

  const memberOf = (id: string) => members.find(m => m.id === id);

  if (loading) return <Loader full label="Inapakia dashibodi..." />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold">Habari, {profile?.full_name?.split(' ')[0]}</h1>
        <p className="text-[var(--text-dim)] text-sm mt-1">Haya ndiyo yanayoendelea kwenye Njaro Home VICOBA leo.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Jumla ya Akiba" value={formatTZS(totalSavings)} sub={`Michango ${contributions.length}`} accent="emerald" delay={0} />
        <StatCard icon={Users} label="Jumla ya Wanachama" value={String(members.filter(m => m.status === 'active').length)} sub={`Waliosajiliwa ${members.length}`} accent="sky" delay={60} />
        <StatCard icon={HandCoins} label="Mikopo Hai" value={formatTZS(totalLoanValue)} sub={`${pendingLoans.length} zinasubiri uidhinishaji`} accent="gold" delay={120} />
        <StatCard icon={CalendarClock} label="Mikutano Ijayo" value={String(upcomingMeetings.length)} sub={upcomingMeetings[0] ? formatDate(upcomingMeetings[0].meeting_date) : 'Hakuna iliyopangwa'} accent="terracotta" delay={180} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '220ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold">Ukuaji wa Akiba</h3>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1456c9" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#1456c9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--text-dim)" fontSize={12} />
              <YAxis stroke="var(--text-dim)" fontSize={11} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip contentStyle={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} formatter={(v: any) => formatTZS(v)} />
              <Area type="monotone" dataKey="amount" stroke="#1456c9" strokeWidth={2.5} fill="url(#savingsGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '260ms' }}>
          <h3 className="font-display font-bold mb-4">Mchanganuo wa Mifuko</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={fundBreakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={4}>
                {fundBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: any) => formatTZS(v)} contentStyle={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {fundBreakdown.map((f, i) => (
              <div key={f.name} className="flex items-center gap-1.5 text-xs">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="capitalize text-[var(--text-dim)]">{f.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '300ms' }}>
          <h3 className="font-display font-bold mb-4">Mapato dhidi ya Matumizi</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={incomeExpense}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--text-dim)" fontSize={12} />
              <YAxis stroke="var(--text-dim)" fontSize={11} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip formatter={(v: any) => formatTZS(v)} contentStyle={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="income" fill="#1456c9" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" fill="#93c5fd" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '340ms' }}>
          <h3 className="font-display font-bold mb-4">Mikutano Ijayo</h3>
          <div className="space-y-3">
            {upcomingMeetings.length === 0 && <p className="text-sm text-[var(--text-dim)]">Hakuna mikutano iliyopangwa.</p>}
            {upcomingMeetings.slice(0, 3).map(m => (
              <div key={m.id} className="glass-solid rounded-2xl p-3">
                <p className="font-semibold text-sm">{m.title}</p>
                <p className="text-xs text-[var(--text-dim)] mt-1">{formatDate(m.meeting_date)} · {m.location}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '380ms' }}>
        <h3 className="font-display font-bold mb-4">Miamala ya Hivi Karibuni</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--text-dim)] text-xs uppercase tracking-wide">
                <th className="pb-3 font-semibold">Aina</th>
                <th className="pb-3 font-semibold">Maelezo</th>
                <th className="pb-3 font-semibold">Kundi</th>
                <th className="pb-3 font-semibold text-right">Kiasi</th>
                <th className="pb-3 font-semibold text-right">Tarehe</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 8).map(tx => (
                <tr key={tx.id} className="border-t border-[var(--border)]">
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${tx.type === 'income' ? 'bg-blue-500/15 text-blue-500' : 'bg-red-500/15 text-red-400'}`}>
                      {tx.type === 'income' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {tx.type === 'income' ? 'mapato' : 'matumizi'}
                    </span>
                  </td>
                  <td className="py-3">{tx.description}</td>
                  <td className="py-3 text-[var(--text-dim)]">{tx.category}</td>
                  <td className="py-3 text-right font-semibold">{formatTZS(tx.amount)}</td>
                  <td className="py-3 text-right text-[var(--text-dim)]">{formatDate(tx.occurred_at)}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-[var(--text-dim)]">Hakuna miamala bado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
