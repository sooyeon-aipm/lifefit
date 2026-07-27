import { Policy, UserProfile } from '../types';

const API_KEY = '8d996091-847e-4238-8067-d35d2792ba01';
// Vercel / Vite API 프록시 경로 사용 (/api/youthcenter -> https://www.youthcenter.go.kr)
const BASE_URL = '/api/youthcenter/go/ythip/getPlcy';

// ─────────────────────────────────────────────
// API 응답 원본 타입
// ─────────────────────────────────────────────
export interface YouthPolicyApiItem {
  plcyNo: string;
  plcyNm: string;
  plcyExplnCn: string;
  plcySprtCn: string;
  lclsfNm: string;
  mclsfNm: string;
  sprvsnInstCdNm: string;
  operInstCdNm: string;
  aplyUrlAddr: string;
  refUrlAddr1: string;
  refUrlAddr2: string;
  bizPrdBgngYmd: string;
  bizPrdEndYmd: string;
  bizPrdEtcCn: string;
  aplyYmd: string;
  aplyPrdSeCd: string;
  bizPrdSeCd: string;
  sprtTrgtMinAge: string;
  sprtTrgtMaxAge: string;
  sprtTrgtAgeLmtYn: string;
  earnMaxAmt: string;
  earnMinAmt: string;
  earnEtcCn: string;
  earnCndSeCd: string;
  sbmsnDcmntCn: string;
  plcyAplyMthdCn: string;
  addAplyQlfcCndCn: string;
  ptcpPrpTrgtCn: string;
  zipCd: string;
  jobCd: string;
  schoolCd: string;
  plcyMajorCd: string;
  mrgSttsCd: string;
  sprtSclCnt: string;
  inqCnt: string;
  frstRegDt: string;
  lastMdfcnDt: string;
  srngMthdCn: string;
  etcMttrCn: string;
  sBizCd: string;
  plcyKywdNm: string;
}

interface ApiResponse {
  result: {
    youthPolicyList: YouthPolicyApiItem[];
    totCnt: string;
    pageNum: string;
    pageSize: string;
  };
}

// ─────────────────────────────────────────────
// 법정시군구코드(앞 2자리) → 시도명 매핑
// ─────────────────────────────────────────────
const ZIP_CD_PREFIX_MAP: Record<string, string> = {
  '11': '서울특별시',
  '26': '부산광역시',
  '27': '대구광역시',
  '28': '인천광역시',
  '29': '광주광역시',
  '30': '대전광역시',
  '31': '울산광역시',
  '36': '세종특별자치시',
  '41': '경기도',
  '42': '강원특별자치도',
  '43': '충청북도',
  '44': '충청남도',
  '45': '전라북도',
  '46': '전라남도',
  '47': '경상북도',
  '48': '경상남도',
  '50': '제주특별자치도',
};

const TITLE_REGION_KEYWORDS: { keywords: string[]; region: string }[] = [
  { keywords: ['서울', '강남', '관악', '마포', '서초', '송파', '영등포', '용산', '종로', '중구', '성동', '광진', '동대문', '중랑', '성북', '강북', '도봉', '노원', '은평', '서대문', '양천', '강서', '구로', '금천', '동작', '강동'], region: '서울특별시' },
  { keywords: ['인천', '영종', '부평', '계양', '미추홀', '연수', '남동', '동구', '서구', '강화', '옹진'], region: '인천광역시' },
  { keywords: ['경기', '수원', '성남', '고양', '용인', '부천', '안산', '남양주', '안양', '화성', '평택', '의정부', '파주', '시흥', '김포', '광명', '광주', '군포', '이천', '오산', '하남', '양주', '구리', '안성', '포천', '의왕', '여주', '양평', '동두천', '가평', '연천'], region: '경기도' },
  { keywords: ['부산', '해운대', '수영', '진구', '동래', '남구', '북구', '사하', '금정', '강서', '연제', '사상', '기장'], region: '부산광역시' },
  { keywords: ['대구', '수성', '달서', '달성', '군위'], region: '대구광역시' },
  { keywords: ['광주', '광산'], region: '광주광역시' },
  { keywords: ['대전', '유성', '대덕'], region: '대전광역시' },
  { keywords: ['울산', '울주'], region: '울산광역시' },
  { keywords: ['세종'], region: '세종특별자치시' },
  { keywords: ['강원', '춘천', '원주', '강릉', '동해', '태백', '속초', '삼척'], region: '강원특별자치도' },
  { keywords: ['충북', '청주', '충주', '제천'], region: '충청북도' },
  { keywords: ['충남', '천안', '공주', '보령', '아산', '서산', '논산', '계룡', '당진'], region: '충청남도' },
  { keywords: ['전북', '전주', '군산', '익산', '정읍', '남원', '김제'], region: '전라북도' },
  { keywords: ['전남', '목포', '여수', '순천', '나주', '광양'], region: '전라남도' },
  { keywords: ['경북', '포항', '경주', '김천', '안동', '구미', '영주', '영천', '상주', '문경', '경산'], region: '경상북도' },
  { keywords: ['경남', '창원', '진주', '통영', '사천', '김해', '밀양', '거제', '양산'], region: '경상남도' },
  { keywords: ['제주', '서귀포'], region: '제주특별자치도' },
];

const DISTRICT_KEYWORDS: { district: string; region: string }[] = [
  { district: '강남구', region: '서울특별시' },
  { district: '중랑구', region: '서울특별시' },
  { district: '관악구', region: '서울특별시' },
  { district: '마포구', region: '서울특별시' },
  { district: '서초구', region: '서울특별시' },
  { district: '송파구', region: '서울특별시' },
  { district: '영등포구', region: '서울특별시' },
  { district: '용산구', region: '서울특별시' },
  { district: '종로구', region: '서울특별시' },
  { district: '중구', region: '서울특별시' },
  { district: '성동구', region: '서울특별시' },
  { district: '광진구', region: '서울특별시' },
  { district: '동대문구', region: '서울특별시' },
  { district: '성북구', region: '서울특별시' },
  { district: '강북구', region: '서울특별시' },
  { district: '도봉구', region: '서울특별시' },
  { district: '노원구', region: '서울특별시' },
  { district: '은평구', region: '서울특별시' },
  { district: '서대문구', region: '서울특별시' },
  { district: '양천구', region: '서울특별시' },
  { district: '강서구', region: '서울특별시' },
  { district: '구로구', region: '서울특별시' },
  { district: '금천구', region: '서울특별시' },
  { district: '동작구', region: '서울특별시' },
  { district: '강동구', region: '서울특별시' },
  { district: '영종구', region: '인천광역시' },
  { district: '부평구', region: '인천광역시' },
  { district: '계양구', region: '인천광역시' },
  { district: '미추홀구', region: '인천광역시' },
  { district: '연수구', region: '인천광역시' },
  { district: '남동구', region: '인천광역시' },
  { district: '성남시', region: '경기도' },
  { district: '수원시', region: '경기도' },
  { district: '고양시', region: '경기도' },
  { district: '용인시', region: '경기도' },
  { district: '부천시', region: '경기도' },
  { district: '안산시', region: '경기도' },
  { district: '남양주시', region: '경기도' },
  { district: '안양시', region: '경기도' },
  { district: '화성시', region: '경기도' },
  { district: '평택시', region: '경기도' },
];

function zipCdToRegion(zipCd: string, title?: string, extraText?: string): { regions: string[]; districts: string[] } {
  const regions = new Set<string>();
  const districts = new Set<string>();
  const combined = `${title || ''} ${extraText || ''}`;

  // 1. zipCd 기반 파싱
  if (zipCd && zipCd.trim() !== '') {
    const codes = zipCd.split(',').map(s => s.trim()).filter(Boolean);
    for (const code of codes) {
      const prefix = code.substring(0, 2);
      const region = ZIP_CD_PREFIX_MAP[prefix];
      if (region) regions.add(region);
    }
  }

  // 2. 자치구/시군구 및 시도 키워드 검색
  if (combined) {
    for (const item of DISTRICT_KEYWORDS) {
      if (combined.includes(item.district)) {
        districts.add(item.district);
        regions.add(item.region);
      }
    }

    for (const item of TITLE_REGION_KEYWORDS) {
      for (const kw of item.keywords) {
        if (combined.includes(kw)) {
          regions.add(item.region);
          break;
        }
      }
    }
  }

  return {
    regions: regions.size > 0 ? Array.from(regions) : ['전국'],
    districts: Array.from(districts),
  };
}

// ─────────────────────────────────────────────
// 대분류 → 내부 category 변환
// ─────────────────────────────────────────────
function mapCategory(lclsfNm: string, mclsfNm: string, title?: string): string {
  const combined = `${lclsfNm || ''} ${mclsfNm || ''} ${title || ''}`;
  if (combined.includes('교통') || combined.includes('K-패스') || combined.includes('K패스') || combined.includes('대중교통') || combined.includes('이동비')) return '교통';
  if (combined.includes('주거') || combined.includes('임대') || combined.includes('전세') || combined.includes('월세')) return '주거';
  if (combined.includes('금융') || combined.includes('저축') || combined.includes('대출') || combined.includes('자금')) return '금융';
  if (combined.includes('일자리') || combined.includes('취업') || combined.includes('창업') || combined.includes('고용')) return '취업';
  if (combined.includes('교육') || combined.includes('장학')) return '교육';
  if (combined.includes('문화') || combined.includes('여가') || combined.includes('체육')) return '문화';
  if (combined.includes('복지') || combined.includes('건강') || combined.includes('의료')) return '복지';
  return lclsfNm || '기타';
}

// ─────────────────────────────────────────────
// 날짜 문자열(YYYYMMDD or YYYY-MM-DD) → YYYY-MM-DD
// ─────────────────────────────────────────────
function normalizeDate(raw: string): string {
  if (!raw || raw.trim() === '') return '';
  const cleaned = raw.trim().replace(/-/g, '');
  if (cleaned.length === 8 && /^\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6, 8)}`;
  }
  // 이미 YYYY-MM-DD 형식
  if (/^\d{4}-\d{2}-\d{2}/.test(raw.trim())) return raw.trim().substring(0, 10);
  return '';
}

// ─────────────────────────────────────────────
// 마감일 → D-N 라벨 및 지나간 일정 '마감됨' 정밀 계산
// ─────────────────────────────────────────────
function calcDdayLabel(item: YouthPolicyApiItem): string {
  const title = item.plcyNm || '';
  const aplyYmd = item.aplyYmd || '';
  const bizEtc = item.bizPrdEtcCn || '';
  const expln = item.plcyExplnCn || '';
  const aplyMthd = item.plcyAplyMthdCn || '';
  const combinedText = `${title} ${aplyYmd} ${bizEtc} ${expln} ${aplyMthd}`;

  // 1. 텍스트 내 마감/종료 키워드가 명시된 경우 최우선 마감됨 처리
  if (
    combinedText.includes('접수 마감') ||
    combinedText.includes('접수마감') ||
    combinedText.includes('(마감)') ||
    combinedText.includes('[마감]') ||
    combinedText.includes('신청마감') ||
    combinedText.includes('신청 마감') ||
    combinedText.includes('모집마감') ||
    combinedText.includes('모집 마감') ||
    combinedText.includes('사업종료') ||
    combinedText.includes('마감됨')
  ) {
    return '마감됨';
  }

  // 2. bizPrdEndYmd 날짜 파싱
  let endDateStr = normalizeDate(item.bizPrdEndYmd);

  // 3. combinedText 전체 텍스트에서 YYYY.MM.DD 또는 YYYY-MM-DD 날짜들을 모두 추출하여 가장 마지막 마감일자 탐색
  if (!endDateStr) {
    const datesMatch = combinedText.match(/\d{4}[.\-\/]\d{1,2}[.\-\/]\d{1,2}/g);
    if (datesMatch && datesMatch.length > 0) {
      const parsedDates = datesMatch.map(dStr => {
        const parts = dStr.replace(/\./g, '-').replace(/\//g, '-').split('-');
        const y = parts[0];
        const m = parts[1].padStart(2, '0');
        const d = parts[2].padStart(2, '0');
        return `${y}-${m}-${d}`;
      }).sort();

      endDateStr = parsedDates[parsedDates.length - 1];
    }
  }

  // 4. M.D 또는 M월 D일 짧은 날짜 형태 탐색 (예: 7.21, 7/21, 7월 21일 등)
  if (!endDateStr) {
    const mdMatch = combinedText.match(/(?:2026[.\-\/\s]*)?(\d{1,2})[.\-\/월]\s*(\d{1,2})/g);
    if (mdMatch && mdMatch.length > 0) {
      const lastMD = mdMatch[mdMatch.length - 1];
      const numbers = lastMD.match(/\d+/g);
      if (numbers && numbers.length >= 2) {
        const m = numbers[numbers.length - 2].padStart(2, '0');
        const d = numbers[numbers.length - 1].padStart(2, '0');
        endDateStr = `2026-${m}-${d}`;
      }
    }
  }

  // 5. 마감 날짜가 수집되지 않은 경우
  if (!endDateStr || endDateStr.trim() === '') {
    if (item.bizPrdSeCd === '0056003' || aplyYmd.includes('상시') || bizEtc.includes('상시') || title.includes('상시')) {
      return '상시';
    }
    return '상시';
  }

  // 6. 마감 날짜 기반 D-Day 및 지나간 날짜(마감됨) 판정
  const end = new Date(endDateStr);
  if (isNaN(end.getTime())) return '상시';

  const today = new Date('2026-07-27'); // 현재 시스템 기준일자
  today.setHours(0, 0, 0, 0);

  const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return '마감됨';
  if (diff === 0) return 'D-Day';
  return `D-${diff}`;
}

// ─────────────────────────────────────────────
// 신청기간 문자열 생성
// ─────────────────────────────────────────────
function buildApplicationPeriod(item: YouthPolicyApiItem): string {
  if (item.aplyYmd && item.aplyYmd.trim() !== '') return item.aplyYmd.trim();
  const start = normalizeDate(item.bizPrdBgngYmd);
  const end = normalizeDate(item.bizPrdEndYmd);
  if (start && end) return `${start.replace(/-/g, '.')} ~ ${end.replace(/-/g, '.')}`;
  if (item.bizPrdEtcCn && item.bizPrdEtcCn.trim() !== '') {
    return item.bizPrdEtcCn.trim().substring(0, 60);
  }
  return '상시 모집';
}

// ─────────────────────────────────────────────
// 제출서류 파싱 → requiredDocs 배열
// ─────────────────────────────────────────────
function parseRequiredDocs(sbmsnDcmntCn: string): { name: string; url: string }[] {
  if (!sbmsnDcmntCn || sbmsnDcmntCn.trim() === '') {
    return [{ name: '해당 기관 홈페이지 안내 참고', url: '' }];
  }
  const lines = sbmsnDcmntCn
    .split(/\r?\n|○|•|·|※/)
    .map(s => s.replace(/^\s*[-\.\d\)]+\s*/, '').trim())
    .filter(s => s.length > 2 && s.length < 60);
  const docs = lines.slice(0, 5).map(name => ({ name, url: '' }));
  return docs.length > 0 ? docs : [{ name: '해당 기관 홈페이지 안내 참고', url: '' }];
}

// ─────────────────────────────────────────────
// 신청방법 파싱 → timeline 배열
// ─────────────────────────────────────────────
function parseTimeline(plcyAplyMthdCn: string): { step: string; description: string }[] {
  const defaultTimeline = [
    { step: '1단계: 자격 확인', description: '공고문에서 신청 자격 요건을 확인합니다.' },
    { step: '2단계: 서류 준비', description: '필요 서류를 사전에 준비합니다.' },
    { step: '3단계: 온라인/방문 신청', description: '신청 URL 또는 주관기관에 방문하여 신청합니다.' },
    { step: '4단계: 결과 확인', description: '심사 결과를 주관기관 홈페이지 또는 문자로 확인합니다.' },
  ];
  if (!plcyAplyMthdCn || plcyAplyMthdCn.trim() === '') return defaultTimeline;
  const lines = plcyAplyMthdCn
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(s => s.length > 4);
  if (lines.length < 2) return defaultTimeline;
  return lines.slice(0, 4).map((desc, i) => ({
    step: `${i + 1}단계`,
    description: desc.substring(0, 100),
  }));
}

// ─────────────────────────────────────────────
// 지원금액 파싱
// ─────────────────────────────────────────────
function parseAmountValue(sprtCn: string): number {
  if (!sprtCn) return 0;
  const eoMatch = sprtCn.match(/(\d[\d,]*)\s*억/);
  if (eoMatch) return parseInt(eoMatch[1].replace(/,/g, ''), 10) * 100000000;
  const manMatch = sprtCn.match(/(\d[\d,]*)\s*만\s*원/);
  if (manMatch) return parseInt(manMatch[1].replace(/,/g, ''), 10) * 10000;
  const wonMatch = sprtCn.match(/(\d[\d,]+)\s*원/);
  if (wonMatch) return parseInt(wonMatch[1].replace(/,/g, ''), 10);
  return 0;
}

// ─────────────────────────────────────────────
// 정책 제목 정리 (상투적 접두사/접미사 및 (중랑구) 등 지자체 괄호 태그 제거 → 숏 타이틀)
// ─────────────────────────────────────────────
function cleanPolicyTitle(rawTitle: string): string {
  if (!rawTitle) return '정책명 없음';
  let t = rawTitle.trim();

  // 햇살론유스 전용 정돈
  if (t.includes('햇살론')) {
    return '햇살론 유스';
  }

  // 1. 연도 제거 (예: 2026년, 2026)
  t = t.replace(/^20\d{2}(년)?\s*/, '');

  // 2. 지자체/자치구명 괄호 제거 (예: (중랑구), (강남구), (영종구), (성남시), [중랑구] 등)
  t = t.replace(/\s*\([\가-힗]{2,8}[구시군]\)/g, '');
  t = t.replace(/\s*\[[\가-힗]{2,8}[구시군]\]/g, '');
  t = t.replace(/\s*\((서울|인천|경기|부산|대구|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주)\)/g, '');

  // 3. 상투적 접두사 제거
  t = t.replace(/^(청년|청년층)?\s*(자금지원|주거지원|취업지원|생활지원|소득지원|활동지원|금융지원)을?\s*(위한|향한)?\s*/, '');

  // 4. 상투적 접미사 제거 (지원사업, 지원 사업, 사업, 운영 등)
  t = t.replace(/\s*(지원사업|지원 사업|참여자 모집|참가자 모집|신청 안내|운영|추진|실시|시행|사업)$/, '');

  // 5. 마감 태그 제거
  t = t.replace(/\s*\((접수\s*)?마감\)/g, '').replace(/\s*\[(접수\s*)?마감\]/g, '');

  return t.trim() || rawTitle;
}

// ─────────────────────────────────────────────
// 지원혜택 한 줄 핵심 요약 (말줄임 없이 30자 이내 한 줄 요약)
// ─────────────────────────────────────────────
function parseAmountSummary(sprtCn: string): string {
  if (!sprtCn || sprtCn.trim() === '') return '청년 맞춤 혜택 지원';

  // 1. 줄바꿈 단위로 분할 후 불릿 기호, 번호, [헤더] 및 접두사 정리
  const lines = sprtCn
    .split(/\r?\n/)
    .map(line =>
      line
        .replace(/^[○▶■•·\-\*\d\)\.\s]+/, '')
        .replace(/^\[[^\]]+\]\s*/, '')
        .replace(/^(지원내용|지원혜택|지원금액|혜택내용|지원규모|지원조건|지원 대상 및 내용)\s*[:\s]*/i, '')
        .trim()
    )
    .filter(line => 
      line.length > 0 && 
      !line.includes('금융애로를 해소') && 
      !line.includes('삶의 질을') &&
      !line.includes('자립기반을')
    );

  if (lines.length === 0) return '청년 맞춤 혜택 지원';

  // 2. 숫자가 포함되거나 구체적 혜택 키워드(원, 지원, 제공, 대출, 이자, 수당, 포인트 등) 탐색
  let targetLine = lines.find(line =>
    /(\d+만|\d+억|\d+원|지원|제공|지급|할인|대출|이자|비과세|포인트|학자금|보조금|수당)/.test(line) && line.length >= 5
  ) || lines[0];

  // 서두 헤더 제거 (예: "지원금액 : 월 20만원")
  targetLine = targetLine
    .replace(/^([가-휘\s]{2,8}:)\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 3. 점점점(...) 말줄임표 대신 자연스러운 문장 단편으로 28자 이내 정돈
  if (targetLine.length > 30) {
    // 쉼표나 괄호가 있으면 앞부분만 잘라서 깔끔한 한 줄 완성
    const parts = targetLine.split(/[,;\(]/);
    if (parts[0] && parts[0].trim().length >= 6 && parts[0].trim().length <= 30) {
      return parts[0].trim();
    }
    return targetLine.substring(0, 28).trim();
  }

  return targetLine.length >= 4 ? targetLine : '청년 맞춤 혜택 지원';
}

// ─────────────────────────────────────────────
// 소득 조건 파싱 (만원 단위로 반환)
// ─────────────────────────────────────────────
function parseMaxIncome(earnMaxAmt: string, earnCndSeCd: string, earnEtcCn: string): number {
  // 0043003 = 소득 무관
  if (earnCndSeCd === '0043003') return 0;
  if (!earnMaxAmt || earnMaxAmt === '0') {
    if (earnEtcCn) {
      const pctMatch = earnEtcCn.match(/(\d+)\s*%/);
      if (pctMatch) {
        const pct = parseInt(pctMatch[1], 10);
        // 1인 가구 중위소득 약 234만원 기준
        return Math.round(234 * pct / 100);
      }
    }
    return 0;
  }
  const raw = parseInt(earnMaxAmt, 10);
  if (isNaN(raw)) return 0;
  // API가 원 단위인 경우 만원으로 변환
  return raw >= 100000 ? Math.round(raw / 10000) : raw;
}

// ─────────────────────────────────────────────
// AI 추천 이유 생성
// ─────────────────────────────────────────────
function buildReasons(item: YouthPolicyApiItem, regions: string[]): string[] {
  const reasons: string[] = [];
  const minAge = parseInt(item.sprtTrgtMinAge, 10) || 19;
  const maxAge = parseInt(item.sprtTrgtMaxAge, 10) || 34;
  reasons.push(`만 ${minAge}세~${maxAge}세 청년 대상 혜택으로 연령 조건을 확인하세요.`);
  if (regions.includes('전국') || regions.length === 0) {
    reasons.push('전국 어디서나 거주지 제한 없이 신청 가능합니다.');
  } else {
    reasons.push(`${regions.join(', ')} 거주 청년만 신청 가능한 지역 특화 혜택입니다.`);
  }
  if (item.addAplyQlfcCndCn && item.addAplyQlfcCndCn.trim() !== '' && item.addAplyQlfcCndCn.trim() !== '-') {
    const cond = item.addAplyQlfcCndCn.trim().split(/\r?\n/)[0];
    reasons.push(cond.substring(0, 80));
  } else if (item.plcyKywdNm && item.plcyKywdNm.trim() !== '') {
    reasons.push(`관련 키워드: ${item.plcyKywdNm}`);
  }
  return reasons.slice(0, 3);
}

// ─────────────────────────────────────────────
// API Item → 내부 Policy 타입 변환
export function mapApiItemToPolicy(item: YouthPolicyApiItem): Policy {
  const ddayLabel = calcDdayLabel(item);
  let endDate = normalizeDate(item.bizPrdEndYmd);
  if (!endDate) {
    const title = item.plcyNm || '';
    const aplyYmd = item.aplyYmd || '';
    const bizEtc = item.bizPrdEtcCn || '';
    const expln = item.plcyExplnCn || '';
    const aplyMthd = item.plcyAplyMthdCn || '';
    const combinedText = `${title} ${aplyYmd} ${bizEtc} ${expln} ${aplyMthd}`;
    const datesMatch = combinedText.match(/\d{4}[.\-\/]\d{1,2}[.\-\/]\d{1,2}/g);
    if (datesMatch && datesMatch.length > 0) {
      const parsedDates = datesMatch.map(dStr => {
        const parts = dStr.replace(/\./g, '-').replace(/\//g, '-').split('-');
        const y = parts[0];
        const m = parts[1].padStart(2, '0');
        const d = parts[2].padStart(2, '0');
        return `${y}-${m}-${d}`;
      }).sort();
      endDate = parsedDates[parsedDates.length - 1];
    }
  }
  const startDate = normalizeDate(item.bizPrdBgngYmd);
  const { regions, districts } = zipCdToRegion(
    item.zipCd,
    item.plcyNm,
    `${item.operInstCdNm} ${item.sprvsnInstCdNm} ${item.addAplyQlfcCndCn}`
  );
  const minAge = parseInt(item.sprtTrgtMinAge, 10) || 19;
  const maxAge = parseInt(item.sprtTrgtMaxAge, 10) || 34;
  const officialUrl =
    (item.aplyUrlAddr && item.aplyUrlAddr.trim()) ||
    (item.refUrlAddr1 && item.refUrlAddr1.trim()) ||
    'https://www.youthcenter.go.kr';

  return {
    id: item.plcyNo,
    title: cleanPolicyTitle(item.plcyNm),
    category: mapCategory(item.lclsfNm, item.mclsfNm, item.plcyNm),
    summary: (item.plcyExplnCn?.trim() || item.plcySprtCn?.trim() || '정책 설명을 확인해 주세요.').substring(0, 200),
    amountSummary: parseAmountSummary(item.plcySprtCn),
    amountValue: parseAmountValue(item.plcySprtCn),
    ddayLabel,
    ddayDate: endDate || (ddayLabel === '마감됨' ? '마감' : '상시'),
    startDate: startDate || new Date().toISOString().split('T')[0],
    applicationPeriod: buildApplicationPeriod(item),
    officialUrl,
    agencyName: item.sprvsnInstCdNm || item.operInstCdNm || '주관기관 확인',
    minAge,
    maxAge,
    targetRegions: regions,
    targetDistricts: districts,
    targetJobs: [],
    maxIncome: parseMaxIncome(item.earnMaxAmt, item.earnCndSeCd, item.earnEtcCn),
    reasons: buildReasons(item, regions),
    requiredDocs: parseRequiredDocs(item.sbmsnDcmntCn),
    timeline: parseTimeline(item.plcyAplyMthdCn),
  };
}

// ─────────────────────────────────────────────
// API 호출 함수
// ─────────────────────────────────────────────
export interface FetchPoliciesOptions {
  pageNum?: number;
  pageSize?: number;
  plcyNm?: string;
  lclsfNm?: string;
  zipCd?: string;
}

// ─────────────────────────────────────────────
// 시도명 → API zipCd 앞 2자리 매핑
// ─────────────────────────────────────────────
const REGION_TO_ZIP_PREFIX: Record<string, string> = {
  '서울특별시': '11',
  '부산광역시': '26',
  '대구광역시': '27',
  '인천광역시': '28',
  '광주광역시': '29',
  '대전광역시': '30',
  '울산광역시': '31',
  '세종특별자치시': '36',
  '경기도': '41',
  '강원특별자치도': '42',
  '충청북도': '43',
  '충청남도': '44',
  '전라북도': '45',
  '전라남도': '46',
  '경상북도': '47',
  '경상남도': '48',
  '제주특별자치도': '50',
};

// 관심사 → API 대분류명 매핑
const INTERESTS_TO_LCLSF: Record<string, string> = {
  '취업': '일자리',
  '주거': '주거',
  '금융': '금융',
  '교육': '교육',
  '문화': '문화',
  '건강': '복지·건강',
  '창업': '창업',
  '복지': '복지·건강',
};

/**
 * 유저 프로필로부터 온통청년 API 요청 파라미터를 생성합니다.
 */
import { POLICIES } from '../data/policies';

/**
 * 유저 프로필로부터 온통청년 API 요청 파라미터를 생성합니다.
 * 전체 카테고리(취업, 주거, 금융, 교통 등)의 정책을 풍부하게 로드하기 위해 lclsfNm 제한을 해제하고 100건을 요청합니다.
 */
export function buildApiParamsFromProfile(profile: UserProfile): FetchPoliciesOptions {
  const zipPrefix = profile.regionProvince ? REGION_TO_ZIP_PREFIX[profile.regionProvince] : undefined;
  const zipCd = zipPrefix ? zipPrefix : undefined;

  return { zipCd, pageSize: 100 };
}

/**
 * 지역 prefix 키 반환 (캐시 키 용도)
 */
export function getRegionKey(province: string): string {
  return REGION_TO_ZIP_PREFIX[province] || 'all';
}

import customPolicyJson from '../data/customPolicyData.json';

/**
 * 커스텀 셋에 들어있는 실제 정책 데이터 6종 변환
 */
export function getCustomPolicies(): Policy[] {
  const list = (customPolicyJson as any)?.result?.youthPolicyList || [];
  return list.map(mapApiItemToPolicy);
}

export async function fetchPoliciesFromApi(options: FetchPoliciesOptions = {}): Promise<Policy[]> {
  const { pageNum = 1, pageSize = 100, plcyNm, lclsfNm, zipCd } = options;

  // 1. 커스텀 데이터셋 및 기본 대표 데이터셋 변환
  const customPolicies = getCustomPolicies();
  const staticPolicies = POLICIES || [];

  // 2. 온통청년 외부 API 호출 (Vercel 프록시 및 CORS 폴백 엔드포인트 지원)
  let apiPolicies: Policy[] = [];
  
  const params = new URLSearchParams({
    apiKeyNm: API_KEY,
    pageNum: String(pageNum),
    pageSize: String(pageSize),
    rtnType: 'json',
  });
  if (plcyNm) params.set('plcyNm', plcyNm);
  if (lclsfNm) params.set('lclsfNm', lclsfNm);
  if (zipCd) params.set('zipCd', zipCd + '000');

  const queryString = params.toString();

  const targetEndpoints = [
    `${BASE_URL}?${queryString}`,
    `https://corsproxy.io/?${encodeURIComponent('https://www.youthcenter.go.kr/go/ythip/getPlcy?' + queryString)}`,
    `https://www.youthcenter.go.kr/go/ythip/getPlcy?${queryString}`
  ];

  for (const url of targetEndpoints) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const data: ApiResponse = await res.json();
        const list = data?.result?.youthPolicyList ?? [];
        if (list.length > 0) {
          apiPolicies = list.map(mapApiItemToPolicy);
          break;
        }
      }
    } catch (e) {
      console.warn(`[온통청년 API 시도 실패 (${url})]:`, e);
    }
  }

  // 3. 정적 대표 데이터 + 커스텀 데이터셋 + 외부 API 정책 3원 병합 (ID 중복 제거)
  const combinedMap = new Map<string, Policy>();
  for (const p of [...staticPolicies, ...customPolicies, ...apiPolicies]) {
    combinedMap.set(p.id, p);
  }

  return Array.from(combinedMap.values());
}
