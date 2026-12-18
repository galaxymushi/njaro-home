import { useEffect, useState, useMemo } from 'react';
import { Plus, CheckCircle2, XCircle, HandCoins, Wallet2, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate } from '../lib/format';

export default function Loans() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  // Only the Chairperson (leader) can approve or reject loan applications —
  // this is a governance decision, not a technical/admin task.
  const canApprove = profile?.role === 'leader';
  const canRecordPayment = ['leader', 'treasurer'].includes(profile?.role || '');
  const isMember = profile?.role === 'member';

  const [loading, setLoading] = useState(true);
  const [loans, setLoans] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [showApply, setShowApply] = useState(false);
  const [payLoan, setPayLoan] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [form, setForm] = useState({ member_id: '', amount: '', purpose: '', guarantor1_id: '', guarantor2_id: '', term_months: '3', interest_rate: '10' });

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [l, m] = await Promise.all([
        fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
      ]);
      setLoans(l); setMembers(m);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId]);

  const visibleLoans = useMemo(() => isMember ? loans.filter(l => l.member_id === profile?.id) : loans, [loans, isMember, profile]);
  const memberName = (id: string) => members.find(m => m.id === id)?.full_name || 'Haijulikani';

  const stats = useMemo(() => ({
    pending: visibleLoans.filter(l => l.status === 'pending').length,
    active: visibleLoans.filter(l => l.status === 'active').length,
    overdue: visibleLoans.filter(l => l.status === 'overdue').length,
    totalOut: visibleLoans.filter(l => ['active', 'overdue'].includes(l.status)).reduce((s, l) => s + (Number(l.total_repayable) - Number(l.amount_repaid)), 0),
  }), [visibleLoans]);

  const openApply = () => {
    setForm({ member_id: isMember ? profile?.id || '' : '', amount: '', purpose: '', guarantor1_id: '', guarantor2_id: '', term_months: '3', interest_rate: '10' });
    setShowApply(true);
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const applicantId = isMember ? profile?.id : form.member_id;
    if (!applicantId || !form.amount) return;
    setSaving(true);
    try {
      await fetch('/api/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group_id: groupId,
          member_id: applicantId,
          amount: Number(form.amount),
          interest_rate: Number(form.interest_rate),
          purpose: form.purpose,
          guarantor1_id: form.guarantor1_id || null,
          guarantor2_id: form.guarantor2_id || null,
          term_months: Number(form.term_months),
        }),
      });
      setShowApply(false);
      setForm({ member_id: '', amount: '', purpose: '', guarantor1_id: '', guarantor2_id: '', term_months: '3', interest_rate: '10' });
      fetchAll();
    } finally { setSaving(false); }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch('/api/loans', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, approved_by: profile?.id }),
    });
    fetchAll();
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payLoan || !payAmount) return;
    setSaving(true);
    try {
      await fetch('/api/loan-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loan_id: payLoan.id, amount: Number(payAmount), recorded_by: profile?.id }),
      });
      setPayLoan(null);
      setPayAmount('');
      fetchAll();
    } finally { setSaving(false); }
  };

  const statusLabel = (status: string) => ({
    pending: 'Inasubiri',
    active: 'Hai',
    overdue: 'Imechelewa',
    paid: 'Imelipwa',
    rejected: 'Imekataa',
  }[status] || status);

  const exportLoansPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.setTextColor(20, 86, 201);
    doc.text('Njaro Home VICOBA', 14, 18);
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(isMember ? 'Ripoti ya Madeni Yangu (Mikopo)' : 'Ripoti ya Madeni (Mikopo)', 14, 26);
    doc.setFontSize(9);
    doc.text('Imetengenezwa: ' + new Date().toLocaleString(), 14, 32);
    autoTable(doc, {
      head: [['Na.', 'Mwanachama', 'Sababu', 'Mtaji (TZS)', 'Jumla ya Kurejesha', 'Kimerejeshwa', 'Kilichobaki', 'Hali', 'Tarehe ya Ombi', 'Tarehe ya Mwisho']],
      body: visibleLoans.map((l, index) => [
        String(index + 1),
        memberName(l.member_id),
        l.purpose || '-',
        formatTZS(l.amount),
        formatTZS(l.total_repayable),
        formatTZS(l.amount_repaid),
        formatTZS(Math.max(0, Number(l.total_repayable) - Number(l.amount_repaid))),
        statusLabel(l.status),
        formatDate(l.applied_at),
        l.due_date ? formatDate(l.due_date) : '-',
      ]),
      startY: 38,
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [20, 86, 201] },
      alternateRowStyles: { fillColor: [244, 249, 253] },
    });
    const pageHeight = doc.internal.pageSize.getHeight();
    let summaryY = ((doc as any).lastAutoTable?.finalY || 38) + 10;
    if (summaryY + 20 > pageHeight - 10) { doc.addPage(); summaryY = 20; }
    const outstanding = visibleLoans
      .filter(l => ['active', 'overdue'].includes(l.status))
      .reduce((sum, l) => sum + Math.max(0, Number(l.total_repayable) - Number(l.amount_repaid)), 0);
    doc.setFontSize(9);
    doc.setTextColor(65, 80, 95);
    doc.text('Mikopo: ' + visibleLoans.length + ' · Jumla ya mikopo iliyobaki: ' + formatTZS(outstanding), 14, summaryY);
    doc.text('Mweka Hazina: ____________________', 14, summaryY + 14);
    doc.text('Mwenyekiti: ____________________', 150, summaryY + 14);
    doc.save('ripoti-madeni-mikopo-' + new Date().toISOString().slice(0, 10) + '.pdf');
  };

  if (loading) return <Loader full label="Inapakia mikopo..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Mikopo</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Maombi, uidhinishaji, wadhamini na ratiba za marejesho.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={exportLoansPDF} className="flex items-center gap-2 px-5 py-3 rounded-2xl glass-solid font-bold text-sm">
            <Download className="w-4 h-4" /> Pakua PDF
          </button>
          <button onClick={openApply} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Omba Mkopo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass rounded-3xl p-5 animate-fade-up"><p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Zinazosubiri</p><p className="text-2xl font-display font-extrabold text-sky-500">{stats.pending}</p></div>
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'50ms'}}><p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Hai</p><p className="text-2xl font-display font-extrabold text-blue-500">{stats.active}</p></div>
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'100ms'}}><p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Zilizochelewa</p><p className="text-2xl font-display font-extrabold text-red-400">{stats.overdue}</p></div>
        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'150ms'}}><p className="text-xs text-[var(--text-dim)] uppercase font-semibold">Kiasi Kilichobaki</p><p className="text-lg font-display font-extrabold text-[var(--text)]">{formatTZS(stats.totalOut)}</p></div>
      </div>

      <div className="grid gap-4">
        {visibleLoans.map((l, i) => (
          <div key={l.id} className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: `${i*40}ms` }}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 flex items-center justify-center shrink-0">
                  <HandCoins className="w-5 h-5 text-sky-500" />
                </div>
                <div>
                  <p className="font-bold text-sm">{memberName(l.member_id)}</p>
                  <p className="text-xs text-[var(--text-dim)] mt-0.5">{l.purpose}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge status={l.status} />
                    <span className="text-xs text-[var(--text-dim)]">Wadhamini: {memberName(l.guarantor1_id)}{l.guarantor2_id ? `, ${memberName(l.guarantor2_id)}` : ''}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 md:gap-6 items-center">
                <div>
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Mtaji</p>
                  <p className="font-bold">{formatTZS(l.amount)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Jumla ya Kurejesha ({l.interest_rate}%)</p>
                  <p className="font-bold">{formatTZS(l.total_repayable)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Kimerejeshwa</p>
                  <p className="font-bold text-blue-500">{formatTZS(l.amount_repaid)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Tarehe ya Mwisho</p>
                  <p className="font-bold">{l.due_date ? formatDate(l.due_date) : '—'}</p>
                </div>
              </div>
            </div>

            {['active','overdue'].includes(l.status) && (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-blue-400" style={{ width: `${Math.min(100, (Number(l.amount_repaid) / Number(l.total_repayable)) * 100)}%` }} />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 mt-4">
              {canApprove && l.status === 'pending' && (
                <>
                  <button onClick={() => updateStatus(l.id, 'active')} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500/15 text-blue-500 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Idhinisha
                  </button>
                  <button onClick={() => updateStatus(l.id, 'rejected')} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/15 text-red-400 text-xs font-bold">
                    <XCircle className="w-3.5 h-3.5" /> Kataa
                  </button>
                </>
              )}
              {canRecordPayment && ['active','overdue'].includes(l.status) && (
                <button onClick={() => setPayLoan(l)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl glass-solid text-xs font-bold">
                  <Wallet2 className="w-3.5 h-3.5" /> Rekodi Marejesho
                </button>
              )}
            </div>
          </div>
        ))}
        {visibleLoans.length === 0 && <p className="text-center py-12 text-[var(--text-dim)]">Hakuna mikopo iliyopatikana.</p>}
      </div>

      <Modal open={showApply} onClose={() => setShowApply(false)} title="Omba Mkopo">
        <form onSubmit={handleApply} className="space-y-3">
          {isMember ? (
            <div className="w-full px-4 py-3 rounded-xl glass-solid text-sm font-semibold">
              Mwombaji: {profile?.full_name} ({profile?.membership_no})
            </div>
          ) : (
            <select required value={form.member_id} onChange={e => setForm({ ...form, member_id: e.target.value, guarantor1_id: '', guarantor2_id: '' })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Chagua Mwanachama (Mwombaji)</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
          )}
          <input required type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Kiasi cha Mkopo (TZS)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <textarea required value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} placeholder="Sababu ya Mkopo" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.guarantor1_id} onChange={e => setForm({ ...form, guarantor1_id: e.target.value })} className="px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Mdhamini 1</option>
              {members.filter(m => m.id !== form.member_id).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
            <select value={form.guarantor2_id} onChange={e => setForm({ ...form, guarantor2_id: e.target.value })} className="px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Mdhamini 2</option>
              {members.filter(m => m.id !== form.member_id && m.id !== form.guarantor1_id).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.term_months} onChange={e => setForm({ ...form, term_months: e.target.value })} placeholder="Muda (miezi)" className="px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <input type="number" value={form.interest_rate} onChange={e => setForm({ ...form, interest_rate: e.target.value })} placeholder="Riba (%)" className="px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inatuma...' : 'Tuma Ombi'}
          </button>
        </form>
      </Modal>

      <Modal open={!!payLoan} onClose={() => setPayLoan(null)} title="Rekodi Marejesho ya Mkopo">
        {payLoan && (
          <form onSubmit={handlePayment} className="space-y-3">
            <div className="glass-solid rounded-xl p-3 text-sm">
              <p className="font-bold">{memberName(payLoan.member_id)}</p>
              <p className="text-xs text-[var(--text-dim)]">Kiasi Kilichobaki: {formatTZS(Number(payLoan.total_repayable) - Number(payLoan.amount_repaid))}</p>
            </div>
            <input required type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} placeholder="Kiasi Kilicholipwa (TZS)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
              {saving ? 'Inarekodi...' : 'Rekodi Malipo'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
