import { handleHealth } from '../server/handlers.ts';

interface VercelReq {
  method?: string;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void };
}

export default function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }
  try {
    const result = handleHealth();
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('Unhandled /api/health error:', err);
    return res.status(500).json({ error: 'Internal server error in health check.' });
  }
}
