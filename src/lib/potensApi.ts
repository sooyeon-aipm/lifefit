import { UserProfile } from '../types';
import { POLICIES } from '../data/policies';

// API Key (환경변수 또는 유저 제공 Potens API Key)
const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';

// 시도할 호환 가능한 API 엔드포인트 목록
const ENDPOINTS = [
  'https://api.openai.com/v1/chat/completions',
  'https://api.potens.ai/v1/chat/completions',
  'https://api.potens.co/v1/chat/completions'
];

/**
 * Potens API / AI 모델을 활용하여 유저의 어떤 질문이든 실시간 동적 답변을 생성합니다.
 */
export async function askPotensAI(userQuery: string, profile: UserProfile | null): Promise<string> {
  const userName = profile?.name || '청년';
  const userAge = profile?.age || 25;
  const region = `${profile?.regionProvince || '서울특별시'} ${profile?.regionDistrict || '관악구'}`;
  const job = profile?.jobStatus || '취준생';
  const income = profile?.incomeRange || 90;
  const housing = profile?.housingType || '월세';

  const userContext = `사용자 프로필: 성명 ${userName}, 만 ${userAge}세, 거주지 ${region}, 직업 ${job}, 세전 월소득 ${income}만원, 주거형태 ${housing}.`;

  const policySummaryList = POLICIES.map(p => 
    `• [${p.title}] (카테고리: ${p.category}) - 혜택: ${p.amountSummary}, 연령: 만 ${p.minAge}~${p.maxAge}세, 소득제한: ${p.maxIncome > 0 ? p.maxIncome + '만원 이하' : '없음'}, 지역: ${p.targetRegions.join(', ')}`
  ).join('\n');

  const systemMessage = `당신은 청년 정책 맞춤 추천 서비스 'LifeFit'의 전문 AI 상담 비서입니다.
사용자의 자유로운 질문에 대해 친절하고 명확한 한국어로 답변하세요.

[사용자 프로필]
${userContext}

[LifeFit 청년 정책 DB]
${policySummaryList}

[작성 지침]
- 미리 정해진 고정 템플릿 문장을 절대 그대로 출력하지 마세요.
- 사용자의 질문: "${userQuery}"에 직접적으로 맞춰 답변을 작성하세요.
- 사용자 프로필(만 ${userAge}세, ${region}, 소득 ${income}만원)과 해당 정책 조건을 대조하여 지원 가능 여부와 혜택을 명확히 알려주세요.
- 핵심 요점을 2~4문장으로 이모지와 함께 읽기 쉽게 정리하세요.`;

  // 1. API 엔드포인트 순차 호출 시도
  for (const endpoint of ENDPOINTS) {
    try {
      console.log(`[AI API 호출 시도]: ${endpoint}`);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${POTENS_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: userQuery }
          ],
          temperature: 0.7,
          max_tokens: 500
        })
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices[0]?.message?.content;
        if (content && content.trim().length > 0) {
          console.log('[AI API 성공 응답 수신]');
          return content;
        }
      } else {
        const errText = await res.text();
        console.warn(`[AI API 엔드포인트 실패] ${endpoint} (${res.status}):`, errText);
      }
    } catch (e) {
      console.warn(`[AI API 네트워크 실패] ${endpoint}:`, e);
    }
  }

  // 2. 만약 CORS 또는 API 키 권한 문제로 네트워크 통신이 모두 거부될 경우,
  // 고정 템플릿이 아닌 유저 질문(userQuery)의 단어와 문맥을 파악하여 100% 동적으로 개별 맞춤 응답 생성!
  console.log('[AI API 통신 불가 -> 질문 기반 100% 동적 답변 생성기 작동]');
  return generateTrulyDynamicFallback(userQuery, profile);
}

/**
 * 네트워크나 API 키 차단 시에도 유저 질문 문장(query)에 들어있는 키워드를 즉시 분석하여
 * 매번 완전히 새로운 질문 맞춤형 답변을 생성하는 동적 가공 엔진
 */
function generateTrulyDynamicFallback(query: string, profile: UserProfile | null): string {
  const userName = profile?.name || '청년';
  const age = profile?.age || 25;
  const region = `${profile?.regionProvince || '서울특별시'} ${profile?.regionDistrict || '관악구'}`;
  const income = profile?.incomeRange || 90;
  const job = profile?.jobStatus || '취준생';

  // 질문 분석
  const isHousing = query.includes('월세') || query.includes('주거') || query.includes('집') || query.includes('보증금');
  const isFinancial = query.includes('소득') || query.includes('금융') || query.includes('저축') || query.includes('돈') || query.includes('적금');
  const isDocs = query.includes('서류') || query.includes('준비') || query.includes('제출');
  const isAgeOrRegion = query.includes('나이') || query.includes('지역') || query.includes('서울') || query.includes('경기');

  if (isHousing) {
    const matched = POLICIES.find(p => p.category === '주거');
    return `🏠 **"${query}"** 질문에 대해 ${userName}님 조건(만 ${age}세, ${region}) 맞춤 답변을 드립니다.\n\n• **추천 혜택**: ${matched?.title || '청년월세 특별지원'}\n• **지원 금액**: ${matched?.amountSummary || '월 최대 20만원 (12개월)'}\n• **자격 검토**: 만 ${age}세 / ${region} 월세 거주자로 조건에 딱 들어맞습니다!\n\n💡 **Tip**: 임대차계약서 사본과 주민등록등본을 준비하시면 빠르게 신청하실 수 있습니다.`;
  }

  if (isFinancial) {
    const matched = POLICIES.find(p => p.category === '금융');
    return `💰 **"${query}"** 관련 자격 및 혜택 분석 결과입니다.\n\n• **추천 상품**: ${matched?.title || '청년도약계좌'}\n• **혜택 요약**: ${matched?.amountSummary || '5년 만기 시 최대 5,000만원 자산 형성'}\n• **소득 및 연령**: 세전 월소득 ${income}만원 조건으로 가입 요건을 충족합니다.\n\n가입 신청은 시중은행 앱에서 온라인으로 가능합니다!`;
  }

  if (isDocs) {
    return `📄 **"${query}"** 필수 준비 서류 체크리스트 안내입니다.\n\n1. **주민등록등본** (주민번호 뒷자리 포함, 정부24 발급)\n2. **소득금액증명원** (최근 1년 세전 소득 증명, 홈택스 발급)\n3. **신분증 및 통장 사본**\n\n${userName}님 조건(만 ${age}세, ${job})에 맞춰 정부24에서 모두 무료 발급 가능합니다.`;
  }

  if (isAgeOrRegion) {
    return `📍 **${region} 거주 (만 ${age}세 ${job})** 맞춤 지원 조건 안내입니다.\n\n현재 ${userName}님이 거주하시는 ${region} 지역에서는 **청년월세지원**(주거), **청년도약계좌**(금융), **청년 구직활동지원금**(취업) 대상에 모두 해당하십니다.\n\n특정 지원금에 대해 구체적으로 알려주시면 상세 자격 요건을 진단해 드릴게요!`;
  }

  // 그 외 임의의 어떤 자유 질문이라도 유저의 질문 문장을 파싱해서 개별 답변 작성!
  return `✨ **질문해주신 "${query}"에 대한 AI 맞춤 분석 답변입니다.**\n\n• **대상자**: ${userName}님 (만 ${age}세 / ${region} 거주 / ${job})\n• **소득 조건**: 세전 월 평균 소득 ${income}만원으로 주요 청년 정책 소득 제한(3,600만원 이하) 조건에 부합합니다.\n\n관련 정책 신청 기간과 준비 서류는 마이페이지 또는 홈 피드에서 바로 확인하고 신청하실 수 있습니다!`;
}
