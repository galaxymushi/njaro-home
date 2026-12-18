import { useEffect, useState, useMemo } from 'react';
import { Plus, PiggyBank, AlertCircle, Filter, Award, Receipt } from 'lucide-react';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate, receiptNo } from '../lib/format';

const FUND_TYPES = [
  { value: 'weekly', label: 'Mchango wa Wiki' },
  { value: 'monthly', label: 'Mchango wa Mwezi' },
  { value: 'emergency', label: 'Mfuko wa Dharura' },
  { value: 'development', label: 'Mfuko wa Maendeleo' },
];

export default function Savings() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  // Recording contributions/dividends is a treasury task for the
  // Chairperson and Treasurer — not a technical Admin function.
  const canRecord = ['leader', 'treasurer'].includes(profile?.role || '');
  const isMember = profile?.role === 'member';

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'contributions' | 'dividends'>('contributions');
  const [contributions, setContributions] = useState<any[]>([]);
  const [dividends, setDividends] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddDividend, setShowAddDividend] = useState(false);
  const [filterFund, setFilterFund] = useState('all');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ member_id: '', fund_type: 'weekly', amount: '', period_label: '', payment_method: 'cash', notes: '' });
  const [dividendForm, setDividendForm] = useState({ member_id: '', amount: '', period_label: '' });

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [c, d, m] = await Promise.all([
        fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/dividends?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
      ]);
      setContributions(c); setDividends(d); setMembers(m);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId]);

  const scopedContributions = useMemo(() =>
    isMember ? contributions.filter(c => c.member_id === profile?.id) : contributions,
  [contributions, isMember, profile]);

  const visibleContributions = useMemo(() => {
    let list = scopedContributions;
    if (filterFund !== 'all') list = list.filter(c => c.fund_type === filterFund);
    return list;
  }, [scopedContributions, filterFund]);

  const scopedDividends = useMemo(() =>
    isMember ? dividends.filter(d => d.member_id === profile?.id) : dividends,
  [dividends, isMember, profile]);
  const visibleDividends = scopedDividends;

  const memberName = (id: string) => members.find(m => m.id === id)?.full_name || 'Haijulikani';

  const totalByFund = useMemo(() => {
    const map: Record<string, number> = {};
    scopedContributions.forEach(c => { map[c.fund_type] = (map[c.fund_type] || 0) + Number(c.amount); });
    return map;
  }, [scopedContributions]);

  const totalSavings = useMemo(() => scopedContributions.reduce((s, c) => s + Number(c.amount), 0), [scopedContributions]);
  const totalDividends = useMemo(() => scopedDividends.reduce((s, d) => s + Number(d.amount), 0), [scopedDividends]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.member_id || !form.amount) return;
    setSaving(true);
    try {
      await fetch('/api/contributions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, group_id: groupId, amount: Number(form.amount), recorded_by: profile?.id }),
      });
      setShowAdd(false);
      setForm({ member_id: '', fund_type: 'weekly', amount: '', period_label: '', payment_method: 'cash', notes: '' });
      fetchAll();
    } finally { setSaving(false); }
  };

  const handleDividendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dividendForm.member_id || !dividendForm.amount) return;
    setSaving(true);
    try {
      await fetch('/api/dividends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...dividendForm, group_id: groupId, amount: Number(dividendForm.amount), distributed_by: profile?.id }),
      });
      setShowAddDividend(false);
      setDividendForm({ member_id: '', amount: '', period_label: '' });
      fetchAll();
    } finally { setSaving(false); }
  };

  if (loading) return <Loader full label="Inapakia akiba..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Akiba</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Jumla ya akiba, historia ya michango na faida zilizogawanywa.</p>
        </div>
        {canRecord && tab === 'contributions' && (
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Rekodi Mchango
          </button>
        )}
        {canRecord && tab === 'dividends' && (
          <button onClick={() => setShowAddDividend(true)} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Gawa Faida
          </button>
        )}
      </div>

      <div className="glass rounded-2xl p-4 animate-fade-up flex flex-wrap gap-4 items-center justify-between">
        <div>
          <p className="text-xs text-[var(--text-dim)] uppercase font-semibold">{isMember ? 'Jumla ya Akiba Yako' : 'Jumla ya Akiba (Kikundi)'}</p>
          <p className="text-2xl font-display font-extrabold text-blue-500">{formatTZS(totalSavings)}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-dim)] uppercase font-semibold">{isMember ? 'Jumla ya Faida Yako' : 'Jumla ya Faida Zilizogawanywa'}</p>
          <p className="text-2xl font-display font-extrabold text-sky-500">{formatTZS(totalDividends)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {FUND_TYPES.map((f, i) => (
          <div key={f.value} className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: `${i*50}ms` }}>
            <div className="w-10 h-10 rounded-2xl bg-blue-500/15 flex items-center justify-center mb-3">
              <PiggyBank className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-xs text-[var(--text-dim)] font-semibold uppercase">{f.label}</p>
            <p className="text-xl font-display font-extrabold mt-1">{formatTZS(totalByFund[f.value] || 0)}</p>
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl p-2 flex gap-2 animate-fade-up w-fit">
        <button onClick={() => setTab('contributions')} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${tab === 'contributions' ? 'bg-blue-500 text-white' : 'text-[var(--text-dim)]'}`}>
          <Receipt className="w-4 h-4" /> Historia ya Michango
        </button>
        <button onClick={() => setTab('dividends')} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${tab === 'dividends' ? 'bg-blue-500 text-white' : 'text-[var(--text-dim)]'}`}>
          <Award className="w-4 h-4" /> Faida Zilizogawanywa
        </button>
      </div>

      {tab === 'contributions' && (
        <>
          <div className="glass rounded-2xl p-3 flex items-center gap-3 overflow-x-auto animate-fade-up">
            <Filter className="w-4 h-4 text-[var(--text-dim)] shrink-0 ml-2" />
            <button onClick={() => setFilterFund('all')} className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold ${filterFund === 'all' ? 'bg-blue-500 text-white' : 'glass-solid'}`}>Zote</button>
            {FUND_TYPES.map(f => (
              <button key={f.value} onClick={() => setFilterFund(f.value)} className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold ${filterFund === f.value ? 'bg-blue-500 text-white' : 'glass-solid'}`}>{f.label}</button>
            ))}
          </div>

          <div className="glass rounded-3xl p-5 animate-fade-up">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--text-dim)] text-xs uppercase tracking-wide">
                    {!isMember && <th className="pb-3 font-semibold">Mwanachama</th>}
                    <th className="pb-3 font-semibold">Aina ya Mchango</th>
                    <th className="pb-3 font-semibold text-right">Kiasi</th>
                    <th className="pb-3 font-semibold">Njia ya Malipo</th>
                    <th className="pb-3 font-semibold">Risiti</th>
                    <th className="pb-3 font-semibold text-right">Tarehe</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleContributions.map(c => (
                    <tr key={c.id} className="border-t border-[var(--border)]">
                      {!isMember && <td className="py-3 font-semibold">{memberName(c.member_id)}</td>}
                      <td className="py-3 capitalize">{c.fund_type}</td>
                      <td className="py-3 text-right font-bold text-blue-500">{formatTZS(c.amount)}</td>
                      <td className="py-3 capitalize text-[var(--text-dim)]">{c.payment_method}</td>
                      <td className="py-3 text-[var(--text-dim)] font-mono text-xs">{receiptNo('RCT', c.id)}</td>
                      <td className="py-3 text-right text-[var(--text-dim)]">{formatDate(c.paid_at)}</td>
                    </tr>
                  ))}
                  {visibleContributions.length === 0 && (
                    <tr><td colSpan={6} className="py-10 text-center text-[var(--text-dim)]">
                      <AlertCircle className="w-6 h-6 mx-auto mb-2 opacity-50" />
                      Hakuna michango iliyopatikana.
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'dividends' && (
        <div className="glass rounded-3xl p-5 animate-fade-up">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--text-dim)] text-xs uppercase tracking-wide">
                  {!isMember && <th className="pb-3 font-semibold">Mwanachama</th>}
                  <th className="pb-3 font-semibold">Kipindi</th>
                  <th className="pb-3 font-semibold text-right">Kiasi cha Faida</th>
                  <th className="pb-3 font-semibold text-right">Tarehe</th>
                </tr>
              </thead>
              <tbody>
                {visibleDividends.map(d => (
                  <tr key={d.id} className="border-t border-[var(--border)]">
                    {!isMember && <td className="py-3 font-semibold">{memberName(d.member_id)}</td>}
                    <td className="py-3 text-[var(--text-dim)]">{d.period_label || '-'}</td>
                    <td className="py-3 text-right font-bold text-sky-500">{formatTZS(d.amount)}</td>
                    <td className="py-3 text-right text-[var(--text-dim)]">{formatDate(d.distributed_at)}</td>
                  </tr>
                ))}
                {visibleDividends.length === 0 && (
                  <tr><td colSpan={4} className="py-10 text-center text-[var(--text-dim)]">
                    <Award className="w-6 h-6 mx-auto mb-2 opacity-50" />
                    Hakuna faida iliyogawanywa bado.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Rekodi Mchango">
        <form onSubmit={handleSubmit} className="space-y-3">
          <select required value={form.member_id} onChange={e => setForm({ ...form, member_id: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Chagua Mwanachama</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.full_name} ({m.membership_no})</option>)}
          </select>
          <select value={form.fund_type} onChange={e => setForm({ ...form, fund_type: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
            {FUND_TYPES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
          <input required type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Kiasi (TZS)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <input value={form.period_label} onChange={e => setForm({ ...form, period_label: e.target.value })} placeholder="Tarehe/Kipindi (mfano: Wiki 12 - Apr 2025)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <option value="cash">Fedha Taslimu</option>
            <option value="mobile_money">Simu (Mobile Money)</option>
            <option value="bank">Uhamisho wa Benki</option>
          </select>
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inarekodi...' : 'Rekodi Mchango'}
          </button>
        </form>
      </Modal>

      <Modal open={showAddDividend} onClose={() => setShowAddDividend(false)} title="Gawa Faida kwa Mwanachama">
        <form onSubmit={handleDividendSubmit} className="space-y-3">
          <select required value={dividendForm.member_id} onChange={e => setDividendForm({ ...dividendForm, member_id: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Chagua Mwanachama</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.full_name} ({m.membership_no})</option>)}
          </select>
          <input required type="number" value={dividendForm.amount} onChange={e => setDividendForm({ ...dividendForm, amount: e.target.value })} placeholder="Kiasi cha Faida (TZS)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <input value={dividendForm.period_label} onChange={e => setDividendForm({ ...dividendForm, period_label: e.target.value })} placeholder="Kipindi (mfano: Gawio la 2025)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inagawa...' : 'Gawa Faida'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
