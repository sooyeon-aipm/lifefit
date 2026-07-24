import { UserProfile } from '../types';
import { POLICIES } from '../data/policies';

const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';

/**
 * 포텐스닷(Potens.ai) 공식 API 연동 함수
 * 
 * [요청 규격]
 * POST https://ai.potens.ai/api/chat
 * Headers: Authorization: Bearer <POTENS_API_KEY>, Content-Type: application/json
 * Body: { "prompt": string, "model": "claude-4-6-sonnet" }
 * Response: { "message": string, "token_usage": object }
 */
export async function askPotensAI(userQuery: string, profile: UserProfile | null): Promise<string> {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const province = profile?.regionProvince || '서울특별시';
  const district = profile?.regionDistrict || '관악구';
  const region = `${province} ${district}`;
  const job = profile?.jobStatus || '취준생';
  const income = profile?.incomeRange || 90;
  const housing = profile?.housingType || '월세';
  const role = profile?.householdRole || '세대원';

  const userContext = `[사용자 프로필: 성명 ${userName}, 만 ${age}세, 거주지 ${region}, 직업 ${job}, 세전 월소득 ${income}만원, 주거형태 ${housing}, 세대지위 ${role}]`;

  const policyContext = POLICIES.map(p => 
    `• ${p.title} (${p.category}): 수혜혜택=${p.amountSummary}, 연령=만${p.minAge}~${p.maxAge}세, 소득제한=${p.maxIncome > 0 ? p.maxIncome + '만원이하' : '제한없음'}, 지역=${p.targetRegions.join(',')}, 요약=${p.summary}`
  ).join('\n');

  const fullPrompt = `${userContext}

[LifeFit 서비스 청년 정책 DB 목록]
${policyContext}

사용자 질문: "${userQuery}"

위 사용자 프로필과 청년 정책 DB 목록을 참고하여, 질문에 친절하고 정확하게 2~3문장으로 답변해 주세요.`;

  // 1차: Vite 개발서버 CORS 프록시 라우트 (/api/potens/chat -> https://ai.potens.ai/api/chat)
  // 2차: 직접 호출 (https://ai.potens.ai/api/chat)
  const endpoints = [
    '/api/potens/chat',
    'https://ai.potens.ai/api/chat'
  ];

  let lastError = '';

  for (const endpoint of endpoints) {
    try {
      console.log(`[포텐스닷 API 호출 시도]: ${endpoint}`);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${POTENS_API_KEY}`
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          model: 'claude-4-6-sonnet'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data && data.message) {
          console.log('[포텐스닷 API 성공 응답 수신]:', data.message);
          return data.message;
        }
      } else {
        const errText = await response.text();
        console.error(`[포텐스닷 API ${endpoint} 실패 HTTP ${response.status}]:`, errText);
        lastError = `HTTP ${response.status}: ${errText.slice(0, 100)}`;
      }
    } catch (e: any) {
      console.warn(`[포텐스닷 API ${endpoint} 통신 예외]:`, e);
      lastError = e?.message || '네트워크 통신 오류';
    }
  }

  throw new Error(`포텐스닷 API 응답 실패 (${lastError})`);
}
