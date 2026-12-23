// This handler is shared by Vercel and the local Express server.
const DEFAULT_SUPABASE_URL = 'https://wgbznwgtayojflwuazrt.supabase.co';
// Supabase publishable key is intentionally public and cannot bypass RLS.
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_BA0jK8qdM99-Epy6muD_4w_nZ8RY89t';
const MAX_PROMPT = 50000;
const requestTimes = new Map();
const RATE_WINDOW = 60000;
const MAX_REQUESTS = 8;

function takeSlot(userId, now = Date.now()) {
  // Per-instance burst protection; configure durable rate limits before production use.
  for (const [id, item] of requestTimes) {
    if (now - item.start >= RATE_WINDOW) requestTimes.delete(id);
  }
  const item = requestTimes.get(userId) || {start: now, count: 0};
  if (item.count >= MAX_REQUESTS) return false;
  if (requestTimes.size >= 10000 && !requestTimes.has(userId)) return false;
  item.count++;
  requestTimes.set(userId, item);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({success: false, error: 'Method not allowed'});
  }

  const auth = req.headers?.authorization;
  if (typeof auth !== 'string' || !/^Bearer [^\s]+$/.test(auth)) {
    return res.status(401).json({success: false, error: '로그인이 필요합니다.'});
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch {
      return res.status(400).json({success: false, error: '잘못된 요청입니다.'});
    }
  }
  const prompt = body?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > MAX_PROMPT) {
    return res.status(400).json({success: false, error: '잘못된 요청입니다.'});
  }

  const key = process.env.POTENS_API_KEY;
  if (!key) return res.status(503).json({success: false, error: 'AI 설정이 필요합니다.'});

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, '');
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
  try {
    const authResult = await fetch(supabaseUrl + '/auth/v1/user', {
      headers: {apikey: anon, Authorization: auth},
      signal: AbortSignal.timeout(8000)
    });
    if (!authResult.ok) return res.status(401).json({success: false, error: '로그인이 필요합니다.'});
    const user = await authResult.json();
    if (!user?.id) return res.status(401).json({success: false, error: '로그인이 필요합니다.'});
    if (!takeSlot(user.id)) return res.status(429).json({success: false, error: '잠시 후 다시 시도해 주세요.'});

    const upstream = await fetch('https://ai.potens.ai/api/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + key},
      body: JSON.stringify({prompt, model: 'claude-4-6-sonnet'}),
      signal: AbortSignal.timeout(25000)
    });
    if (!upstream.ok) return res.status(502).json({success: false, error: 'AI 응답에 실패했습니다.'});
    const data = await upstream.json();
    if (typeof data?.message !== 'string') return res.status(502).json({success: false, error: 'AI 응답에 실패했습니다.'});
    return res.status(200).json({success: true, message: data.message});
  } catch {
    return res.status(502).json({success: false, error: 'AI 연결에 실패했습니다.'});
  }
}
