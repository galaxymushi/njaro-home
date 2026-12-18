import { useEffect, useState, useMemo } from 'react';
import { Plus, MapPin, CalendarDays, Users, CheckSquare } from 'lucide-react';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatDateTime } from '../lib/format';

export default function Meetings() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  // Scheduling meetings, attendance and minutes are handled by the
  // Chairperson and Secretary (governance/record-keeping), not Admin.
  const canManage = ['leader', 'secretary'].includes(profile?.role || '');

  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [attendMeeting, setAttendMeeting] = useState<any>(null);
  const [minutesMeeting, setMinutesMeeting] = useState<any>(null);
  const [minutesForm, setMinutesForm] = useState({ minutes: '', decisions: '' });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', agenda: '', location: '', meeting_date: '' });
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [mt, m, a] = await Promise.all([
        fetch(`/api/meetings?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/members?group_id=${groupId}`).then(r => r.json()),
        fetch(`/api/attendance`).then(r => r.json()),
      ]);
      setMeetings(mt); setMembers(m); setAttendance(a);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId]);

  const sorted = useMemo(() => [...meetings].sort((a, b) => new Date(b.meeting_date).getTime() - new Date(a.meeting_date).getTime()), [meetings]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.meeting_date) return;
    setSaving(true);
    try {
      await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, group_id: groupId, created_by: profile?.id, status: 'scheduled' }),
      });
      setShowAdd(false);
      setForm({ title: '', agenda: '', location: '', meeting_date: '' });
      fetchAll();
    } finally { setSaving(false); }
  };

  const openAttendance = (meeting: any) => {
    const existing: Record<string, boolean> = {};
    members.forEach(m => {
      const rec = attendance.find(a => a.meeting_id === meeting.id && a.member_id === m.id);
      existing[m.id] = rec ? rec.present : true;
    });
    setLocalAttendance(existing);
    setAttendMeeting(meeting);
  };

  const saveAttendance = async () => {
    if (!attendMeeting) return;
    setSaving(true);
    try {
      const rows = members.map(m => ({
        meeting_id: attendMeeting.id,
        member_id: m.id,
        present: localAttendance[m.id] ?? true,
      }));
      for (const row of rows) {
        const existing = attendance.find(a => a.meeting_id === row.meeting_id && a.member_id === row.member_id);
        await fetch('/api/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(existing ? { ...existing, ...row } : row),
        });
      }
      setAttendMeeting(null);
      fetchAll();
    } finally { setSaving(false); }
  };

  const openMinutes = (meeting: any) => {
    setMinutesForm({ minutes: meeting.minutes || '', decisions: meeting.decisions || '' });
    setMinutesMeeting(meeting);
  };

  const saveMinutes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!minutesMeeting) return;
    setSaving(true);
    try {
      await fetch('/api/meetings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: minutesMeeting.id, ...minutesForm, status: 'completed' }),
      });
      setMinutesMeeting(null);
      fetchAll();
    } finally { setSaving(false); }
  };

  const attendanceCount = (meetingId: string) => attendance.filter(a => a.meeting_id === meetingId && a.present).length;

  if (loading) return <Loader full label="Inapakia mikutano..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Mikutano</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Kalenda, ajenda, mahudhurio na taarifa za mkutano.</p>
        </div>
        {canManage && (
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Plus className="w-4 h-4" /> Panga Mkutano
          </button>
        )}
      </div>

      <div className="grid gap-4">
        {sorted.map((m, i) => (
          <div key={m.id} className="glass rounded-3xl p-5 animate-fade-up" style={{ animationDelay: `${i*40}ms` }}>
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold">{m.title}</p>
                    <Badge status={m.status} />
                  </div>
                  <p className="text-xs text-[var(--text-dim)] mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> {m.location || 'Bado'} · {formatDateTime(m.meeting_date)}</p>
                  {m.agenda && <p className="text-xs text-[var(--text-dim)] mt-2 whitespace-pre-line">{m.agenda}</p>}
                  {m.decisions && (
                    <div className="mt-2 text-xs bg-blue-500/10 text-blue-500 rounded-lg px-3 py-2">
                      <strong>Maamuzi:</strong> {m.decisions}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs text-[var(--text-dim)] glass-solid px-3 py-2 rounded-xl">
                  <Users className="w-3.5 h-3.5" /> Waliohudhuria {attendanceCount(m.id)}
                </div>
                {canManage && (
                  <>
                    <button onClick={() => openAttendance(m)} className="px-3 py-2 rounded-xl glass-solid text-xs font-bold">Mahudhurio</button>
                    <button onClick={() => openMinutes(m)} className="px-3 py-2 rounded-xl glass-solid text-xs font-bold">Taarifa</button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
        {sorted.length === 0 && <p className="text-center py-12 text-[var(--text-dim)]">Hakuna mkutano uliopangwa.</p>}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Panga Mkutano">
        <form onSubmit={handleAdd} className="space-y-3">
          <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Kichwa cha Mkutano" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <input required type="datetime-local" value={form.meeting_date} onChange={e => setForm({ ...form, meeting_date: e.target.value })} className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Mahali" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <textarea value={form.agenda} onChange={e => setForm({ ...form, agenda: e.target.value })} placeholder="Ajenda" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={3} />
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inapanga...' : 'Panga Mkutano'}
          </button>
        </form>
      </Modal>

      <Modal open={!!attendMeeting} onClose={() => setAttendMeeting(null)} title="Weka Mahudhurio">
        {attendMeeting && (
          <div className="space-y-3">
            <div className="max-h-80 overflow-y-auto space-y-2">
              {members.map(m => (
                <label key={m.id} className="flex items-center justify-between glass-solid rounded-xl px-4 py-3 cursor-pointer">
                  <span className="text-sm font-medium">{m.full_name}</span>
                  <input type="checkbox" checked={localAttendance[m.id] ?? true} onChange={e => setLocalAttendance({ ...localAttendance, [m.id]: e.target.checked })} className="w-5 h-5 accent-blue-500" />
                </label>
              ))}
            </div>
            <button disabled={saving} onClick={saveAttendance} className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              <CheckSquare className="w-4 h-4" /> {saving ? 'Inahifadhi...' : 'Hifadhi Mahudhurio'}
            </button>
          </div>
        )}
      </Modal>

      <Modal open={!!minutesMeeting} onClose={() => setMinutesMeeting(null)} title="Taarifa na Maamuzi ya Mkutano">
        {minutesMeeting && (
          <form onSubmit={saveMinutes} className="space-y-3">
            <textarea value={minutesForm.minutes} onChange={e => setMinutesForm({ ...minutesForm, minutes: e.target.value })} placeholder="Taarifa za mkutano..." className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={4} />
            <textarea value={minutesForm.decisions} onChange={e => setMinutesForm({ ...minutesForm, decisions: e.target.value })} placeholder="Maamuzi na majukumu..." className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={3} />
            <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
              {saving ? 'Inahifadhi...' : 'Hifadhi na Kamilisha'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
