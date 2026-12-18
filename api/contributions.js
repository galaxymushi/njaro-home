import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { group_id, member_id } = req.query;
      let query = supabase.from('contributions').select('*').order('paid_at', { ascending: false });
      if (group_id) query = query.eq('group_id', group_id);
      if (member_id) query = query.eq('member_id', member_id);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const { data, error } = await supabase.from('contributions').insert(req.body).select().single();
      if (error) throw error;

      await supabase.from('transactions').insert({
        group_id: req.body.group_id,
        type: 'income',
        category: 'Contribution',
        amount: req.body.amount,
        description: `${req.body.fund_type} contribution recorded`,
        recorded_by: req.body.recorded_by,
        receipt_no: `RCT-${Date.now().toString().slice(-6)}`,
      });

      return res.status(201).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body;
      const { error } = await supabase.from('contributions').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
