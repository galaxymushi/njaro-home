import { useEffect, useState, useMemo, useRef } from 'react';
import { Search, Plus, Phone, QrCode, Trash2, Edit2, UserCircle, Camera, CalendarDays, MapPin, Loader2, Users as UsersIcon } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, initials, roleLabel, roleColor, formatTZS, genderLabel } from '../lib/format';

const ROLES = ['member', 'secretary', 'treasurer', 'leader', 'admin'];

const emptyForm = {
  full_name: '', phone: '', role: 'member', status: 'active',
  gender: '', date_of_birth: '', village: '',
};

export default function Members() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  // Member registration/edit/removal is a group governance task handled by
  // the Chairperson and Secretary. Admin has technical system access only.
  const canManage = ['leader', 'secretary'].includes(profile?.role || '');

  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<any[]>([]);
  const [extras, setExtras] = useState<any[]>([]);
  const [contributions, setContributions] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [showQR, setShowQR] = useState<any>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingPhoto, setPendingPhoto] = useState<{ base64: string; name: string; type: string; preview: string } | null>(null);

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [m, ex, c, l, a, mt] = await Promise.all([
        fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/member-extra`).then(r => r.json()),
        fetch(`/api/contributions?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/loans?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/attendance`).then(r => r.json()),
        fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
      ]);
      setMembers(m); setExtras(ex); setContributions(c); setLoans(l); setAttendance(a); setMeetings(mt);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId]);

  const extraOf = (id: string) => extras.find(e => e.member_id === id);

  const filtered = useMemo(() => members.filter(m => {
    const matchesSearch = m.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.membership_no?.toLowerCase().includes(search.toLowerCase()) ||
      m.phone?.includes(search);
    const matchesRole = roleFilter === 'all' || m.role === roleFilter;
    return matchesSearch && matchesRole;
  }), [members, search, roleFilter]);

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setPendingPhoto(null);
  };

  const openAdd = () => { resetForm(); setShowAdd(true); };

  const openEdit = (m: any) => {
    const ex = extraOf(m.id);
    setForm({
      full_name: m.full_name || '', phone: m.phone || '', role: m.role || 'member', status: m.status || 'active',
      gender: ex?.gender || '', date_of_birth: ex?.date_of_birth ? ex.date_of_birth.slice(0, 10) : '', village: ex?.village || '',
    });
    setEditingId(m.id);
    setPendingPhoto(null);
    setSelected(null);
    setShowAdd(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      setPendingPhoto({ base64, name: file.name, type: file.type, preview: result });
    };
    reader.readAsDataURL(file);
  };

  const uploadPhotoIfPending = async (memberId: string) => {
    if (!pendingPhoto) return;
    setUploadingPhoto(true);
    try {
      await fetch('/api/upload-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: pendingPhoto.name, fileBase64: pendingPhoto.base64, contentType: pendingPhoto.type, memberId }),
      });
    } finally { setUploadingPhoto(false); }
  };

  const saveExtra = async (memberId: string) => {
    await fetch('/api/member-extra', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        member_id: memberId,
        gender: form.gender || null,
        date_of_birth: form.date_of_birth || null,
        village: form.village || null,
      }),
    });
  };

  const nextMembershipNo = () => {
    const highest = members.reduce((max, m) => {
      const match = String(m.membership_no || '').match(/(\d+)\s*$/);
      const n = match ? Number(match[1]) : 0;
      return n > max ? n : max;
    }, 0);
    return `NJH-${String(highest + 1).padStart(4, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name) return;
    setSaving(true);
    try {
      const { gender, date_of_birth, village, ...memberFields } = form;
      if (editingId) {
        await fetch('/api/members', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingId, ...memberFields }),
        });
        await saveExtra(editingId);
        await uploadPhotoIfPending(editingId);
      } else {
        const newId = crypto.randomUUID();
        await fetch('/api/members', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: newId,
            group_id: groupId,
            ...memberFields,
            membership_no: nextMembershipNo(),
          }),
        });
        await saveExtra(newId);
        await uploadPhotoIfPending(newId);
      }
      setShowAdd(false);
      resetForm();
      fetchAll();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Una uhakika unataka kumtoa mwanachama huyu?')) return;
    await fetch('/api/members', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setSelected(null);
    fetchAll();
  };

  const memberContributions = (id: string) => contributions.filter(c => c.member_id === id).sort((a, b) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime());
  const memberLoans = (id: string) => loans.filter(l => l.member_id === id);
  const memberAttendance = (id: string) => attendance.filter(a => a.member_id === id);
  const meetingTitle = (id: string) => meetings.find(m => m.id === id)?.title || 'Mkutano';

  if (loading) return <Loader full label="Inapakia wanachama..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Wanachama</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Waliosajiliwa {members.length} · Wanaotumika {members.filter(m => m.status==='active').length}</p>
        </div>
        {canManage && (
          <button onClick={openAdd} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Sajili Mwanachama
          </button>
        )}
      </div>

      <div className="glass rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 animate-fade-up">
        <div className="flex items-center gap-3 flex-1">
          <Search className="w-4.5 h-4.5 text-[var(--text-dim)] ml-2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tafuta kwa jina, simu au namba ya uanachama..." className="flex-1 bg-transparent outline-none text-sm py-1" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl glass-solid text-xs font-semibold outline-none">
          <option value="all">Wadhifa Wote</option>
          {ROLES.map(r => <option key={r} value={r}>{roleLabel(r, 'sw')}</option>)}
        </select>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m, i) => {
          const total = memberContributions(m.id).reduce((s, c) => s + Number(c.amount), 0);
          const activeLoan = memberLoans(m.id).find(l => l.status === 'active' || l.status === 'overdue');
          return (
            <div key={m.id} className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shrink-0 overflow-hidden">
                    {m.photo_url ? <img src={m.photo_url} className="w-full h-full object-cover" /> : initials(m.full_name)}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{m.full_name}</p>
                    <p className="text-xs text-[var(--text-dim)]">{m.membership_no}</p>
                  </div>
                </div>
                <button onClick={() => setShowQR(m)} className="p-2 rounded-xl glass-solid"><QrCode className="w-4 h-4" /></button>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className={`text-[10px] px-2 py-1 rounded-full border font-bold uppercase ${roleColor(m.role)}`}>{roleLabel(m.role, 'sw')}</span>
                <Badge status={m.status} />
              </div>
              <div className="space-y-1.5 text-xs text-[var(--text-dim)] mb-4">
                {m.phone && <p className="flex items-center gap-1.5"><Phone className="w-3 h-3" /> {m.phone}</p>}
                {extraOf(m.id)?.village && <p className="flex items-center gap-1.5"><MapPin className="w-3 h-3" /> {extraOf(m.id)?.village}</p>}
                <p className="flex items-center gap-1.5"><CalendarDays className="w-3 h-3" /> Alijiunga {formatDate(m.joined_at)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="glass-solid rounded-xl p-2.5">
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Jumla ya Akiba</p>
                  <p className="font-bold text-sm text-blue-500">{formatTZS(total)}</p>
                </div>
                <div className="glass-solid rounded-xl p-2.5">
                  <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Mkopo Hai</p>
                  <p className="font-bold text-sm text-sky-500">{activeLoan ? formatTZS(Number(activeLoan.total_repayable) - Number(activeLoan.amount_repaid)) : '—'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelected(m)} className="flex-1 py-2 rounded-xl glass-solid text-xs font-semibold flex items-center justify-center gap-1">
                  <UserCircle className="w-3.5 h-3.5" /> Wasifu Kamili
                </button>
                {canManage && (
                  <>
                    <button onClick={() => openEdit(m)} className="p-2 rounded-xl glass-solid text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDelete(m.id)} className="p-2 rounded-xl glass-solid text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="col-span-full text-center py-12 text-[var(--text-dim)]">Hakuna mwanachama aliyepatikana.</p>}
      </div>

      {/* Add / Edit Modal - only fields that matter for running the group */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); resetForm(); }} title={editingId ? 'Hariri Taarifa za Mwanachama' : 'Sajili Mwanachama Mpya'} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl overflow-hidden shrink-0">
              {pendingPhoto ? <img src={pendingPhoto.preview} className="w-full h-full object-cover" /> : (form.full_name ? initials(form.full_name) : <UserCircle className="w-8 h-8" />)}
            </div>
            <div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 rounded-xl glass-solid text-xs font-bold">
                <Camera className="w-3.5 h-3.5" /> {pendingPhoto ? 'Badilisha Picha' : 'Pakia Picha (si lazima)'}
              </button>
            </div>
          </div>

          {editingId && (
            <div className="text-xs text-[var(--text-dim)] glass-solid rounded-xl px-3 py-2">
              Namba ya Uanachama: <span className="font-bold text-[var(--text)]">{members.find(m => m.id === editingId)?.membership_no}</span> (imezalishwa kiotomatiki)
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <input required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Jina Kamili" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Namba ya Simu" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Jinsia</option>
              <option value="male">Mwanaume</option>
              <option value="female">Mwanamke</option>
            </select>
            <input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} placeholder="Tarehe ya Kuzaliwa" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <input value={form.village} onChange={e => setForm({ ...form, village: e.target.value })} placeholder="Kijiji/Mtaa" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <div className="grid sm:grid-cols-2 gap-3">
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              {ROLES.map(r => <option key={r} value={r}>{roleLabel(r, 'sw')}</option>)}
            </select>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="active">Active (Anatumika)</option>
              <option value="inactive">Inactive (Hatumiki)</option>
            </select>
          </div>
          <button disabled={saving || uploadingPhoto} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60 flex items-center justify-center gap-2">
            {(saving || uploadingPhoto) && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving || uploadingPhoto ? 'Inahifadhi...' : (editingId ? 'Hifadhi Mabadiliko' : 'Sajili Mwanachama')}
          </button>
        </form>
      </Modal>

      <Modal open={!!showQR} onClose={() => setShowQR(null)} title="Msimbo wa QR wa Mwanachama">
        {showQR && (
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-white rounded-2xl">
              <QRCodeCanvas value={JSON.stringify({ id: showQR.id, name: showQR.full_name, membership_no: showQR.membership_no })} size={200} />
            </div>
            <div className="text-center">
              <p className="font-bold">{showQR.full_name}</p>
              <p className="text-sm text-[var(--text-dim)]">{showQR.membership_no}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Full Profile Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Wasifu Kamili wa Mwanachama" wide>
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl overflow-hidden shrink-0">
                {selected.photo_url ? <img src={selected.photo_url} className="w-full h-full object-cover" /> : initials(selected.full_name)}
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg">{selected.full_name}</p>
                <p className="text-sm text-[var(--text-dim)]">{selected.membership_no}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className={`text-[10px] px-2 py-1 rounded-full border font-bold uppercase ${roleColor(selected.role)}`}>{roleLabel(selected.role, 'sw')}</span>
                  <Badge status={selected.status} />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowQR(selected)} className="p-2.5 rounded-xl glass-solid"><QrCode className="w-4 h-4" /></button>
                {canManage && <button onClick={() => openEdit(selected)} className="p-2.5 rounded-xl glass-solid text-blue-500"><Edit2 className="w-4 h-4" /></button>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="glass-solid rounded-xl p-3 flex items-start gap-2"><Phone className="w-4 h-4 text-blue-500 mt-0.5" /><div><p className="text-xs text-[var(--text-dim)]">Simu</p><p className="font-semibold">{selected.phone || '—'}</p></div></div>
              <div className="glass-solid rounded-xl p-3 flex items-start gap-2"><UsersIcon className="w-4 h-4 text-blue-500 mt-0.5" /><div><p className="text-xs text-[var(--text-dim)]">Jinsia</p><p className="font-semibold">{genderLabel(extraOf(selected.id)?.gender)}</p></div></div>
              <div className="glass-solid rounded-xl p-3 flex items-start gap-2"><CalendarDays className="w-4 h-4 text-blue-500 mt-0.5" /><div><p className="text-xs text-[var(--text-dim)]">Tarehe ya Kuzaliwa</p><p className="font-semibold">{extraOf(selected.id)?.date_of_birth ? formatDate(extraOf(selected.id)?.date_of_birth) : '—'}</p></div></div>
              <div className="glass-solid rounded-xl p-3 flex items-start gap-2"><MapPin className="w-4 h-4 text-blue-500 mt-0.5" /><div><p className="text-xs text-[var(--text-dim)]">Kijiji/Mtaa</p><p className="font-semibold">{extraOf(selected.id)?.village || '—'}</p></div></div>
              <div className="glass-solid rounded-xl p-3 flex items-start gap-2"><CalendarDays className="w-4 h-4 text-blue-500 mt-0.5" /><div><p className="text-xs text-[var(--text-dim)]">Tarehe ya Kujiunga</p><p className="font-semibold">{formatDate(selected.joined_at)}</p></div></div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="glass-solid rounded-2xl p-3 text-center">
                <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Jumla ya Akiba</p>
                <p className="font-bold text-blue-500 text-lg">{formatTZS(memberContributions(selected.id).reduce((s, c) => s + Number(c.amount), 0))}</p>
              </div>
              <div className="glass-solid rounded-2xl p-3 text-center">
                <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Mikopo Yote</p>
                <p className="font-bold text-lg">{memberLoans(selected.id).length}</p>
              </div>
              <div className="glass-solid rounded-2xl p-3 text-center">
                <p className="text-[10px] text-[var(--text-dim)] uppercase font-semibold">Mahudhurio</p>
                <p className="font-bold text-lg">{memberAttendance(selected.id).filter(a => a.present).length}/{memberAttendance(selected.id).length}</p>
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-2">Historia ya Michango</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {memberContributions(selected.id).map(c => (
                  <div key={c.id} className="flex justify-between text-xs glass-solid rounded-lg px-3 py-2">
                    <span className="capitalize">{c.fund_type} · {c.period_label || formatDate(c.paid_at)}</span>
                    <span className="font-semibold text-blue-500">{formatTZS(c.amount)}</span>
                  </div>
                ))}
                {memberContributions(selected.id).length === 0 && <p className="text-xs text-[var(--text-dim)]">Hakuna mchango uliorekodiwa.</p>}
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-2">Historia ya Mikopo</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {memberLoans(selected.id).map(l => (
                  <div key={l.id} className="flex justify-between items-center text-xs glass-solid rounded-lg px-3 py-2">
                    <span>{l.purpose}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{formatTZS(l.amount)}</span>
                      <Badge status={l.status} />
                    </div>
                  </div>
                ))}
                {memberLoans(selected.id).length === 0 && <p className="text-xs text-[var(--text-dim)]">Hakuna mkopo uliorekodiwa.</p>}
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-2">Historia ya Mahudhurio</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {memberAttendance(selected.id).map(a => (
                  <div key={a.id} className="flex justify-between items-center text-xs glass-solid rounded-lg px-3 py-2">
                    <span>{meetingTitle(a.meeting_id)}</span>
                    <Badge status={a.present ? 'present' : 'absent'} />
                  </div>
                ))}
                {memberAttendance(selected.id).length === 0 && <p className="text-xs text-[var(--text-dim)]">Hakuna rekodi ya mahudhurio.</p>}
              </div>
            </div>

            {canManage && (
              <button onClick={() => handleDelete(selected.id)} className="w-full py-2.5 rounded-xl bg-red-500/15 text-red-400 font-bold text-xs flex items-center justify-center gap-2">
                <Trash2 className="w-3.5 h-3.5" /> Mtoa Mwanachama Huyu
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
