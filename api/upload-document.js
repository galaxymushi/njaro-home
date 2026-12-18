import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { fileName, fileBase64, contentType, groupId } = req.body;
      if (!fileName || !fileBase64 || !groupId) return res.status(400).json({ error: 'Missing file data' });

      const buffer = Buffer.from(fileBase64, 'base64');
      const path = `${groupId}-constitution-${Date.now()}-${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(path, buffer, { contentType: contentType || 'application/pdf', upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path);

      const { data, error } = await supabase
        .from('group_details')
        .upsert({ group_id: groupId, constitution_url: urlData.publicUrl, constitution_name: fileName }, { onConflict: 'group_id' })
        .select()
        .single();
      if (error) throw error;

      return res.status(200).json({ url: urlData.publicUrl, group_details: data });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
