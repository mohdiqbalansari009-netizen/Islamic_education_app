import { handleShortsStory } from '../server/shortsHandler.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void };
}

function parseBody(body: unknown): { ok: true; data: unknown } | { ok: false } {
  if (typeof body === 'string') {
    try {
      return { ok: true, data: JSON.parse(body) };
    } catch {
      return { ok: false };
    }
  }
  return { ok: true, data: body ?? {} };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const parsed = parseBody(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }
  try {
    const result = await handleShortsStory(parsed.data);
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('Unhandled /api/shorts-story error:', err);
    return res.status(500).json({ error: 'Internal server error while generating story/quotes.' });
  }
}
