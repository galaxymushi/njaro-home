import { useEffect, useState, useRef } from 'react';
import { Save, Shield, Database, Building2, User as UserIcon, FileText, Upload, Users, Loader2, CheckCircle2 } from 'lucide-react';
import Loader from '../components/Loader';
import { useAuth } from '../contexts/AuthContext';
import { formatDateTime, formatDate, initials, roleLabel, roleColor } from '../lib/format';

const ROLE_ORDER = ['leader', 'secretary', 'treasurer', 'member', 'admin'];

export default function Settings() {
  const { profile, refreshProfile } = useAuth();
  const groupId = profile?.group_id;
  const isAdmin = profile?.role === 'admin';
  // Group configuration (identity, constitution, contribution amounts) is a
  // governance decision — only the Chairperson can change it. Admin keeps
  // access to technical system tools (backup, audit logs) further below,
  // but not to group decision-making settings.
  const isLeader = profile?.role === 'leader';

  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState<any>(null);
  const [groupDetails, setGroupDetails] = useState<any>({ registration_no: '', founded_date: '', constitution_url: '', constitution_name: '' });
  const [members, setMembers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) setProfileForm({ full_name: profile.full_name || '', phone: profile.phone || '' });
  }, [profile]);

  useEffect(() => {
    if (!groupId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [g, gd, m, logs] = await Promise.all([
          fetch(`/api/groups?id=${groupId}`).then(r => r.json()),
          fetch(`/api/group-details?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
          fetch(`/api/audit-logs?group_id=${groupId}`).then(r => r.json()),
        ]);
        setGroup(Array.isArray(g) ? g[0] : g);
        const gdRow = Array.isArray(gd) ? gd[0] : gd;
        if (gdRow) setGroupDetails({
          registration_no: gdRow.registration_no || '',
          founded_date: gdRow.founded_date ? gdRow.founded_date.slice(0, 10) : '',
          constitution_url: gdRow.constitution_url || '',
          constitution_name: gdRow.constitution_name || '',
        });
        setMembers(m);
        setAuditLogs(logs);
      } finally { setLoading(false); }
    };
    load();
  }, [groupId]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await fetch('/api/members', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: profile.id, ...profileForm }),
      });
      await refreshProfile();
    } finally { setSaving(false); }
  };

  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group) return;
    setSaving(true);
    try {
      await fetch('/api/groups', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: group.id, name: group.name, location: group.location }),
      });
      await fetch('/api/group-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group_id: groupId,
          registration_no: groupDetails.registration_no || null,
          founded_date: groupDetails.founded_date || null,
        }),
      });
      await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: groupId, actor_id: profile?.id, actor_name: profile?.full_name, action: 'Alibadilisha Taarifa za Kikundi', details: 'Taarifa za kikundi zimesasishwa' }),
      });
      setAuditLogs(prev => [{ id: crypto.randomUUID(), action: 'Alibadilisha Taarifa za Kikundi', actor_name: profile?.full_name, created_at: new Date().toISOString(), details: 'Taarifa za kikundi zimesasishwa' }, ...prev]);
    } finally { setSaving(false); }
  };

  const handleConstitutionUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !groupId) return;
    setUploadingDoc(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(',')[1];
        const res = await fetch('/api/upload-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, fileBase64: base64, contentType: file.type, groupId }),
        });
        const data = await res.json();
        setGroupDetails((prev: any) => ({ ...prev, constitution_url: data.url, constitution_name: file.name }));
      } finally { setUploadingDoc(false); }
    };
    reader.readAsDataURL(file);
  };

  const runBackup = async () => {
    if (!groupId) return;
    const [bMembers, bContributions, bLoans, bMeetings, bTransactions, bAttendance, bDividends, bAnnouncements, bNotifications] = await Promise.all([
      fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/transactions?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/attendance`).then(r => r.json()),
      fetch(`/api/dividends?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/announcements?group_id=${groupId}`).then(r => r.json()),
      fetch(`/api/notifications?group_id=${groupId}`).then(r => r.json()),
    ]);
    const backup = {
      exported_at: new Date().toISOString(),
      group_id: groupId,
      members: bMembers,
      contributions: bContributions,
      loans: bLoans,
      meetings: bMeetings,
      transactions: bTransactions,
      attendance: bAttendance,
      dividends: bDividends,
      announcements: bAnnouncements,
      notifications: bNotifications,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `njaro-home-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await fetch('/api/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ group_id: groupId, actor_id: profile?.id, actor_name: profile?.full_name, action: 'Hifadhi ya Mfumo', details: 'Hifadhi ya mkono imepakuliwa (JSON)' }),
    });
    setAuditLogs(prev => [{ id: crypto.randomUUID(), action: 'Hifadhi ya Mfumo', actor_name: profile?.full_name, created_at: new Date().toISOString(), details: 'Hifadhi ya mkono imepakuliwa (JSON)' }, ...prev]);
    alert('Hifadhi imekamilika kwa mafanikio!');
  };

  const membersByRole = (role: string) => members.filter(m => m.role === role);

  if (loading) return <Loader full label="Inapakia mipangilio..." />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold">Mipangilio</h1>
        <p className="text-[var(--text-dim)] text-sm mt-1">Simamia wasifu wako, taarifa za kikundi na majukumu.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass rounded-3xl p-5 animate-fade-up">
          <h3 className="font-display font-bold mb-4 flex items-center gap-2"><UserIcon className="w-4 h-4" /> Wasifu Wangu</h3>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              {initials(profile?.full_name || '?')}
            </div>
            <div>
              <p className="font-bold">{profile?.full_name}</p>
              <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${roleColor(profile?.role || 'member')}`}>{roleLabel(profile?.role || 'member', 'sw')}</span>
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-3">
            <input value={profileForm.full_name} onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })} placeholder="Jina Kamili" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={profileForm.phone} onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Simu" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              <Save className="w-4 h-4" /> {saving ? 'Inahifadhi...' : 'Hifadhi Wasifu'}
            </button>
          </form>
        </div>

        {isLeader && group && (
          <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'80ms'}}>
            <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Building2 className="w-4 h-4" /> Taarifa za Kikundi</h3>
            <form onSubmit={saveGroup} className="space-y-3">
              <input value={group.name || ''} onChange={e => setGroup({ ...group, name: e.target.value })} placeholder="Jina la Kikundi" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              <input value={groupDetails.registration_no} onChange={e => setGroupDetails({ ...groupDetails, registration_no: e.target.value })} placeholder="Namba ya Usajili (kama ipo)" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-[var(--text-dim)] uppercase font-semibold ml-1">Tarehe ya Kuanzishwa</label>
                  <input type="date" value={groupDetails.founded_date} onChange={e => setGroupDetails({ ...groupDetails, founded_date: e.target.value })} className="w-full mt-1 px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--text-dim)] uppercase font-semibold ml-1">Mahali Kilipo</label>
                  <input value={group.location || ''} onChange={e => setGroup({ ...group, location: e.target.value })} placeholder="Mahali" className="w-full mt-1 px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[var(--text-dim)] uppercase font-semibold ml-1">Katiba (PDF)</label>
                <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleConstitutionUpload} />
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingDoc} className="w-full mt-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl glass-solid text-sm font-semibold disabled:opacity-60">
                  {uploadingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : (groupDetails.constitution_url ? <CheckCircle2 className="w-4 h-4 text-blue-500" /> : <Upload className="w-4 h-4" />)}
                  {uploadingDoc ? 'Inapakia...' : (groupDetails.constitution_name || 'Pakia Katiba ya Kikundi (PDF)')}
                </button>
                {groupDetails.constitution_url && (
                  <a href={groupDetails.constitution_url} target="_blank" rel="noreferrer" className="text-xs text-blue-500 font-semibold mt-1 inline-flex items-center gap-1"><FileText className="w-3 h-3" /> Fungua Katiba Iliyopakiwa</a>
                )}
              </div>

              <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
                {saving ? 'Inahifadhi...' : 'Hifadhi Taarifa za Kikundi'}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="glass rounded-3xl p-5 animate-fade-up">
        <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Users className="w-4 h-4" /> Majukumu (Roles)</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ROLE_ORDER.filter(r => r !== 'admin' || isAdmin).map(role => (
            <div key={role} className="glass-solid rounded-2xl p-3">
              <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase mb-2 ${roleColor(role)}`}>{roleLabel(role, 'sw')}</span>
              <div className="space-y-1">
                {membersByRole(role).map(m => (
                  <p key={m.id} className="text-xs font-semibold truncate">{m.full_name}</p>
                ))}
                {membersByRole(role).length === 0 && <p className="text-xs text-[var(--text-dim)]">Hakuna aliyewekwa</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isAdmin && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-3xl p-5 animate-fade-up">
            <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Database className="w-4 h-4" /> Hifadhi ya Data (Backup)</h3>
            <p className="text-sm text-[var(--text-dim)] mb-4">Anzisha hifadhi kamili ya data kwa mkono.</p>
            <button onClick={runBackup} className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm">Fanya Hifadhi Sasa</button>
          </div>

          <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'80ms'}}>
            <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Shield className="w-4 h-4" /> Kumbukumbu za Ukaguzi</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {auditLogs.map(l => (
                <div key={l.id} className="glass-solid rounded-xl p-3 text-xs">
                  <p className="font-bold">{l.action}</p>
                  <p className="text-[var(--text-dim)]">{l.details}</p>
                  <p className="text-[10px] text-[var(--text-dim)] mt-1">{l.actor_name} · {formatDateTime(l.created_at)}</p>
                </div>
              ))}
              {auditLogs.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-6">Hakuna kumbukumbu za ukaguzi bado.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
