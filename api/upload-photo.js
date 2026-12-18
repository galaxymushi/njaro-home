import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { fileName, fileBase64, contentType, memberId } = req.body;
      if (!fileName || !fileBase64) return res.status(400).json({ error: 'Missing file data' });

      const buffer = Buffer.from(fileBase64, 'base64');
      const path = `${memberId || 'unknown'}-${Date.now()}-${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('member-photos')
        .upload(path, buffer, { contentType: contentType || 'image/jpeg', upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('member-photos').getPublicUrl(path);

      if (memberId) {
        await supabase.from('profiles').update({ photo_url: urlData.publicUrl }).eq('id', memberId);
      }

      return res.status(200).json({ url: urlData.publicUrl });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
