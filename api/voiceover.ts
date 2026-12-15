import { handleVoiceover } from '../server/voiceoverHandler.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON request body.' });
      }
    }
    const result = await handleVoiceover((body as Record<string, unknown>) || {});
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('Unhandled /api/voiceover error:', err);
    return res.status(500).json({ error: 'Internal server error while generating voiceover.' });
  }
}
