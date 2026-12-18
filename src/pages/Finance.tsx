import { useEffect, useState, useMemo } from 'react';
import { Plus, ArrowDownRight, ArrowUpRight, Wallet, Trash2 } from 'lucide-react';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate } from '../lib/format';

const INCOME_CATEGORIES = ['Mchango', 'Riba ya Mkopo', 'Marejesho ya Mkopo', 'Faini', 'Msaada', 'Mapato Mengine'];
const EXPENSE_CATEGORIES = ['Vifaa vya Ofisi', 'Ukumbi', 'Vitafunio', 'Usafiri', 'Muda wa Simu', 'Matumizi Mengine'];

export default function Finance() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  // Recording/deleting cashbook transactions is a treasury decision for the
  // Chairperson and Treasurer only.
  const canManage = ['leader', 'treasurer'].includes(profile?.role || '');

  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ type: 'income', category: INCOME_CATEGORIES[0], amount: '', description: '' });

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const tx = await fetch(`/api/transactions?group_id=${groupId}`).then(r => r.json());
      setTransactions(tx);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId]);

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amount) return;
    setSaving(true);
    try {
      await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, group_id: groupId, amount: Number(form.amount), recorded_by: profile?.id }),
      });
      setShowAdd(false);
      setForm({ type: 'income', category: INCOME_CATEGORIES[0], amount: '', description: '' });
      fetchAll();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Una uhakika unataka kufuta muamala huu?')) return;
    await fetch('/api/transactions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    fetchAll();
  };

  if (loading) return <Loader full label="Inapakia kitabu cha fedha..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Usimamizi wa Fedha</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Kitabu cha fedha, ufuatiliaji wa mapato na matumizi.</p>
        </div>
        {canManage && (
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Ongeza Muamala
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass rounded-3xl p-5 animate-fade-up">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/15 flex items-center justify-center mb-3"><ArrowDownRight className="w-5 h-5 text-blue-500" /></div>
          <p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Jumla ya Mapato</p>
          <p className="text-xl font-display font-extrabold">{formatTZS(totals.income)}</p>
        </div>
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'50ms'}}>
          <div className="w-10 h-10 rounded-2xl bg-red-500/15 flex items-center justify-center mb-3"><ArrowUpRight className="w-5 h-5 text-red-400" /></div>
          <p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Jumla ya Matumizi</p>
          <p className="text-xl font-display font-extrabold">{formatTZS(totals.expense)}</p>
        </div>
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'100ms'}}>
          <div className="w-10 h-10 rounded-2xl bg-sky-500/15 flex items-center justify-center mb-3"><Wallet className="w-5 h-5 text-sky-500" /></div>
          <p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Salio Halisi</p>
          <p className="text-xl font-display font-extrabold">{formatTZS(totals.balance)}</p>
        </div>
      </div>

      <div className="glass rounded-3xl p-5 animate-fade-up">
        <h3 className="font-display font-bold mb-4">Kitabu cha Fedha</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--text-dim)] text-xs uppercase tracking-wide">
                <th className="pb-3 font-semibold">Risiti</th>
                <th className="pb-3 font-semibold">Aina</th>
                <th className="pb-3 font-semibold">Kundi</th>
                <th className="pb-3 font-semibold">Maelezo</th>
                <th className="pb-3 font-semibold text-right">Kiasi</th>
                <th className="pb-3 font-semibold text-right">Tarehe</th>
                {canManage && <th className="pb-3"></th>}
              </tr>
            </thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx.id} className="border-t border-[var(--border)]">
                  <td className="py-3 text-[var(--text-dim)]">{tx.receipt_no}</td>
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${tx.type === 'income' ? 'bg-blue-500/15 text-blue-500' : 'bg-red-500/15 text-red-400'}`}>
                      {tx.type === 'income' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {tx.type === 'income' ? 'mapato' : 'matumizi'}
                    </span>
                  </td>
                  <td className="py-3">{tx.category}</td>
                  <td className="py-3">{tx.description}</td>
                  <td className={`py-3 text-right font-bold ${tx.type === 'income' ? 'text-blue-500' : 'text-red-400'}`}>{formatTZS(tx.amount)}</td>
                  <td className="py-3 text-right text-[var(--text-dim)]">{formatDate(tx.occurred_at)}</td>
                  {canManage && <td className="py-3 text-right"><button onClick={() => handleDelete(tx.id)} className="p-1.5 rounded-lg hover:bg-red-500/15 text-red-400"><Trash2 className="w-3.5 h-3.5" /></button></td>}
                </tr>
              ))}
              {transactions.length === 0 && <tr><td colSpan={canManage ? 7 : 6} className="py-10 text-center text-[var(--text-dim)]">Hakuna miamala iliyorekodiwa.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Ongeza Muamala">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setForm({ ...form, type: 'income', category: INCOME_CATEGORIES[0] })} className={`py-3 rounded-xl text-sm font-bold ${form.type === 'income' ? 'bg-blue-500 text-white' : 'glass-solid'}`}>Mapato</button>
            <button type="button" onClick={() => setForm({ ...form, type: 'expense', category: EXPENSE_CATEGORIES[0] })} className={`py-3 rounded-xl text-sm font-bold ${form.type === 'expense' ? 'bg-red-500 text-white' : 'glass-solid'}`}>Matumizi</button>
          </div>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
            {(form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input required type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Kiasi (TZS)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Maelezo" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={2} />
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inahifadhi...' : 'Ongeza Muamala'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
