import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { loan_id } = req.query;
      let query = supabase.from('loan_payments').select('*').order('paid_at', { ascending: false });
      if (loan_id) query = query.eq('loan_id', loan_id);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const body = req.body;
      const { data, error } = await supabase.from('loan_payments').insert(body).select().single();
      if (error) throw error;

      const { data: loan } = await supabase.from('loans').select('*').eq('id', body.loan_id).single();
      if (loan) {
        const newRepaid = Number(loan.amount_repaid) + Number(body.amount);
        const newStatus = newRepaid >= Number(loan.total_repayable) ? 'paid' : loan.status;
        await supabase.from('loans').update({ amount_repaid: newRepaid, status: newStatus }).eq('id', body.loan_id);

        await supabase.from('transactions').insert({
          group_id: loan.group_id,
          type: 'income',
          category: 'Loan Repayment',
          amount: body.amount,
          description: `Loan repayment received`,
          recorded_by: body.recorded_by,
          receipt_no: `RCT-${Date.now().toString().slice(-6)}`,
        });
      }

      return res.status(201).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body;
      const { error } = await supabase.from('loan_payments').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
