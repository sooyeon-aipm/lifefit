import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

const POTENS_API_KEY = process.env.POTENS_API_KEY || process.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';

// 포텐스닷 공식 API 백엔드 라우트 (/api/chat)
app.post('/api/chat', async (req, res) => {
  try {
    const { prompt, model = 'claude-4-6-sonnet' } = req.body;

    const potensRes = await fetch('https://ai.potens.ai/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${POTENS_API_KEY}`
      },
      body: JSON.stringify({
        prompt: prompt || '안녕',
        model: model
      })
    });

    if (potensRes.ok) {
      const data = await potensRes.json();
      return res.json({ success: true, message: data.message, token_usage: data.token_usage });
    } else {
      const errText = await potensRes.text();
      console.error('[Potens API Error]:', potensRes.status, errText);
      return res.status(potensRes.status).json({ success: false, error: errText });
    }
  } catch (err) {
    console.error('[Server Error]:', err);
    return res.status(500).json({ success: false, error: err.message || '서버 오류' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 LifeFit Backend Server running on port ${PORT}`);
});
