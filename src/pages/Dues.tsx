import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Download, Plus, Receipt, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import autoTable from 'jspdf-autotable';
import jsPDF from 'jspdf';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, formatTZS } from '../lib/format';

const MONTHLY_DUE = 10000;
const CONTRIBUTION_FINE = 5000;
const ABSENCE_FINE = 7000;

type FineItem = {
  key: string;
  label: string;
  description: string;
  amount: number;
  paid: number;
  remaining: number;
};

type DuesRow = {
  member: any;
  contributionPaid: number;
  contributionOutstanding: number;
  contributionFine: FineItem | null;
  attendanceFines: FineItem[];
  fineTotal: number;
  finePaid: number;
  fineRemaining: number;
};

function localMonth(date = new Date()) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

function monthLabel(value: string) {
  const parts = value.split('-').map(Number);
  if (parts.length !== 2 || !parts[0] || !parts[1]) return value;
  return new Date(parts[0], parts[1] - 1, 1).toLocaleDateString('sw-TZ', { month: 'long', year: 'numeric' });
}

function isInMonth(value: string, month: string) {
  if (!value) return false;
  const date = new Date(value);
  return localMonth(date) === month;
}

function contributionInMonth(item: any, month: string) {
  if (item.period_label === month) return true;
  // Old records and manual entries can have free-text period labels
  // (e.g. "Mwezi 3"). Fall back to the payment date for those.
  if (/^\d{4}-\d{2}$/.test(String(item.period_label || ''))) return false;
  return isInMonth(item.paid_at, month);
}

async function readList(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Imeshindikana kupakia taarifa.');
  const value = await response.json();
  return Array.isArray(value) ? value : [];
}

async function loadLogoPng(): Promise<string | null> {
  try {
    const response = await fetch('/favicon.svg');
    if (!response.ok) return null;
    const svg = await response.text();
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export default function Dues() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingFineKey, setSavingFineKey] = useState('');
  const [error, setError] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [contributions, setContributions] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(localMonth());
  const [showContribution, setShowContribution] = useState(false);
  const [form, setForm] = useState({ member_id: '', amount: String(MONTHLY_DUE), payment_method: 'cash', notes: '' });

  const fetchAll = useCallback(async () => {
    if (!groupId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [memberRows, contributionRows, meetingRows, attendanceRows, transactionRows] = await Promise.all([
        readList('/api/members?group_id=' + groupId),
        readList('/api/contributions?group_id=' + groupId),
        readList('/api/meetings?group_id=' + groupId),
        readList('/api/attendance'),
        readList('/api/transactions?group_id=' + groupId),
      ]);
      setMembers(memberRows);
      setContributions(contributionRows);
      setMeetings(meetingRows);
      setAttendance(attendanceRows);
      setTransactions(transactionRows);
    } catch {
      setError('Imeshindikana kupakia taarifa za michango na faini. Jaribu tena.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  const monthMeetings = useMemo(
    () => meetings.filter(meeting => isInMonth(meeting.meeting_date, selectedMonth) && meeting.status === 'completed'),
    [meetings, selectedMonth],
  );

  const duePassed = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    if (!year || !month) return false;
    const now = new Date();
    const selectedIndex = year * 12 + month - 1;
    const currentIndex = now.getFullYear() * 12 + now.getMonth();
    return selectedIndex < currentIndex || (selectedIndex === currentIndex && now.getDate() > 5);
  }, [selectedMonth]);

  const rows = useMemo<DuesRow[]>(() => {
    const activeMembers = members.filter(member => member.status === 'active')
      .sort((a, b) => String(a.full_name).localeCompare(String(b.full_name), 'sw'));
    const monthContributions = contributions.filter(item =>
      item.fund_type === 'monthly' && contributionInMonth(item, selectedMonth),
    );
    const fineTransactions = transactions.filter(item => item.type === 'income' && item.category === 'Faini');
    const paidByDescription = new Map<string, number>();
    fineTransactions.forEach(item => {
      paidByDescription.set(item.description, (paidByDescription.get(item.description) || 0) + Number(item.amount || 0));
    });

    return activeMembers.map(member => {
      const contributionPaid = monthContributions
        .filter(item => item.member_id === member.id)
        .reduce((total, item) => total + Number(item.amount || 0), 0);
      const contributionOutstanding = Math.max(0, MONTHLY_DUE - contributionPaid);
      const makeFine = (key: string, label: string, description: string, amount: number): FineItem => {
        const paid = Math.min(amount, paidByDescription.get(description) || 0);
        return { key, label, description, amount, paid, remaining: Math.max(0, amount - paid) };
      };

      const contributionDescription = 'Faini ya mchango — ' + member.full_name + ' (' + (member.membership_no || member.id) + ') — ' + selectedMonth;
      const contributionFine = duePassed && contributionOutstanding > 0
        ? makeFine('contribution-' + member.id + '-' + selectedMonth, 'Kutolipa mchango', contributionDescription, CONTRIBUTION_FINE)
        : null;

      const attendanceFines = monthMeetings.flatMap(meeting => {
        const record = attendance.find(item => item.meeting_id === meeting.id && item.member_id === member.id);
        if (!record || record.present !== false) return [];
        const description = 'Faini ya kutohudhuria — ' + member.full_name + ' (' + (member.membership_no || member.id) + ') — ' + meeting.title + ' — ' + formatDate(meeting.meeting_date);
        return [makeFine('attendance-' + meeting.id + '-' + member.id, 'Kutohudhuria: ' + meeting.title, description, ABSENCE_FINE)];
      });

      const fineItems = [contributionFine, ...attendanceFines].filter((item): item is FineItem => Boolean(item));
      const fineTotal = fineItems.reduce((total, item) => total + item.amount, 0);
      const finePaid = fineItems.reduce((total, item) => total + item.paid, 0);
      const fineRemaining = fineItems.reduce((total, item) => total + item.remaining, 0);

      return { member, contributionPaid, contributionOutstanding, contributionFine, attendanceFines, fineTotal, finePaid, fineRemaining };
    });
  }, [members, contributions, monthMeetings, attendance, transactions, duePassed, selectedMonth]);

  const totals = useMemo(() => ({
    expected: rows.length * MONTHLY_DUE,
    contributions: rows.reduce((sum, row) => sum + row.contributionPaid, 0),
    contributionBalance: rows.reduce((sum, row) => sum + row.contributionOutstanding, 0),
    fines: rows.reduce((sum, row) => sum + row.fineTotal, 0),
    finesPaid: rows.reduce((sum, row) => sum + row.finePaid, 0),
    finesBalance: rows.reduce((sum, row) => sum + row.fineRemaining, 0),
  }), [rows]);

  const fineItemsForRow = (row: DuesRow) => [row.contributionFine, ...row.attendanceFines]
    .filter((item): item is FineItem => Boolean(item));

  const handleContributionSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!groupId || !form.member_id || Number(form.amount) <= 0) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/contributions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group_id: groupId,
          member_id: form.member_id,
          fund_type: 'monthly',
          amount: Number(form.amount),
          period_label: selectedMonth,
          payment_method: form.payment_method,
          notes: form.notes,
          recorded_by: profile?.id,
        }),
      });
      if (!response.ok) throw new Error('Imeshindikana kuhifadhi mchango.');
      setShowContribution(false);
      setForm({ member_id: '', amount: String(MONTHLY_DUE), payment_method: 'cash', notes: '' });
      await fetchAll();
    } catch {
      setError('Mchango haujahifadhiwa. Tafadhali jaribu tena.');
    } finally {
      setSaving(false);
    }
  };

  const recordFinePayment = async (fine: FineItem) => {
    if (!groupId || fine.remaining <= 0) return;
    setSavingFineKey(fine.key);
    setError('');
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group_id: groupId,
          type: 'income',
          category: 'Faini',
          amount: fine.remaining,
          description: fine.description,
          recorded_by: profile?.id,
        }),
      });
      if (!response.ok) throw new Error('Imeshindikana kuhifadhi malipo ya faini.');
      await fetchAll();
    } catch {
      setError('Malipo ya faini hayajahifadhiwa. Tafadhali jaribu tena.');
    } finally {
      setSavingFineKey('');
    }
  };

  const exportPDF = async () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const logo = await loadLogoPng();
    if (logo) doc.addImage(logo, 'PNG', 14, 7, 19, 19);
    doc.setFontSize(16);
    doc.setTextColor(20, 86, 201);
    doc.text('Njaro Home — Ripoti ya Michango na Faini', logo ? 37 : 14, 16);
    doc.setFontSize(10);
    doc.setTextColor(65, 80, 95);
    doc.text('Mwezi: ' + monthLabel(selectedMonth), logo ? 37 : 14, 23);
    doc.text('Mchango: TZS 10,000 kila tarehe 5 · Faini ya kutolipa: TZS 5,000 · Kutohudhuria: TZS 7,000', 14, 31);

    autoTable(doc, {
      head: [['Na.', 'Mwanachama', 'Mchango (TZS)', 'Mchango', 'Mikutano aliyokosa', 'Faini zote', 'Faini imelipwa', 'Salio la faini']],
      body: rows.map((row, index) => [
        String(index + 1),
        row.member.full_name + ' (' + (row.member.membership_no || '-') + ')',
        formatTZS(row.contributionPaid) + ' / ' + formatTZS(MONTHLY_DUE),
        row.contributionOutstanding === 0 ? 'Imekamilika' : (duePassed ? 'Hajamaliza' : 'Bado muda'),
        String(row.attendanceFines.length),
        formatTZS(row.fineTotal),
        formatTZS(row.finePaid),
        formatTZS(row.fineRemaining),
      ]),
      startY: 35,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [23, 105, 170] },
      alternateRowStyles: { fillColor: [244, 249, 253] },
    });

    const pageHeight = doc.internal.pageSize.getHeight();
    let summaryY = ((doc as any).lastAutoTable?.finalY || 35) + 12;
    if (summaryY + 28 > pageHeight - 10) {
      doc.addPage();
      summaryY = 20;
    }
    doc.setFontSize(9);
    doc.setTextColor(65, 80, 95);
    doc.text('Mchango uliokusanywa: ' + formatTZS(totals.contributions) + ' / ' + formatTZS(totals.expected), 14, summaryY);
    doc.text('Faini zilizohesabiwa: ' + formatTZS(totals.fines) + ' · Zilizolipwa: ' + formatTZS(totals.finesPaid) + ' · Salio: ' + formatTZS(totals.finesBalance), 14, summaryY + 6);
    doc.text('Mweka Hazina: ____________________', 14, summaryY + 20);
    doc.text('Mwenyekiti: ____________________', 150, summaryY + 20);
    doc.save('ripoti-michango-faini-' + selectedMonth + '.pdf');
  };

  if (loading) return <Loader full label="Inapakia michango na faini..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 animate-fade-up lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Njaro Home · Usimamizi wa kikundi</p>
          <h1 className="mt-2 text-2xl font-display font-extrabold md:text-3xl">Michango na Faini</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-dim)]">Fuatilia mchango wa kila mwezi, mahudhurio na salio la faini kwa kila mwanachama.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-[var(--text-dim)]">
            Mwezi wa ripoti
            <input type="month" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)} className="mt-1 block rounded-xl glass-solid px-3 py-2.5 text-sm text-[var(--text)]" />
          </label>
          <button onClick={() => setShowContribution(true)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-sm font-bold text-white">
            <Plus className="h-4 w-4" /> Rekodi Mchango
          </button>
          <button onClick={exportPDF} className="inline-flex items-center gap-2 rounded-xl glass-solid px-4 py-3 text-sm font-bold">
            <Download className="h-4 w-4" /> Pakua PDF
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase text-[var(--text-dim)]">Mchango uliokusanywa</p>
          <p className="mt-2 text-xl font-extrabold text-blue-500">{formatTZS(totals.contributions)}</p>
          <p className="mt-1 text-xs text-[var(--text-dim)]">Lengo: {formatTZS(totals.expected)} · {rows.length} wanachama hai</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase text-[var(--text-dim)]">Bado ya michango</p>
          <p className="mt-2 text-xl font-extrabold">{formatTZS(totals.contributionBalance)}</p>
          <p className="mt-1 text-xs text-[var(--text-dim)]">TSh 10,000 kwa kila mwanachama</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase text-[var(--text-dim)]">Faini zilizohesabiwa</p>
          <p className="mt-2 text-xl font-extrabold text-amber-500">{formatTZS(totals.fines)}</p>
          <p className="mt-1 text-xs text-[var(--text-dim)]">Mchango na kutohudhuria mikutano</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase text-[var(--text-dim)]">Salio la faini</p>
          <p className="mt-2 text-xl font-extrabold text-red-400">{formatTZS(totals.finesBalance)}</p>
          <p className="mt-1 text-xs text-[var(--text-dim)]">Zilizolipwa: {formatTZS(totals.finesPaid)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-[var(--text-dim)] sm:flex-row sm:items-center sm:justify-between">
        <p>
          Mchango unadaiwa ifikapo tarehe 5; faini ya TSh 5,000 huanza tarehe 6 ikiwa haujakamilika.
          Faini ya TSh 7,000 huhesabiwa tu mkutano ukikamilika na mahudhurio kuonyesha mwanachama hakuhudhuria.
        </p>
        <Link to="/meetings" className="inline-flex shrink-0 items-center gap-2 font-bold text-blue-500 hover:underline"><CalendarDays className="h-4 w-4" /> Rekodi mahudhurio</Link>
      </div>

      <div className="glass overflow-hidden rounded-3xl p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-blue-500" />
          <h2 className="font-display font-bold">Muhtasari wa {monthLabel(selectedMonth)}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-[var(--text-dim)]">
                <th className="pb-3 pr-3">Mwanachama</th>
                <th className="pb-3 pr-3 text-right">Mchango</th>
                <th className="pb-3 pr-3">Hali</th>
                <th className="pb-3 pr-3 text-right">Mikutano aliyokosa</th>
                <th className="pb-3 pr-3 text-right">Faini</th>
                <th className="pb-3 pr-3 text-right">Salio la faini</th>
                <th className="pb-3">Malipo ya faini</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const status = row.contributionOutstanding === 0 ? 'Imelipwa' : duePassed ? 'Imechelewa' : 'Bado muda';
                return (
                  <tr key={row.member.id} className="border-t border-[var(--border)] align-top">
                    <td className="py-3 pr-3">
                      <p className="font-semibold">{row.member.full_name}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-dim)]">{row.member.membership_no}</p>
                    </td>
                    <td className="py-3 pr-3 text-right font-semibold">{formatTZS(row.contributionPaid)} / {formatTZS(MONTHLY_DUE)}</td>
                    <td className="py-3 pr-3"><span className={'rounded-full px-2.5 py-1 text-xs font-bold ' + (status === 'Imelipwa' ? 'bg-blue-500/15 text-blue-500' : status === 'Imechelewa' ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-500')}>{status}</span></td>
                    <td className="py-3 pr-3 text-right">{row.attendanceFines.length}</td>
                    <td className="py-3 pr-3 text-right font-bold">{formatTZS(row.fineTotal)}</td>
                    <td className="py-3 pr-3 text-right font-bold text-red-400">{formatTZS(row.fineRemaining)}</td>
                    <td className="py-3">
                      {fineItemsForRow(row).length === 0 ? <span className="text-xs text-[var(--text-dim)]">Hakuna faini</span> : (
                        <details className="min-w-48">
                          <summary className="cursor-pointer text-xs font-bold text-blue-500">Angalia faini ({fineItemsForRow(row).length})</summary>
                          <div className="mt-2 space-y-2">
                            {fineItemsForRow(row).map(fine => (
                              <div key={fine.key} className="rounded-xl glass-solid p-2.5">
                                <p className="text-xs font-semibold">{fine.label}</p>
                                <p className="mt-1 text-[11px] text-[var(--text-dim)]">Faini {formatTZS(fine.amount)} · Salio {formatTZS(fine.remaining)}</p>
                                {fine.remaining > 0 ? (
                                  <button disabled={savingFineKey === fine.key} onClick={() => void recordFinePayment(fine)} className="mt-2 w-full rounded-lg bg-blue-500 px-2 py-1.5 text-xs font-bold text-white disabled:opacity-60">
                                    {savingFineKey === fine.key ? 'Inahifadhi...' : 'Rekodi faini imelipwa'}
                                  </button>
                                ) : <p className="mt-2 text-xs font-bold text-blue-500">Imelipwa</p>}
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-sm text-[var(--text-dim)]">Hakuna mwanachama hai aliyepatikana.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl glass p-4 text-sm text-[var(--text-dim)]">
        <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
        <p>Malipo ya faini yakirekodiwa yanaingia kwenye Kitabu cha Fedha kama mapato ya “Faini”. PDF huhifadhi muhtasari wa mwezi uliochagua pamoja na nafasi za saini.</p>
      </div>

      <Modal open={showContribution} onClose={() => setShowContribution(false)} title={'Rekodi Mchango — ' + monthLabel(selectedMonth)}>
        <form onSubmit={handleContributionSubmit} className="space-y-3">
          <p className="rounded-xl bg-blue-500/10 p-3 text-xs text-[var(--text-dim)]">Mchango wa mwezi: TSh 10,000. Kipindi hiki kitaandikwa kama {selectedMonth}.</p>
          <select required value={form.member_id} onChange={event => setForm({ ...form, member_id: event.target.value })} className="w-full rounded-xl glass-solid px-4 py-3 text-sm">
            <option value="">Chagua mwanachama</option>
            {members.filter(member => member.status === 'active').map(member => <option key={member.id} value={member.id}>{member.full_name} ({member.membership_no})</option>)}
          </select>
          <label className="block text-xs font-semibold text-[var(--text-dim)]">Kiasi (TSh)
            <input required min="1" type="number" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} className="mt-1 w-full rounded-xl glass-solid px-4 py-3 text-sm text-[var(--text)]" />
          </label>
          <select value={form.payment_method} onChange={event => setForm({ ...form, payment_method: event.target.value })} className="w-full rounded-xl glass-solid px-4 py-3 text-sm">
            <option value="cash">Fedha taslimu</option>
            <option value="mobile_money">Simu (Mobile Money)</option>
            <option value="bank">Uhamisho wa benki</option>
          </select>
          <textarea value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Maelezo ya ziada (si lazima)" rows={2} className="w-full rounded-xl glass-solid px-4 py-3 text-sm" />
          <button disabled={saving} type="submit" className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 py-3 text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Inahifadhi...' : 'Hifadhi Mchango'}
          </button>
        </form>
      </Modal>
    </div>
  );
}