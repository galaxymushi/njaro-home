import { useEffect, useState } from 'react';
import { Plus, Bell, Megaphone, MessageSquare, Mail, Smartphone } from 'lucide-react';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import { formatDateTime } from '../lib/format';

const CHANNEL_ICONS: Record<string, any> = { sms: MessageSquare, whatsapp: Smartphone, email: Mail, push: Bell };

export default function Notifications() {
  const { profile } = useAuth();
  const groupId = profile?.group_id;
  const canBroadcast = ['leader', 'secretary'].includes(profile?.role || '');

  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', channels: ['push'] as string[] });

  const fetchAll = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [n, a] = await Promise.all([
        fetch(`/api/notifications?member_id=${profile?.id}`).then(r => r.json()),
        fetch(`/api/announcements?group_id=${groupId}`).then(r => r.json()),
      ]);
      setNotifications(n); setAnnouncements(a);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [groupId, profile]);

  const markRead = async (id: string) => {
    await fetch('/api/notifications', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, read: true }) });
    fetchAll();
  };

  const toggleChannel = (c: string) => {
    setForm(f => ({ ...f, channels: f.channels.includes(c) ? f.channels.filter(x => x !== c) : [...f.channels, c] }));
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.message) return;
    setSaving(true);
    try {
      await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, group_id: groupId, created_by: profile?.id }),
      });
      setShowAdd(false);
      setForm({ title: '', message: '', channels: ['push'] });
      fetchAll();
    } finally { setSaving(false); }
  };

  if (loading) return <Loader full label="Inapakia arifa..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold">Arifa</h1>
          <p className="text-[var(--text-dim)] text-sm mt-1">Vikumbusho na matangazo ya kikundi.</p>
        </div>
        {canBroadcast && (
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30">
            <Megaphone className="w-4 h-4" /> Tangazo Jipya
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass rounded-3xl p-5 animate-fade-up">
          <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Bell className="w-4 h-4" /> Arifa Zangu</h3>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {notifications.map(n => {
              const Icon = CHANNEL_ICONS[n.channel] || Bell;
              return (
                <button type="button" key={n.id} onClick={() => !n.read && markRead(n.id)} className={`w-full text-left glass-solid rounded-2xl p-3.5 cursor-pointer ${!n.read ? 'border-l-4 border-blue-500' : 'opacity-70'}`}>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-blue-500" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{n.title}</p>
                      <p className="text-xs text-[var(--text-dim)] mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-[var(--text-dim)] mt-1">{formatDateTime(n.created_at)} · kupitia {n.channel}</p>
                    </div>
                  </div>
                </button>
              );
            })}
            {notifications.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-8">Hakuna arifa bado.</p>}
          </div>
        </div>

        <div className="glass rounded-3xl p-5 animate-fade-up" style={{animationDelay:'80ms'}}>
          <h3 className="font-display font-bold mb-4 flex items-center gap-2"><Megaphone className="w-4 h-4" /> Matangazo ya Kikundi</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {announcements.map(a => (
              <div key={a.id} className="glass-solid rounded-2xl p-4">
                <p className="font-bold text-sm">{a.title}</p>
                <p className="text-xs text-[var(--text-dim)] mt-1">{a.message}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {(a.channels || []).map((c: string) => (
                    <span key={c} className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold uppercase">{c}</span>
                  ))}
                  <span className="text-[10px] text-[var(--text-dim)] ml-auto">{formatDateTime(a.created_at)}</span>
                </div>
              </div>
            ))}
            {announcements.length === 0 && <p className="text-sm text-[var(--text-dim)] text-center py-8">Hakuna matangazo bado.</p>}
          </div>
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tuma Tangazo">
        <form onSubmit={handleBroadcast} className="space-y-3">
          <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Kichwa" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          <textarea required value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Ujumbe" className="w-full px-4 py-3 rounded-xl glass-solid text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={3} />
          <div>
            <p className="text-xs text-[var(--text-dim)] mb-2 font-semibold">Tuma kupitia:</p>
            <div className="flex flex-wrap gap-2">
              {['push', 'sms', 'whatsapp', 'email'].map(c => (
                <button key={c} type="button" onClick={() => toggleChannel(c)} className={`px-4 py-2 rounded-xl text-xs font-bold capitalize ${form.channels.includes(c) ? 'bg-blue-500 text-white' : 'glass-solid'}`}>{c}</button>
              ))}
            </div>
          </div>
          <button disabled={saving} type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm disabled:opacity-60">
            {saving ? 'Inatuma...' : 'Tuma kwa Wanachama Wote'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
