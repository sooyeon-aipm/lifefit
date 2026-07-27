import { UserProfile, Policy } from '../types';

const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';

/* ================================================================
   AI 챗봇 — AIChatModal용 대화 함수
   ================================================================ */

/**
 * 포텐스닷(Potens.ai) AI 비서 채팅 함수.
 * policies를 외부에서 주입받아 실API 데이터 기반 응답.
 */
export async function askPotensAI(
  userQuery: string,
  profile: UserProfile | null,
  policies: Policy[] = []
): Promise<string> {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const province = profile?.regionProvince || '서울특별시';
  const district = profile?.regionDistrict || '관악구';
  const region = `${province} ${district}`;
  const job = profile?.jobStatus || '취준생';
  const income = profile?.incomeRange || 90;
  const housing = profile?.housingType || '월세';
  const role = profile?.householdRole || '세대원';

  const userContext = `[현재 질문자 프로필: 성명 ${userName}, 만 ${age}세, 거주지 ${region}, 직업 ${job}, 세전 월소득 ${income}만원, 주거형태 ${housing}, 세대지위 ${role}]`;

  const policyContext = policies.slice(0, 15).map(p =>
    `• 정책명: [${p.title}] | 카테고리: ${p.category} | 수혜혜택: ${p.amountSummary} | 대상연령: 만 ${p.minAge}~${p.maxAge}세 | 소득제한: ${p.maxIncome > 0 ? '세전 월 ' + p.maxIncome + '만원 이하' : '소득제한 없음'} | 지원 대상 지역: [${p.targetRegions.join(', ')}] | 요약: ${p.summary}`
  ).join('\n');

  const systemPrompt = `[역할 정의]
당신은 청년 정책 맞춤 서비스 'LifeFit'의 전문 AI 비서입니다.

[엄격한 정보 정합성 규칙]
1. [대상 지역 엄격 준수]: 정책 DB의 '지원 대상 지역' 항목을 100% 사실대로만 안내하세요.
2. [개인 조건 대조]: 질문자 프로필(거주지 ${region}, 만 ${age}세, 세전 월소득 ${income}만원)과 해당 정책 요건을 비교하여 신청 가능 여부를 사실대로 판정하세요.

[출력 서식 및 금지 규칙]
1. # --- ** 기호를 절대 출력하지 마세요!
2. 이모지(🏠 💰 📍 📄)와 불릿 기호(• )를 활용하여 간결하게 3~4줄로 정리하세요.

${userContext}

[LifeFit 청년 정책 DB 목록]
${policyContext}

사용자 질문: "${userQuery}"`;

  const endpoints = ['/api/potens/chat', 'https://ai.potens.ai/api/chat'];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${POTENS_API_KEY}`
        },
        body: JSON.stringify({ prompt: systemPrompt, model: 'claude-4-6-sonnet' })
      });

      if (response.ok) {
        const data = await response.json();
        if (data?.message) return cleanResponseText(data.message);
      }
    } catch (e: any) {
      console.warn(`[Potens AI 채팅 실패 ${endpoint}]:`, e?.message);
    }
  }

  return cleanResponseText(generateFallbackAnswer(userQuery, profile, policies));
}

/* ================================================================
   AI 정책 스코어링 — 유저 맞춤 matchScore + 추천이유 일괄 생성
   ================================================================ */

export interface AIScoredPolicy extends Policy {
  aiMatchScore: number;  // 0~100
  aiReason: string;      // 한줄 추천이유
}

/**
 * Potens.ai에 유저 프로필 + 정책 목록을 전달하여
 * 각 정책의 AI 적합도 점수(0~100)와 추천이유를 반환합니다.
 * API 실패 시 규칙 기반 폴백 점수 사용.
 */
export async function scorePoliciesWithAI(
  rawPolicies: Policy[],
  profile: UserProfile
): Promise<AIScoredPolicy[]> {
  // 마감된 공고는 AI 추천 대상에서 사전 제외
  const policies = rawPolicies.filter(p => p.ddayLabel !== '마감됨');
  if (policies.length === 0) return [];

  const { age = 25, regionProvince = '', regionDistrict = '', jobStatus = '', incomeRange = 0, interests = [] } = profile;

  const policyList = policies.map((p, i) =>
    `[${i}] 제목:${p.title} | 카테고리:${p.category} | 지원대상지역:${p.targetRegions.join('/')} | 지원내용원본:${p.summary.substring(0, 120)}`
  ).join('\n');

  const prompt = `당신은 청년 정책 매칭 및 혜택 요약 전문 AI입니다. 아래 유저 프로필과 정책 목록을 보고, 각 정책마다 아래 3개 필드를 가진 JSON 배열만 반환하세요. 다른 설명 문구는 절대로 출력하지 마세요.

필드 정의:
1. "score": 유저 조건 적합도 점수 (0~100)
2. "amountSummary": 지원내용원본을 기반으로 청년이 지원 혜택을 한눈에 알 수 있도록 정리한 25자 이내의 명확한 한 줄 요약 문구 (예: '최대 1,200만원 저금리 대출 지원', '월 최대 20만원 임대료 지원', '연 100만원 지역화폐 지원', '1:1 전문 심리상담 8회 제공')
3. "reason": AI 추천 분석 사유 (1~2문장)

[유저 프로필]
- 나이: 만 ${age}세
- 거주지: ${regionProvince} ${regionDistrict}
- 직업: ${jobStatus}
- 월소득: ${incomeRange}만원
- 관심사: ${interests.join(', ')}

[정책 목록]
${policyList}

[출력 형식 - JSON 배열만 반환]
[
  {
    "index": 0,
    "score": 85,
    "amountSummary": "최대 1,200만원 저금리 대출 지원",
    "reason": "서울 거주 취준생 연령 및 소득 조건 완벽 부합"
  }
]`;

  const endpoints = ['/api/potens/chat', 'https://ai.potens.ai/api/chat'];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${POTENS_API_KEY}`
        },
        body: JSON.stringify({ prompt, model: 'claude-4-6-sonnet' })
      });

      if (response.ok) {
        const data = await response.json();
        const raw: string = data?.message || '';
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed: { index: number; score: number; amountSummary?: string; reason: string }[] = JSON.parse(jsonMatch[0]);
          return policies.map((p, i) => {
            const item = parsed.find(x => x.index === i);
            const aiSummary = item?.amountSummary?.trim();
            const cleanSummary = (aiSummary && aiSummary.length >= 4)
              ? aiSummary
              : (p.amountSummary && !p.amountSummary.includes('주관기관') ? p.amountSummary : '청년 맞춤 혜택 지원');

            return {
              ...p,
              amountSummary: cleanSummary,
              aiMatchScore: item?.score ?? fallbackScore(p, profile),
              aiReason: item?.reason ?? '',
            };
          });
        }
      }
    } catch (e) {
      console.warn('[AI 스코어링 실패, 폴백 사용]', e);
    }
  }

  // API 전체 실패 시 규칙 기반 점수로 대체
  return policies.map(p => ({
    ...p,
    amountSummary: (p.amountSummary && !p.amountSummary.includes('주관기관')) ? p.amountSummary : '청년 맞춤 혜택 지원',
    aiMatchScore: fallbackScore(p, profile),
    aiReason: '',
  }));
}

/* ================================================================
   내부 유틸 함수
   ================================================================ */

/** 규칙 기반 폴백 점수 계산 */
function fallbackScore(policy: Policy, profile: UserProfile): number {
  let score = 50;
  const age = profile.age || 25;
  const income = profile.incomeRange || 0;
  const province = profile.regionProvince || '';

  if (age >= policy.minAge && age <= policy.maxAge) score += 25;
  else score -= 20;

  const isGlobal = policy.targetRegions.includes('전국');
  if (isGlobal || policy.targetRegions.includes(province)) score += 20;
  else score -= 15;

  if (policy.maxIncome === 0 || (income > 0 && income <= policy.maxIncome)) score += 15;
  else if (income > 0 && income > policy.maxIncome) score -= 10;

  // 관심사 매칭 보너스
  const interestMatch = (profile.interests || []).some(i => {
    const map: Record<string, string> = { '취업': '취업', '주거': '주거', '금융': '금융', '문화': '문화', '교육': '교육' };
    return map[i] === policy.category;
  });
  if (interestMatch) score += 10;

  return Math.max(0, Math.min(100, score));
}

/** 마크다운 제거 및 가독성 정돈 */
function cleanResponseText(text: string): string {
  if (!text) return '';
  return text
    .replace(/^#+\s*/gm, '')
    .replace(/---/g, '\n')
    .replace(/\*\*/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 규칙 기반 폴백 답변 (AI 통신 불가 시) */
function generateFallbackAnswer(query: string, profile: UserProfile | null, policies: Policy[]): string {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const province = profile?.regionProvince || '';
  const district = profile?.regionDistrict || '';
  const region = `${province} ${district}`.trim();
  const income = profile?.incomeRange || 0;
  const q = query.toLowerCase();

  const matched = policies.find(p => {
    if (q.includes('월세') || q.includes('주거')) return p.category === '주거';
    if (q.includes('취업') || q.includes('구직')) return p.category === '취업';
    if (q.includes('금융') || q.includes('저축')) return p.category === '금융';
    if (q.includes('문화') || q.includes('공연')) return p.category === '문화';
    return false;
  }) || policies[0];

  if (!matched) {
    return `✨ ${userName}님(${region}, 만 ${age}세) 맞춤 안내\n\n• 세전 월소득 ${income}만원 조건 확인 필요\n\n궁금한 정책명을 말씀해 주시면 자세히 안내해 드릴게요!`;
  }

  const regionGuide = matched.targetRegions.includes('전국')
    ? '전국 어디서나 신청 가능'
    : `${matched.targetRegions.join(', ')} 거주 청년 전용`;

  return `🎯 ${matched.title}\n\n📍 거주지: ${regionGuide}\n💰 혜택: ${matched.amountSummary}\n👤 연령: 만 ${matched.minAge}~${matched.maxAge}세\n\n${userName}님(만 ${age}세, ${region})의 신청 자격을 확인해보세요!`;
}
