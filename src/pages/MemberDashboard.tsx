import { useEffect, useState, useMemo } from 'react';
import { Wallet, HandCoins, CalendarClock, Bell, Award, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import StatCard from '../components/StatCard';
import Loader from '../components/Loader';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate, formatDateTime } from '../lib/format';

export default function MemberDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [contributions, setContributions] = useState<any[]>([]);
  const [dividends, setDividends] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  const memberId = profile?.id;
  const groupId = profile?.group_id;

  useEffect(() => {
    if (!memberId || !groupId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [c, d, l, mt, n] = await Promise.all([
          fetch(`/api/contributions?member_id=${memberId}`).then(r => r.json()),
          fetch(`/api/dividends?member_id=${memberId}`).then(r => r.json()),
          fetch(`/api/loans?member_id=${memberId}`).then(r => r.json()),
          fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/notifications?member_id=${memberId}`).then(r => r.json()),
        ]);
        setContributions(c); setDividends(d); setLoans(l); setMeetings(mt); setNotifications(n);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [memberId, groupId]);

  const totalSavings = useMemo(() => contributions.reduce((s, c) => s + Number(c.amount), 0), [contributions]);
  const totalDividends = useMemo(() => dividends.reduce((s, d) => s + Number(d.amount), 0), [dividends]);
  const activeLoan = useMemo(() => loans.find(l => ['active', 'overdue'].includes(l.status)), [loans]);
  const outstanding = activeLoan ? Number(activeLoan.total_repayable) - Number(activeLoan.amount_repaid) : 0;
  const upcomingMeetings = useMemo(() => meetings
    .filter(m => m.status !== 'completed' && new Date(m.meeting_date) >= new Date(new Date().toDateString()))
    .sort((a, b) => new Date(a.meeting_date).getTime() - new Date(b.meeting_date).getTime()), [meetings]);
  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const growthData = useMemo(() => {
    const sorted = [...contributions].sort((a, b) => new Date(a.paid_at).getTime() - new Date(b.paid_at).getTime());
    let running = 0;
    const map: Record<string, number> = {};
    sorted.forEach(c => {
      running += Number(c.amount);
      const key = new Date(c.paid_at).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      map[key] = running;
    });
    return Object.entries(map).map(([month, amount]) => ({ month, amount })).slice(-6);
  }, [contributions]);

  if (loading) return <Loader full label="Inapakia dashibodi yako..." />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold">Habari, {profile?.full_name?.split(' ')[0]}</h1>
        <p className="text-[var(--text-dim)] text-sm mt-1">Karibu kwenye Njaro Home. Hii ni hali yako ya akiba na mikopo.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Akiba Yangu" value={formatTZS(totalSavings)} sub={`Michango ${contributions.length}`} accent="emerald" delay={0} />
        <StatCard icon={Award} label="Faida Nilizopokea" value={formatTZS(totalDividends)} sub={`Mara ${dividends.length}`} accent="sky" delay={60} />
        <StatCard icon={HandCoins} label="Mkopo Wangu" value={activeLoan ? formatTZS(outstanding) : 'Hakuna'} sub={activeLoan ? `Hali: ${activeLoan.status}` : 'Hujachukua mkopo'} accent="gold" delay={120} />
        <StatCard icon={CalendarClock} label="Mkutano Ujao" value={upcomingMeetings[0] ? formatDate(upcomingMeetings[0].meeting_date) : 'Hakuna'} sub={upcomingMeetings[0]?.title || 'Hakuna uliopangwa'} accent="terracotta" delay={180} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '220ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold">Ukuaji wa Akiba Yangu</h3>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={growthData}>
              <defs>
                <linearGradient id="myGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1456c9" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#1456c9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--text-dim)" fontSize={12} />
              <YAxis stroke="var(--text-dim)" fontSize={11} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip contentStyle={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} formatter={(v: any) => formatTZS(v)} />
              <Area type="monotone" dataKey="amount" stroke="#1456c9" strokeWidth={2.5} fill="url(#myGrowthGrad)" />
            </AreaChart>
          </ResponsiveContainer>
          {growthData.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-6">Bado hujafanya mchango wowote.</p>}
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '260ms' }}>
          <h3 className="font-display font-bold mb-4 flex items-center gap-2">
            <Bell className="w-4 h-4" /> Arifa Zangu
            {unreadCount > 0 && <span className="ml-auto text-[10px] bg-blue-500 text-white px-2 py-0.5 rounded-full font-bold">{unreadCount} mpya</span>}
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notifications.slice(0, 5).map(n => (
              <div key={n.id} className={`glass-solid rounded-2xl p-3 ${!n.read ? 'border-l-4 border-blue-500' : 'opacity-70'}`}>
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-xs text-[var(--text-dim)] mt-0.5">{n.message}</p>
                <p className="text-[10px] text-[var(--text-dim)] mt-1">{formatDateTime(n.created_at)}</p>
              </div>
            ))}
            {notifications.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-8">Hakuna arifa bado.</p>}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '300ms' }}>
          <h3 className="font-display font-bold mb-4">Michango Yangu ya Hivi Karibuni</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {contributions.slice(0, 6).map(c => (
              <div key={c.id} className="flex justify-between items-center glass-solid rounded-xl px-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold capitalize">{c.fund_type}</p>
                  <p className="text-xs text-[var(--text-dim)]">{c.period_label || formatDate(c.paid_at)}</p>
                </div>
                <span className="font-bold text-blue-500">{formatTZS(c.amount)}</span>
              </div>
            ))}
            {contributions.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-8">Hakuna mchango uliorekodiwa.</p>}
          </div>
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: '340ms' }}>
          <h3 className="font-display font-bold mb-4">Historia ya Mikopo Yangu</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {loans.map(l => (
              <div key={l.id} className="glass-solid rounded-xl px-3 py-2.5 text-sm">
                <div className="flex justify-between items-center">
                  <p className="font-semibold">{l.purpose}</p>
                  <Badge status={l.status} />
                </div>
                <div className="flex justify-between items-center mt-1 text-xs text-[var(--text-dim)]">
                  <span>Kiasi: {formatTZS(l.amount)}</span>
                  <span>Kimerejeshwa: {formatTZS(l.amount_repaid)}</span>
                </div>
              </div>
            ))}
            {loans.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-8">Hujawahi kuomba mkopo.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
