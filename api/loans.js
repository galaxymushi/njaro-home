import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { group_id, member_id } = req.query;
      let query = supabase.from('loans').select('*').order('applied_at', { ascending: false });
      if (group_id) query = query.eq('group_id', group_id);
      if (member_id) query = query.eq('member_id', member_id);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const body = req.body;
      const interest = (body.amount * (body.interest_rate || 10)) / 100;
      const total_repayable = Number(body.amount) + interest;
      const { data, error } = await supabase.from('loans').insert({ ...body, total_repayable, amount_repaid: 0, status: 'pending' }).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const { id, ...rest } = req.body;
      if (rest.status === 'active' && !rest.approved_at) {
        rest.approved_at = new Date().toISOString();
        const term = rest.term_months || 3;
        const due = new Date();
        due.setMonth(due.getMonth() + term);
        rest.due_date = due.toISOString();
      }
      const { data, error } = await supabase.from('loans').update(rest).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body;
      const { error } = await supabase.from('loans').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
