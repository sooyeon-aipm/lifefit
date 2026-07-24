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

// Potens API 게이트웨이 프록시 라우트
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, userQuery, profileContext } = req.body;

    const systemPrompt = `당신은 청년 정책 맞춤 추천 서비스 'LifeFit'의 전문 AI 상담 비서입니다.
유저의 질문에 대해 친절하게 3문장 이내로 답변하세요.
${profileContext || ''}`;

    const apiMessages = messages || [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userQuery || '청년 정책 안내' }
    ];

    // Potens API 호출 (Node.js 백엔드 서버 통신 - CORS 없음)
    const endpoints = [
      'https://api.openai.com/v1/chat/completions',
      'https://api.potens.ai/v1/chat/completions',
      'https://api.potens.co/v1/chat/completions'
    ];

    let lastError = null;

    for (const endpoint of endpoints) {
      try {
        const apiRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${POTENS_API_KEY}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: apiMessages,
            temperature: 0.7
          })
        });

        if (apiRes.ok) {
          const data = await apiRes.json();
          const reply = data.choices[0]?.message?.content;
          if (reply) {
            return res.json({ success: true, answer: reply });
          }
        } else {
          const errText = await apiRes.text();
          console.warn(`[Potens Server Endpoint ${endpoint} Status ${apiRes.status}]:`, errText);
          lastError = `HTTP ${apiRes.status}: ${errText.slice(0, 150)}`;
        }
      } catch (e) {
        console.warn(`[Potens Server Fetch Error ${endpoint}]:`, e.message);
        lastError = e.message;
      }
    }

    return res.status(500).json({ 
      success: false, 
      error: `Potens API 서버 통신 오류: ${lastError || '모든 엔드포인트 응답 없음'}` 
    });

  } catch (err) {
    console.error('[Server /api/chat Exception]:', err);
    return res.status(500).json({ success: false, error: err.message || '서버 내부 오류' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 LifeFit Backend Server running on port ${PORT}`);
});
