import { Policy } from '../types';

export const POLICIES: Policy[] = [
  {
    id: 'policy-1',
    title: '청년월세 특별지원',
    category: '주거',
    summary: '주거비 부담을 덜어드리기 위해 1년간 월 최대 20만원의 월세를 지원하는 정부 정책입니다.',
    amountSummary: '최대 240만원 (월 20만원 x 12개월)',
    amountValue: 2400000,
    ddayLabel: 'D-12',
    ddayDate: '2026-08-04',
    startDate: '2026-06-01',
    applicationPeriod: '2026.06.01 ~ 2026.08.04',
    officialUrl: 'https://www.bokjiro.go.kr',
    agencyName: '국토교통부',
    minAge: 19,
    maxAge: 34,
    targetRegions: ['전국'],
    targetJobs: [], // 제한없음
    maxIncome: 140, // 중위소득 60% 이하 (약 140만원)
    reasons: [
      '나이 조건(만 19세 ~ 34세)에 완벽하게 부합합니다.',
      '소득 기준이 월 140만 원 이하 청년을 대상으로 하므로 월세 부담을 획기적으로 낮출 수 있습니다.',
      '전국 모든 거주지에 대해 공통 적용되는 국토교통부 주관 혜택입니다.'
    ],
    requiredDocs: [
      { name: '임대차계약서 사본', url: 'https://www.gov.kr' },
      { name: '월세이체 증빙서류 (최근 3개월)', url: 'https://www.gov.kr' },
      { name: '주민등록등본', url: 'https://www.gov.kr' }
    ],
    timeline: [
      { step: '1단계: 서류 준비', description: '임대차계약서와 최근 월세 납부 이체 내역을 캡처하여 준비합니다.' },
      { step: '2단계: 복지로 온라인 신청', description: '복지로 공식 포털 또는 거주지 동 주민센터에 방문하여 신청서를 작성합니다.' },
      { step: '3단계: 자격 요건 심사', description: '지자체에서 소득 및 주거 조건 등 자격 요건을 약 1~2달간 심사합니다.' },
      { step: '4단계: 월세 순차 지급', description: '최종 대상자 선정 시 매월 25일 지정한 본인 명의 계좌로 20만 원씩 입금됩니다.' }
    ]
  },
  {
    id: 'policy-2',
    title: '청년도약계좌',
    category: '금융',
    summary: '청년의 중장기 자산형성을 지원하기 위해 매월 최대 70만원 저축 시 정부 기여금과 비과세 혜택을 드립니다.',
    amountSummary: '최대 500만원 상당 혜택 (정부기여금+이자)',
    amountValue: 5000000,
    ddayLabel: '상시',
    ddayDate: '상시',
    startDate: '2026-01-01',
    applicationPeriod: '매월 초 1일 ~ 15일 정기 신청 가능',
    officialUrl: 'https://www.kinfa.or.kr', // 서민금융진흥원
    agencyName: '금융위원회 / 서민금융진흥원',
    minAge: 19,
    maxAge: 34,
    targetRegions: ['전국'],
    targetJobs: ['재직자', '창업자'],
    maxIncome: 625, // 연소득 7,500만원 이하 (월 약 625만원)
    reasons: [
      '취업 및 창업 청년을 위한 자산 형성 금융 혜택입니다.',
      '적금 이자 외에 정부가 매월 최대 2.4만 원 상당의 기여금을 추가로 매칭해 드립니다.',
      '발생하는 이자소득에 대해 15.4% 비과세 혜택이 주어져 시중 적금보다 월등히 이율이 높습니다.'
    ],
    requiredDocs: [
      { name: '소득금액증명원', url: 'https://www.hometax.go.kr', pcOnly: true },
      { name: '주민등록등본', url: 'https://www.gov.kr' }
    ],
    timeline: [
      { step: '1단계: 가입 신청', description: '취급 은행 앱(KB, 신한, 하나, 우리, 농협 등)을 통해 도약계좌 가입을 신청합니다.' },
      { step: '2단계: 서민금융진흥원 심사', description: '신청자의 개인 소득 및 가구 소득 요건을 자동 대조 심사합니다 (약 2주 소요).' },
      { step: '3단계: 결과 통보 및 계좌 개설', description: '자격 승인 안내 문자를 수신한 후 해당 은행 앱에서 계좌를 개설합니다.' },
      { step: '4단계: 매월 저축 실행', description: '5년간 매월 1천원~70만원 한도 내에서 자유롭게 납입하여 만기 시 목돈을 수령합니다.' }
    ]
  },
  {
    id: 'policy-3',
    title: '서울 청년수당',
    category: '취업',
    summary: '서울에 거주하는 미취업 청년들이 구직 활동에 전념할 수 있도록 매월 50만원씩 최대 6개월간 지원합니다.',
    amountSummary: '총 300만원 (월 50만원 x 6개월)',
    amountValue: 3000000,
    ddayLabel: 'D-5',
    ddayDate: '2026-07-28',
    startDate: '2026-07-01',
    applicationPeriod: '2026.07.01 ~ 2026.07.28',
    officialUrl: 'https://youth.seoul.go.kr',
    agencyName: '서울특별시 청년포털',
    minAge: 19,
    maxAge: 34,
    targetRegions: ['서울특별시'],
    targetJobs: ['취준생'],
    maxIncome: 335, // 중위소득 150% 이하 (월 약 335만원)
    reasons: [
      '서울특별시 거주 청년만을 위한 한정적이고 강력한 특별 지원금입니다.',
      '진로 준비, 학원비, 독서실비뿐만 아니라 구직활동을 위한 식비, 교통비 등으로 폭넓게 사용 가능합니다.',
      '미취업 상태(건강보험 직장가입자 아님)에서 구직 활동 중인 청년에게 매칭률이 매우 높습니다.'
    ],
    requiredDocs: [
      { name: '최종학력 졸업증명서', url: 'https://www.gov.kr' },
      { name: '고용보험 피보험자격 이력내역서', url: 'https://www.ei.go.kr', pcOnly: true }
    ],
    timeline: [
      { step: '1단계: 청년몽땅정보통 신청', description: '서울시 청년포털에 로그인하여 온라인으로 수당 신청서 및 구직 계획서를 제출합니다.' },
      { step: '2단계: 정량 평가 및 예비 선정', description: '서울시에서 주민등록상 거주지 여부와 미취업 상태, 소득 수준을 전산 검증합니다.' },
      { step: '3단계: 전용 체크카드 발급', description: '예비 선정자는 신한은행 지점 또는 앱에서 수당 수령용 청년수당 신한카드를 발급받습니다.' },
      { step: '4단계: 매월 구직보고서 제출', description: '매월 지정일까지 구직 활동 보고서를 작성하여 등록하면 매월 25일 카드로 50만 포인트가 충전됩니다.' }
    ]
  },
  {
    id: 'policy-4',
    title: '청년 버팀목 전세자금대출',
    category: '주거',
    summary: '목돈 마련이 어려운 청년들을 위해 전세보증금의 최대 80%까지 연 1.8%~2.7%의 매우 저렴한 초저금리로 대출을 지원합니다.',
    amountSummary: '최대 2억원 한도 대출 지원 (연 1.8%~ 저금리)',
    amountValue: 200000000,
    ddayLabel: '상시',
    ddayDate: '상시',
    startDate: '2026-01-01',
    applicationPeriod: '연중 상시 신청 가능 (예산 소진 시까지)',
    officialUrl: 'https://nhuf.molit.go.kr', // 주택도시기금
    agencyName: '국토교통부 / 주택도시보증공사',
    isLoan: true, // 대출금액은 상환 의무가 있는 대출이므로 총 혜택 합산에서 제외
    minAge: 19,
    maxAge: 34,
    targetRegions: ['전국'],
    targetJobs: [],
    maxIncome: 416, // 부부합산 또는 단독 연소득 5,000만원 이하 (월 약 416만원)
    reasons: [
      '일반 시중은행 전세대출 대비 절반 이하의 초저금리로 전세 보증금 조달이 가능합니다.',
      '전세 계약 예정인 주택의 보증금 80% 이내에서 최대 2억 원까지 빌릴 수 있어 주거 품질을 획기적으로 향상시킵니다.',
      '만 19세~34세 이하 청년이며 소득이 416만 원 이하인 무주택 세대주 요건에 적합합니다.'
    ],
    requiredDocs: [
      { name: '확정일자부 임대차계약서 사본', url: 'https://www.gov.kr' },
      { name: '주민등록등본', url: 'https://www.gov.kr' },
      { name: '근로소득원천징수영수증', url: 'https://www.hometax.go.kr', pcOnly: true }
    ],
    timeline: [
      { step: '1단계: 대출 한도 조회', description: '주택도시기금 기금e든든 사이트 또는 수탁 은행(국민, 신한, 우리 등)에서 가조회를 해봅니다.' },
      { step: '2단계: 임대차계약 및 확정일자', description: '마음에 드는 주택 전세계약을 체결하고 임대차계약서상 확정일자를 받아둡니다.' },
      { step: '3단계: 대출 정식 신청', description: '기금e든든 신청서 작성 및 각종 소득/주거 서류를 구비하여 수탁은행 영업점에 방문 접수합니다.' },
      { step: '4단계: 은행 심사 및 실행', description: '은행 및 보증기관의 심사 결과 적합 판정 시 잔금일에 전세 대출금이 임대인 계좌로 직접 송금됩니다.' }
    ]
  },
  {
    id: 'policy-5',
    title: '청년문화예술패스',
    category: '문화',
    summary: '사회에 첫발을 내딛는 청년들에게 공연 및 전시를 폭넓게 경험할 수 있도록 문화예술 관람료를 전액 지원합니다.',
    amountSummary: '연 최대 15만원 지원 (공연, 전시 한정)',
    amountValue: 150000,
    ddayLabel: 'D-38',
    ddayDate: '2026-08-31',
    startDate: '2026-03-28',
    applicationPeriod: '2026.03.28 ~ 2026.08.31',
    officialUrl: 'https://youthculturepass.or.kr/', // 청년문화예술패스 공식 누리집
    agencyName: '문화체육관광부 / 한국문화예술위원회',
    minAge: 19,
    maxAge: 24, // 사회 초년생 위주 혜택 확대
    targetRegions: ['전국'],
    targetJobs: [],
    maxIncome: 0, // 소득 제한 없음!
    reasons: [
      '소득 조건이 전혀 없어 신청 장벽이 매우 낮은 생활 밀착형 혜택입니다.',
      '연극, 뮤지컬, 클래식, 무용, 미술 전시 등 보고 싶었던 문화 생활 결제에 15만 포인트를 즉시 사용 가능합니다.',
      '모바일 본인 인증만 거치면 복잡한 서류 없이 5분 안에 포인트를 지급받을 수 있습니다.'
    ],
    requiredDocs: [
      { name: '본인 명의 휴대전화 인증', url: '' }
    ],
    timeline: [
      { step: '1단계: 지정 협력사 웹 진입', description: '통합 발급처인 인터파크 또는 예스24 티켓 사이트 내 청년문화예술패스 배너로 들어갑니다.' },
      { step: '2단계: 본인 인증', description: '생년월일 및 휴대전화 간편인증을 통해 만 나이와 가입 가능 여부를 확인합니다.' },
      { step: '3단계: 포인트 즉시 적립', description: '인증 완료 시 해당 티켓 예매 사이트 전용 문화예술패스 15만 포인트가 즉시 적립됩니다.' },
      { step: '4단계: 공연 및 전시 예매', description: '관람하고 싶은 연극, 전시회 등을 고르고 결제 수단에서 문화패스 포인트를 적용하여 무료 예매합니다.' }
    ]
  },
  {
    id: 'policy-6',
    title: '경기도 청년기본소득',
    category: '금융',
    summary: '경기도 내 거주하는 특정 연령층 청년들에게 사회적 기본권 보장 및 지역 경제 활성화를 위해 분기별 지역화폐를 지급합니다.',
    amountSummary: '연 최대 100만원 (분기별 25만원 지역화폐)',
    amountValue: 1000000,
    ddayLabel: 'D-8',
    ddayDate: '2026-07-31',
    startDate: '2026-07-01',
    applicationPeriod: '2026.07.01 ~ 2026.07.31 (3분기 신청)',
    officialUrl: 'https://apply.jobaba.net',
    agencyName: '경기도청 / 잡아바어플라이',
    minAge: 24,
    maxAge: 24, // 딱 만 24세 대상
    targetRegions: ['경기도'],
    targetJobs: [],
    maxIncome: 0, // 소득 무관!
    reasons: [
      '경기도에 연속 3년 이상 또는 합산 10년 이상 주민등록을 두고 있는 만 24세 청년만을 위한 확실한 기본소득 지원입니다.',
      '소득 조건 및 구직 조건이 전혀 없어 대상 나이에 부합하는 경기도민이라면 누구나 신청할 수 있습니다.',
      '전통시장 및 골목상권 등 지역 매장에서 사용할 수 있어 경제 활동 촉진에 큰 도움이 됩니다.'
    ],
    requiredDocs: [
      { name: '주민등록초본 (주소 변동 이력 포함)', url: 'https://www.gov.kr' }
    ],
    timeline: [
      { step: '1단계: 잡아바 어플라이 로그인', description: '경기도 청년 기본 소득 전용 온라인 접수처인 잡아바 웹사이트에 회원 가입 및 접속합니다.' },
      { step: '2단계: 온라인 주민등록초본 제출', description: '신청일 현재 발급받은 주민등록초본을 업로드하여 경기도 거주 기간 요건을 충족하는지 검증합니다.' },
      { step: '3단계: 자격 승인 및 통보', description: '경기도 및 거주지 시군에서 연령 조건과 거주 요건을 최종 전산 확인 후 선정 안내를 보냅니다.' },
      { step: '4단계: 카드 배송 및 충전', description: '본인 주소지로 도착한 경기지역화폐 카드를 등록하면 매 분기별 25만 원의 지역화폐 금액이 자동 충전됩니다.' }
    ]
  }
];

// 자격 진단 판별 헬퍼 함수
export function diagnosePolicy(policy: Policy, profile: {
  age: number;
  regionProvince: string;
  regionDistrict?: string;
  jobStatus: string;
  incomeRange: number;
}) {
  const { age, regionProvince, jobStatus, incomeRange } = profile;

  // 1. 나이 판별
  let ageStatus: 'O' | 'X' | '?' = 'O';
  if (!age) {
    ageStatus = '?';
  } else if (age < policy.minAge || age > policy.maxAge) {
    ageStatus = 'X';
  }

  // 2. 거주지 판별 (시도 및 자치구/시군구 세부 대조)
  let regionStatus: 'O' | 'X' | '?' = 'O';
  if (!regionProvince) {
    regionStatus = '?';
  } else {
    const isGlobal = policy.targetRegions.includes('전국');
    const isProvinceMatched = policy.targetRegions.includes(regionProvince);

    let isDistrictMatched = true;
    if (policy.targetDistricts && policy.targetDistricts.length > 0) {
      if (profile.regionDistrict) {
        isDistrictMatched = policy.targetDistricts.includes(profile.regionDistrict);
      } else {
        isDistrictMatched = false;
      }
    }

    if (!isGlobal && (!isProvinceMatched || !isDistrictMatched)) {
      regionStatus = 'X';
    }
  }

  // 3. 직업 판별
  let jobStatusResult: 'O' | 'X' | '?' = 'O';
  if (!jobStatus) {
    jobStatusResult = '?';
  } else {
    const hasJobLimit = policy.targetJobs.length > 0 && !policy.targetJobs.includes('제한없음');
    if (hasJobLimit && !policy.targetJobs.includes(jobStatus)) {
      jobStatusResult = 'X';
    }
  }

  // 4. 소득 판별
  let incomeStatus: 'O' | 'X' | '?' = 'O';
  if (policy.maxIncome > 0) {
    if (incomeRange === 0) {
      incomeStatus = '?';
    } else if (incomeRange > policy.maxIncome) {
      incomeStatus = 'X';
    }
  }

  // 매칭률 계산 (O는 25점, ?는 10점, X는 0점)
  let score = 0;
  
  // 가중치 배분 (전체 100점 만점)
  // ageStatus
  if (ageStatus === 'O') score += 25;
  else if (ageStatus === '?') score += 12; // 미입력 시 잠정 일부 매칭 유도

  // regionStatus
  if (regionStatus === 'O') score += 25;
  else if (regionStatus === '?') score += 12;

  // jobStatus
  if (jobStatusResult === 'O') score += 25;
  else if (jobStatusResult === '?') score += 13;

  // incomeStatus
  if (incomeStatus === 'O') score += 25;
  else if (incomeStatus === '?') score += 13;

  // 만약 심사에서 미달(X)이 하나라도 있으면 직관적으로 매칭률을 일정 깎거나, 충격 완화하면서 60% 이하로 제어
  // 실시간 O/X 기반이므로 미달이 있는 경우 전체적인 매칭 확률이 급감하도록 조정
  let finalMatchRate = score;
  const hasFail = ageStatus === 'X' || regionStatus === 'X' || jobStatusResult === 'X' || incomeStatus === 'X';
  if (hasFail) {
    // Fail이 있는 경우는 최대 40%로 제한
    finalMatchRate = Math.min(finalMatchRate, 40);
  }

  return {
    ageStatus,
    regionStatus,
    jobStatusResult,
    incomeStatus,
    matchRate: finalMatchRate,
    hasFail
  };
}
