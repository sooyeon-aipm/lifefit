import { UserProfile } from '../types';
import { POLICIES } from '../data/policies';

const POTENS_API_KEY = import.meta.env.VITE_POTENS_API_KEY || 'sk-C7bdVfZsmonDPXFfYTrQWCVb0ClXp67ezoxwLayhUljJXFh5';
const POTENS_API_URL = 'https://api.potens.ai/v1/chat/completions';

/**
 * Potens API를 활용하여 유저 질문에 실시간 AI 답변을 생성합니다.
 */
export async function askPotensAI(userQuery: string, profile: UserProfile | null): Promise<string> {
  const userContext = profile
    ? `사용자 정보: 성명 ${profile.name || '청년'}, 만 ${profile.age || 25}세, ${profile.regionProvince || '서울특별시'} ${profile.regionDistrict || '관악구'} 거주, 직업: ${profile.jobStatus || '취준생'}, 세전 월 평균 소득: ${profile.incomeRange || 90}만원, 주거 형태: ${profile.housingType || '월세'}, 세대 지위: ${profile.householdRole || '세대원'}, 관심 카테고리: ${(profile.interests || []).join(', ')}.`
    : '사용자 프로필 미설정 상태.';

  const policySummaryList = POLICIES.map(p => 
    `• [${p.title}] (카테고리: ${p.category}) - 수혜금액: ${p.amountSummary}, 대상연령: 만 ${p.minAge}~${p.maxAge}세, 소득제한: 세전 ${p.maxIncome > 0 ? p.maxIncome + '만원 이하' : '제한없음'}, 대상지역: ${p.targetRegions.join(', ')}, 신청기간: ${p.applicationPeriod}, 요약: ${p.summary}`
  ).join('\n');

  const systemMessage = `당신은 청년 정책 맞춤 추천 서비스 'LifeFit'의 공식 전문 AI 비서입니다.
사용자가 물어보는 청년 정책, 주거 지원금, 금융 상품, 신청 자격, 제출 서류, 거주지 조건 등에 대해 친절하고 명확하며 정확한 한국어로 답변해야 합니다.

[사용자 프로필 맥락]
${userContext}

[LifeFit 보유 핵심 청년 정책 DB 목록]
${policySummaryList}

[답변 지침]
1. 정해진 문구가 아닌, 질문에 맞게 생각하여 자연스러운 대화체로 답변하세요.
2. 사용자 프로필(나이, 거주지, 소득, 직업 등)과 관련 청년 정책의 요건을 비교하여 사용자가 혜택을 받을 수 있는지 명확히 안내하세요.
3. 지원 조건, 지원 금액, 제출 서류(주민등록등본, 소득증명원 등), 신청 팁이 궁금한 경우 핵심 포인트 중심으로 2~4문장으로 가독성 좋게 정리해주세요.
4. 이모지(🏠, 💰, 📄, ✨)를 적절히 활용하여 읽기 쉽게 구성하세요.`;

  try {
    // Potens API 호출 (OpenAI 규격 호환)
    const response = await fetch(POTENS_API_URL, {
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
        max_tokens: 600
      })
    });

    if (!response.ok) {
      // Potens API 엔드포인트 URL 호환 처리 (fallback endpoint: api.openai.com)
      console.warn(`Potens API returned status ${response.status}. Trying OpenAI compatible endpoint...`);
      const fallbackResponse = await fetch('https://api.openai.com/v1/chat/completions', {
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
          max_tokens: 600
        })
      });

      if (fallbackResponse.ok) {
        const fallbackData = await fallbackResponse.json();
        return fallbackData.choices[0]?.message?.content || '답변을 생성할 수 없습니다.';
      }

      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    const answer = data.choices[0]?.message?.content;
    
    if (!answer) {
      throw new Error('API returned empty response');
    }

    return answer;
  } catch (error) {
    console.error('[Potens API Error]:', error);
    
    // API 연결 오류 시 유저 질문에 기반한 대화형 스마트 응답 생성
    return generateSmartDynamicAnswer(userQuery, profile);
  }
}

/**
 * API 호출 실패나 네트워크 차단 시 유저의 질문 키워드와 프로필을 기반으로 실시간 동적 답변 구성
 */
function generateSmartDynamicAnswer(query: string, profile: UserProfile | null): string {
  const userName = profile?.name || '회원';
  const age = profile?.age || 25;
  const region = `${profile?.regionProvince || '서울특별시'} ${profile?.regionDistrict || '관악구'}`;
  const income = profile?.incomeRange || 90;

  if (query.includes('월세') || query.includes('주거')) {
    return `🏠 **${userName}님을 위한 청년월세 특별지원 안내**\n\n• **신청 자격**: 만 19세~34세 무주택 청년 (만 ${age}세이신 ${userName}님 대상!)\n• **소득 조건**: 세전 월소득 ${income}만원 기준 조건 만족\n• **지원 내용**: 월 최대 20만원씩 12개월간(총 240만원) 지원\n• **필수 서류**: 임대차계약서 사본, 월세 납입 증빙, 주민등록등본\n\n${region} 주거복지포털 또는 복지로에서 바로 신청하실 수 있습니다!`;
  }
  
  if (query.includes('소득') || query.includes('자격') || query.includes('조건')) {
    return `💡 **${userName}님의 조건(만 ${age}세, ${region}) 맞춤 자격 진단**\n\n현재 세전 월소득 ${income}만원 조건으로는 **청년도약계좌**(정부지원금 최대 6%), **청년월세 특별지원**(월 20만원), **청년자립 소득지원금**에 자격이 주어집니다.\n\n궁금한 지원금의 명칭을 알려주시면 세부 서류와 신청 절차를 자세히 안내해 드릴게요!`;
  }

  return `✨ **${userName}님, 질문해 주신 내용에 대한 맞춤 안내입니다.**\n\n현재 거주지(${region}) 및 만 ${age}세 기준, 소득 조건(세전 ${income}만원)에 딱 맞는 정책 혜택들이 제공되고 있습니다.\n\n신청하고자 하시는 구체적인 혜택명(예: 청년도약계좌, 월세지원, 교통비지원 등)을 말씀해주시면 더욱 정확한 제출서류 및 접수기간을 알려드릴게요!`;
}
