import { useEffect, useRef, useState } from 'react';
import { QrCode, Camera, X, User as UserIcon, Phone, Briefcase } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useAuth } from '../contexts/AuthContext';
import { formatTZS, formatDate, initials, roleLabel, roleColor } from '../lib/format';
import Badge from '../components/Badge';

export default function Scan() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [contributions, setContributions] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionId = 'qr-reader-region';

  useEffect(() => {
    if (!groupId) return;
    Promise.all([
      fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
    ]).then(([m, c, l]) => { setMembers(m); setContributions(c); setLoans(l); });
  }, [groupId]);

  const startScan = async () => {
    setError('');
    setResult(null);
    setScanning(true);
    try {
      const scanner = new Html5Qrcode(regionId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          handleDecoded(decodedText);
        },
        () => {}
      );
    } catch (e: any) {
      setError('Ufikiaji wa kamera umekataliwa au haupatikani. Unaweza kutafuta kwa mkono chini.');
      setScanning(false);
    }
  };

  const stopScan = async () => {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); scannerRef.current.clear(); } catch {}
    }
    setScanning(false);
  };

  const handleDecoded = (text: string) => {
    try {
      const data = JSON.parse(text);
      const member = members.find(m => m.id === data.id || m.membership_no === data.membership_no);
      if (member) {
        setResult(member);
        stopScan();
      } else {
        setError('Mwanachama hakupatikana kwenye kikundi hiki.');
      }
    } catch {
      setError('Msimbo wa QR si sahihi.');
    }
  };

  const [manualSearch, setManualSearch] = useState('');
  const filteredManual = members.filter(m => m.full_name.toLowerCase().includes(manualSearch.toLowerCase()) || m.membership_no.toLowerCase().includes(manualSearch.toLowerCase()));

  const memberContributions = (id: string) => contributions.filter(c => c.member_id === id);
  const memberLoans = (id: string) => loans.filter(l => l.member_id === id);

  useEffect(() => () => { stopScan(); }, []);

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold">Skana ya QR</h1>
        <p className="text-[var(--text-dim)] text-sm mt-1">Skani msimbo wa QR wa mwanachama ili kuona akiba na hali ya mkopo mara moja.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass rounded-3xl p-5 animate-fade-up">
          <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Camera className="w-4 h-4" /> Skani Msimbo wa QR</h3>
          <div id={regionId} className="rounded-2xl overflow-hidden bg-black/20 min-h-[260px] flex items-center justify-center">
            {!scanning && <QrCode className="w-16 h-16 text-[var(--text-dim)] opacity-30" />}
          </div>
          {error && <p className="text-xs text-red-400 mt-3">{error}</p>}
          <div className="mt-4 flex gap-2">
            {!scanning ? (
              <button onClick={startScan} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm">Anza Kuskani</button>
            ) : (
              <button onClick={stopScan} className="flex-1 py-3 rounded-xl bg-red-500/15 text-red-400 font-bold text-sm flex items-center justify-center gap-2"><X className="w-4 h-4" /> Simamisha Kuskani</button>
            )}
          </div>

          <div className="mt-6">
            <p className="text-xs font-semibold text-[var(--text-dim)] mb-2">Au tafuta kwa mkono:</p>
            <input value={manualSearch} onChange={e => setManualSearch(e.target.value)} placeholder="Tafuta jina la mwanachama au namba..." className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            {manualSearch && (
              <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                {filteredManual.slice(0, 5).map(m => (
                  <button key={m.id} onClick={() => { setResult(m); setManualSearch(''); }} className="w-full text-left px-3 py-2 rounded-lg glass-solid text-sm hover:bg-blue-500/10">
                    {m.full_name} · {m.membership_no}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'80ms'}}>
          <h3 className="font-display font-bold mb-4">Taarifa za Mwanachama</h3>
          {!result && <p className="text-sm text-[var(--text-dim)] text-center py-12">Skani au tafuta mwanachama ili kuona taarifa zake hapa.</p>}
          {result && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
                  {initials(result.full_name)}
                </div>
                <div>
                  <p className="font-bold">{result.full_name}</p>
                  <p className="text-xs text-[var(--text-dim)]">{result.membership_no}</p>
                  <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${roleColor(result.role)}`}>{roleLabel(result.role, 'sw')}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {result.phone && <div className="glass-solid rounded-xl p-2.5 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {result.phone}</div>}
                {result.occupation && <div className="glass-solid rounded-xl p-2.5 flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" /> {result.occupation}</div>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="glass-solid rounded-2xl p-3">
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Jumla ya Akiba</p>
                  <p className="font-bold text-blue-500">{formatTZS(memberContributions(result.id).reduce((s, c) => s + Number(c.amount), 0))}</p>
                </div>
                <div className="glass-solid rounded-2xl p-3">
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Hali ya Mkopo</p>
                  {(() => {
                    const l = memberLoans(result.id).find(x => ['active','overdue'].includes(x.status));
                    return l ? <Badge status={l.status} /> : <p className="text-xs text-[var(--text-dim)]">Hakuna mkopo hai</p>;
                  })()}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold mb-2">Malipo ya Hivi Karibuni</p>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {memberContributions(result.id).slice(0, 5).map(c => (
                    <div key={c.id} className="flex justify-between text-xs glass-solid rounded-lg px-3 py-1.5">
                      <span className="capitalize">{c.fund_type}</span>
                      <span className="font-semibold text-blue-500">{formatTZS(c.amount)}</span>
                    </div>
                  ))}
                  {memberContributions(result.id).length === 0 && <p className="text-xs text-[var(--text-dim)]">Hakuna malipo yaliyorekodiwa.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
