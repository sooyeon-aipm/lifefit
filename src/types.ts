export interface UserProfile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  age: number; // 만 나이
  regionProvince: string; // 서울특별시, 경기도, 부산광역시 등
  regionDistrict: string; // 관악구, 수원시 등
  jobStatus: string; // 직업 상태 (취업준비생, 직장인, 대학생/대학원생, 청년창업가, 프리랜서 등)
  incomeRange: number; // 월 평균 소득 (세전, 만원 단위, 0이면 미입력)
  housingType: string; // 월세, 전세, 자가 등
  householdType: string; // 1인 가구, 부모님 동거 등
  householdRole?: string; // 세대주, 세대원
  interests: string[]; // 주거, 금융, 취업, 문화 등
}

export interface Policy {
  id: string;
  title: string;
  category: string; // 🏠 주거, 💰 금융, 💼 취업, 🎭 문화 등 유연한 카테고리 지원
  summary: string;
  amountSummary: string; // 예: 최대 240만원 (월 20만원 x 12개월)
  amountValue: number; // 수혜 시 합산할 가치 (원 단위, 예: 2400000)
  ddayLabel: string; // D-3, D-10, 상시 등
  ddayDate: string; // 마감일 날짜 (YYYY-MM-DD), 상시 모집인 경우 "상시"
  startDate: string; // 신청 시작일 (YYYY-MM-DD)
  applicationPeriod: string; // 2026.07.01 ~ 2026.08.31
  officialUrl: string; // 실제 아웃링크 모사 주소
  agencyName: string; // 주관 기관 (예: 서울특별시, 국토교통부)
  isLoan?: boolean; // 대출 상품 여부 (대출금액은 갚아야 하는 부채이므로 총 수혜 혜택 합산에서 제외)
  
  // 자격 요건 기준 정보
  minAge: number;
  maxAge: number;
  targetRegions: string[]; // ['서울특별시'] 또는 ['전국'] 또는 ['경기도']
  targetDistricts?: string[]; // ['강남구'] 또는 ['중랑구'] 또는 ['성남시'] 등 자치구/시군구 제한
  targetJobs: string[]; // ['취준생', '재직자', '창업자'] 등 포함, 비어있으면 제한없음
  maxIncome: number; // 월 소득 제한 (만원 단위, 0이면 소득 제한 없음)
  
  // 가이드 및 체크리스트
  reasons: string[]; // AI 추천 이유 리스트
  requiredDocs: { name: string; url: string; pcOnly?: boolean }[]; // 제출서류 및 발급처
  timeline: { step: string; description: string }[]; // 4단계 절차
}

export interface ScrappedPolicy {
  policyId: string;
  scrappedAt: string;
}

export interface AppliedPolicy {
  policyId: string;
  appliedAt: string;
  status: '신청 완료' | '서류 심사 중' | '수혜 중' | '종료';
  memo: string;
}

export interface PushNotification {
  id: string;
  title: string;
  content: string;
  receivedAt: string;
  policyId?: string;
  read: boolean;
}
