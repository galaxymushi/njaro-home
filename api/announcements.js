import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { group_id } = req.query;
      let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });
      if (group_id) query = query.eq('group_id', group_id);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const body = req.body;
      const { data, error } = await supabase.from('announcements').insert(body).select().single();
      if (error) throw error;

      const { data: members } = await supabase.from('profiles').select('id').eq('group_id', body.group_id);
      if (members && members.length) {
        const notifs = members.map(m => ({
          group_id: body.group_id,
          member_id: m.id,
          title: body.title,
          message: body.message,
          channel: (body.channels && body.channels[0]) || 'push',
          type: 'announcement',
        }));
        await supabase.from('notifications').insert(notifs);
      }

      return res.status(201).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body;
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
