import { UserProfile } from '../types';
import { POLICIES } from '../data/policies';

const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';
const POTENS_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

/**
 * Potens API 연동 함수: 유저 질문과 프로필/정책 맥락을 Potens API로 전달하여 실시간 답변을 수신합니다.
 */
export async function askPotensAI(userQuery: string, profile: UserProfile | null): Promise<string> {
  const userContext = profile
    ? `유저 정보: 이름 ${profile.name || '청년'}, 나이 만 ${profile.age || 25}세, 거주지 ${profile.regionProvince || '서울특별시'} ${profile.regionDistrict || '관악구'}, 직업 ${profile.jobStatus || '취준생'}, 세전 월소득 ${profile.incomeRange || 90}만원, 주거 ${profile.housingType || '월세'}.`
    : '';

  const policyContext = POLICIES.map(p => 
    `• ${p.title} (${p.category}): 혜택=${p.amountSummary}, 연령=만${p.minAge}~${p.maxAge}세, 소득제한=${p.maxIncome}만원이하, 지역=${p.targetRegions.join(',')}`
  ).join('\n');

  const response = await fetch(POTENS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${POTENS_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { 
          role: 'system', 
          content: `당신은 청년 정책 맞춤 서비스 'LifeFit'의 전문 AI 비서입니다. 유저의 질문에 대해 친절하게 3문장 이내로 답변하세요.\n${userContext}\n\n[청년 정책 DB]\n${policyContext}` 
        },
        { 
          role: 'user', 
          content: userQuery 
        }
      ],
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('[Potens API Error Response]:', response.status, errorData);
    throw new Error(`Potens API 호출 실패 (${response.status})`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '답변을 생성할 수 없습니다.';
}
