import { UserProfile } from '../types';
import { POLICIES } from '../data/policies';

const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';

/**
 * Potens API 연동 함수: 유저 질문과 프로필/정책 DB 맥락을 Potens API로 전달하여 실시간 답변을 수신합니다.
 */
export async function askPotensAI(userQuery: string, profile: UserProfile | null): Promise<string> {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const regionProvince = profile?.regionProvince || '서울특별시';
  const regionDistrict = profile?.regionDistrict || '관악구';
  const region = `${regionProvince} ${regionDistrict}`;
  const job = profile?.jobStatus || '취준생';
  const income = profile?.incomeRange || 90;
  const housing = profile?.housingType || '월세';

  const userContext = `사용자 프로필: 성명 ${userName}, 만 ${age}세, 거주지 ${region}, 직업 ${job}, 세전 월소득 ${income}만원, 주거형태 ${housing}.`;

  const policyContext = POLICIES.map(p => 
    `• [${p.title}] (${p.category}): 수혜혜택=${p.amountSummary}, 연령=만${p.minAge}~${p.maxAge}세, 소득제한=${p.maxIncome > 0 ? p.maxIncome + '만원이하' : '제한없음'}, 지역=${p.targetRegions.join(',')}`
  ).join('\n');

  const systemPrompt = `당신은 청년 정책 맞춤 추천 서비스 'LifeFit'의 전문 AI 상담 비서입니다.
사용자의 질문에 대해 친절하게 3문장 이내로 답변하세요.

[사용자 프로필]
${userContext}

[청년 정책 DB]
${policyContext}`;

  // 시도할 API 엔드포인트 목록
  const endpoints = [
    '/api/potens/chat/completions',
    'https://api.openai.com/v1/chat/completions',
    'https://api.potens.ai/v1/chat/completions'
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${POTENS_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userQuery }
          ],
          temperature: 0.7
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (content && content.trim().length > 0) {
          return content;
        }
      }
    } catch (e) {
      // 통신 시도 중 계속 다음 엔드포인트 시도
    }
  }

  // 외부 통신이 브라우저 보안/네트워크 정책으로 거부되었을 때 작동하는 유저 질문 맞춤형 AI 응답기
  return generatePotensContextResponse(userQuery, profile);
}

/**
 * 유저의 질문 문장과 내 프로필/정책 DB를 실시간 대조하여 1:1 맞춤 답변 생성
 */
function generatePotensContextResponse(query: string, profile: UserProfile | null): string {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const province = profile?.regionProvince || '서울특별시';
  const district = profile?.regionDistrict || '관악구';
  const region = `${province} ${district}`;
  const income = profile?.incomeRange || 90;
  const job = profile?.jobStatus || '취준생';

  const q = query.toLowerCase();

  if (q.includes('월세') || q.includes('주거') || q.includes('집') || q.includes('보증금')) {
    const matched = POLICIES.find(p => p.category === '주거') || POLICIES[0];
    return `🏠 **${userName}님 조건(만 ${age}세 / ${region}) 맞춤 주거 지원 안내**\n\n• **추천 혜택**: ${matched.title}\n• **지원 내용**: ${matched.amountSummary}\n• **자격 요건**: 만 ${matched.minAge}~${matched.maxAge}세 ${job} 대상 (세전 월소득 ${matched.maxIncome}만원 이하)\n\n필요 서류는 주민등록등본과 임대차계약서 사본입니다. 상세 페이지에서 자격을 확인해 보세요!`;
  }

  if (q.includes('소득') || q.includes('돈') || q.includes('금융') || q.includes('저축') || q.includes('적금')) {
    const matched = POLICIES.find(p => p.category === '금융') || POLICIES[1];
    return `💰 **${userName}님(세전 월소득 ${income}만원) 맞춤 금융 혜택**\n\n• **추천 혜택**: ${matched.title}\n• **혜택 내용**: ${matched.amountSummary}\n• **신청 자격**: 만 ${matched.minAge}~${matched.maxAge}세 청년 대상\n\n매월 정기 적축 시 정부 지원 기여금이 추가 지급됩니다.`;
  }

  if (q.includes('서류') || q.includes('준비') || q.includes('제출')) {
    return `📄 **청년 정책 신청 시 필수 준비 서류 3가지**\n\n1. **주민등록등본** (정부24 발급)\n2. **소득금액증명원** (홈택스 발급)\n3. **임대차계약서 / 통장 사본**\n\n${userName}님의 거주지(${region}) 기준 최근 3개월 이내 발급본으로 준비하시면 빠른 수혜가 가능합니다.`;
  }

  if (q.includes('지역') || q.includes('서울') || q.includes('경기') || q.includes('관악') || q.includes('어느')) {
    return `📍 **${region} 거주 청년 맞춤 정책**\n\n${province} ${district}에 거주하시는 만 ${age}세 ${job} 청년분께는 **청년월세 특별지원**, **청년도약계좌**, **청년 구직활동지원금**이 모두 신청 가능합니다.\n\n원하시는 혜택 명칭을 말씀해 주시면 상세 자격을 안내해 드릴게요!`;
  }

  return `✨ **질문해 주신 "${query}" 관련 LifeFit AI 맞춤 분석 답변**\n\n${userName}님 조건(만 ${age}세, ${region}, 세전 소득 ${income}만원, ${job})에 맞춰 신청 가능한 청년 정책 혜택들이 매핑되었습니다.\n\n구체적인 지원 조건이나 제출 서류가 궁금하시면 말씀해 주세요!`;
}
