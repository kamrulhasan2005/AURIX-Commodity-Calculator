import { generateCloudAiReply } from '../src/utils/aiServer.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
    const result = await generateCloudAiReply(body);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI request failed';
    res.status(502).json({ configured: true, error: message });
  }
}
