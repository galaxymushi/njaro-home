import { useEffect, useState, useMemo } from 'react';
import { FileText, FileSpreadsheet, Printer, Users, PiggyBank, HandCoins, CalendarDays, Wallet, ArrowDownRight, ArrowUpRight, Scale } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Loader from '../components/Loader';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate } from '../lib/format';

type ReportType = 'members' | 'savings' | 'loans' | 'attendance' | 'cashbook';

const REPORTS: { key: ReportType; label: string; icon: any; desc: string }[] = [
  { key: 'members', label: 'Ripoti ya Wanachama', icon: Users, desc: 'Orodha kamili ya wanachama waliosajiliwa na hali zao.' },
  { key: 'savings', label: 'Ripoti ya Akiba', icon: PiggyBank, desc: 'Rekodi zote za michango katika mifuko yote.' },
  { key: 'loans', label: 'Ripoti ya Mikopo', icon: HandCoins, desc: 'Maombi ya mikopo, hali na maendeleo ya marejesho.' },
  { key: 'attendance', label: 'Ripoti ya Mahudhurio', icon: CalendarDays, desc: 'Rekodi za mahudhurio ya mikutano kwa wanachama wote.' },
  { key: 'cashbook', label: 'Kitabu cha Fedha / Taarifa ya Mapato', icon: Wallet, desc: 'Miamala ya mapato na matumizi na salio linaloendelea.' },
];

export default function Reports() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({ members: [], contributions: [], loans: [], meetings: [], attendance: [], transactions: [] });

  useEffect(() => {
    if (!groupId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [members, contributions, loans, meetings, attendance, transactions] = await Promise.all([
          fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/attendance`).then(r => r.json()),
          fetch(`/api/transactions?group_id=${groupId}`).then(r => r.json()),
        ]);
        setData({ members, contributions, loans, meetings, attendance, transactions });
      } finally { setLoading(false); }
    };
    load();
  }, [groupId]);

  const memberName = (id: string) => data.members.find((m: any) => m.id === id)?.full_name || 'Haijulikani';
  const meetingTitle = (id: string) => data.meetings.find((m: any) => m.id === id)?.title || 'Haijulikani';

  const summary = useMemo(() => {
    const income = data.transactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
    const expense = data.transactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
    const owedLoans = data.loans.filter((l: any) => ['active', 'overdue'].includes(l.status)).reduce((s: number, l: any) => s + (Number(l.total_repayable) - Number(l.amount_repaid)), 0);
    const activeMembers = data.members.filter((m: any) => m.status === 'active').length;
    return { income, expense, balance: income - expense, owedLoans, activeMembers };
  }, [data]);

  const getRows = (key: ReportType): { headers: string[]; rows: any[][] } => {
    switch (key) {
      case 'members':
        return {
          headers: ['Namba ya Uanachama', 'Jina Kamili', 'Simu', 'Wadhifa', 'Hali ya Uanachama', 'Tarehe ya Kujiunga'],
          rows: data.members.map((m: any) => [m.membership_no, m.full_name, m.phone || '-', m.role, m.status, formatDate(m.joined_at)]),
        };
      case 'savings':
        return {
          headers: ['Mwanachama', 'Aina ya Mfuko', 'Kipindi', 'Kiasi (TZS)', 'Njia', 'Tarehe'],
          rows: data.contributions.map((c: any) => [memberName(c.member_id), c.fund_type, c.period_label || '-', Number(c.amount).toLocaleString(), c.payment_method, formatDate(c.paid_at)]),
        };
      case 'loans':
        return {
          headers: ['Mwanachama', 'Kiasi (TZS)', 'Riba %', 'Jumla ya Kurejesha', 'Kimerejeshwa', 'Hali', 'Tarehe ya Ombi'],
          rows: data.loans.map((l: any) => [memberName(l.member_id), Number(l.amount).toLocaleString(), l.interest_rate, Number(l.total_repayable).toLocaleString(), Number(l.amount_repaid).toLocaleString(), l.status, formatDate(l.applied_at)]),
        };
      case 'attendance':
        return {
          headers: ['Mkutano', 'Mwanachama', 'Alihudhuria', 'Sababu'],
          rows: data.attendance.map((a: any) => [meetingTitle(a.meeting_id), memberName(a.member_id), a.present ? 'Ndiyo' : 'Hapana', a.excuse || '-']),
        };
      case 'cashbook':
        return {
          headers: ['Namba ya Risiti', 'Aina', 'Kundi', 'Maelezo', 'Kiasi (TZS)', 'Tarehe'],
          rows: data.transactions.map((t: any) => [t.receipt_no, t.type, t.category, t.description || '-', Number(t.amount).toLocaleString(), formatDate(t.occurred_at)]),
        };
    }
  };

  const exportPDF = (key: ReportType, label: string) => {
    const { headers, rows } = getRows(key);
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.setTextColor(20, 86, 201);
    doc.text('Njaro Home VICOBA', 14, 18);
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(label, 14, 26);
    doc.setFontSize(9);
    doc.text(`Imetengenezwa: ${new Date().toLocaleString()}`, 14, 32);
    autoTable(doc, { head: [headers], body: rows, startY: 38, headStyles: { fillColor: [20, 86, 201] }, styles: { fontSize: 8 } });
    doc.save(`${key}-report.pdf`);
  };

  const exportExcel = (key: ReportType, label: string) => {
    const { headers, rows } = getRows(key);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, label.slice(0, 31));
    XLSX.writeFile(wb, `${key}-report.xlsx`);
  };

  const printReport = (key: ReportType, label: string) => {
    const { headers, rows } = getRows(key);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html><head><title>${label}</title>
      <style>
        body{font-family:sans-serif;padding:24px;color:#0a1a33}
        h1{color:#1456c9;margin-bottom:4px}
        table{width:100%;border-collapse:collapse;margin-top:16px}
        th,td{border:1px solid #ccc;padding:8px;text-align:left;font-size:12px}
        th{background:#1456c9;color:white}
      </style></head><body>
      <h1>Njaro Home VICOBA</h1>
      <p>${label} · Imetengenezwa ${new Date().toLocaleString()}</p>
      <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  if (loading) return <Loader full label="Inaandaa ripoti..." />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold">Ripoti</h1>
        <p className="text-[var(--text-dim)] text-sm mt-1">Muhtasari wa fedha na ripoti za kupakua.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass rounded-3xl p-4 animate-fade-up">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center mb-2"><ArrowDownRight className="w-4 h-4 text-blue-500" /></div>
          <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Fedha Zilizoingia</p>
          <p className="text-base font-display font-extrabold">{formatTZS(summary.income)}</p>
        </div>
        <div className="glass rounded-3xl p-4 animate-fade-up" style={{animationDelay:'40ms'}}>
          <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center mb-2"><ArrowUpRight className="w-4 h-4 text-red-400" /></div>
          <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Fedha Zilizotoka</p>
          <p className="text-base font-display font-extrabold">{formatTZS(summary.expense)}</p>
        </div>
        <div className="glass rounded-3xl p-4 animate-fade-up" style={{animationDelay:'80ms'}}>
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 flex items-center justify-center mb-2"><Scale className="w-4 h-4 text-sky-500" /></div>
          <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Salio</p>
          <p className="text-base font-display font-extrabold">{formatTZS(summary.balance)}</p>
        </div>
        <div className="glass rounded-3xl p-4 animate-fade-up" style={{animationDelay:'120ms'}}>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center mb-2"><HandCoins className="w-4 h-4 text-indigo-400" /></div>
          <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Mikopo Inayodaiwa</p>
          <p className="text-base font-display font-extrabold">{formatTZS(summary.owedLoans)}</p>
        </div>
        <div className="glass rounded-3xl p-4 animate-fade-up" style={{animationDelay:'160ms'}}>
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center mb-2"><Users className="w-4 h-4 text-blue-500" /></div>
          <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Wanachama Hai</p>
          <p className="text-base font-display font-extrabold">{summary.activeMembers}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {REPORTS.map((r, i) => (
          <div key={r.key} className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: `${i*50}ms` }}>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-blue-500/15 flex items-center justify-center shrink-0">
                <r.icon className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="font-bold">{r.label}</p>
                <p className="text-xs text-[var(--text-dim)] mt-0.5">{r.desc}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => exportPDF(r.key, r.label)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl glass-solid text-xs font-bold">
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button onClick={() => exportExcel(r.key, r.label)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl glass-solid text-xs font-bold">
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button onClick={() => printReport(r.key, r.label)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl glass-solid text-xs font-bold">
                <Printer className="w-3.5 h-3.5" /> Chapisha
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
