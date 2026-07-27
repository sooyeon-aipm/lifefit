import React, { useState } from 'react';
import { Bookmark, Sparkles, ChevronRight, Search, X } from 'lucide-react';
import { Policy, UserProfile } from '../types';
import { diagnosePolicy } from '../data/policies';

interface HomeFeedProps {
  policies: Policy[];
  policiesLoading?: boolean;
  profile: UserProfile;
  scrappedPolicyIds: string[];
  onToggleScrap: (policyId: string) => void;
  onSelectPolicy: (policy: Policy) => void;
  onNavigateToMyPage: () => void;
  onOpenIncomeModal: () => void;
}

export default function HomeFeed({
  policies,
  policiesLoading = false,
  profile,
  scrappedPolicyIds,
  onToggleScrap,
  onSelectPolicy,
  onNavigateToMyPage,
  onOpenIncomeModal
}: HomeFeedProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 1. 모든 정책에 매칭률 계산 (Potens.ai AI 스코어가 있으면 우선 적용)
  const diagnosedPolicies = policies.map(policy => {
    const diagnosis = diagnosePolicy(policy, {
      age: profile.age || 25,
      regionProvince: profile.regionProvince || '서울특별시',
      regionDistrict: profile.regionDistrict || '관악구',
      jobStatus: profile.jobStatus || '취준생',
      incomeRange: profile.incomeRange || 140
    });
    const aiScore = (policy as any).aiMatchScore;
    const effectiveMatchRate = typeof aiScore === 'number' ? aiScore : diagnosis.matchRate;
    return {
      ...policy,
      diagnosis: {
        ...diagnosis,
        matchRate: effectiveMatchRate
      },
      aiReason: (policy as any).aiReason || ''
    };
  });

  // 유저 거주지 기반 지역 및 자치구 정밀 필터링 (강남구 거주 시 중랑구 전용 정책 완벽 제어)
  const userProvince = profile.regionProvince;
  const userDistrict = profile.regionDistrict;
  let regionFiltered = diagnosedPolicies;
  if (userProvince && userProvince.trim() !== '') {
    const matchedList = diagnosedPolicies.filter(p => {
      if (!p.targetRegions || p.targetRegions.length === 0) return true;
      const isGlobal = p.targetRegions.includes('전국');
      const isProvinceMatch = isGlobal || p.targetRegions.includes(userProvince);
      if (!isProvinceMatch) return false;

      // 자치구/시군구 세부 제한이 있는 정책인 경우 (예: 중랑구 전용)
      if (p.targetDistricts && p.targetDistricts.length > 0 && userDistrict) {
        return p.targetDistricts.includes(userDistrict);
      }
      return true;
    });
    if (matchedList.length > 0) {
      regionFiltered = matchedList;
    }
  }

  // 마감된 공고 및 자격 요건 미충족 공고(hasFail === true) 사전 완벽 차단 (요청사항: 조건 미충족 정책은 추천에서 아예 제외)
  const activeOnly = regionFiltered.filter(p => p.ddayLabel !== '마감됨' && !p.diagnosis.hasFail);

  // 2. 카테고리 및 검색 필터링
  let filtered = activeOnly;
  if (selectedCategory !== '전체') {
    filtered = activeOnly.filter(p => p.category === selectedCategory);
  }
  if (searchQuery.trim() !== '') {
    const query = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(query) || 
      p.amountSummary.toLowerCase().includes(query) ||
      (p.agencyName && p.agencyName.toLowerCase().includes(query))
    );
  }

  // 매칭률 기준 내림차순 정렬 (적합도 높은 순)
  const sortedPolicies = [...filtered].sort((a, b) => {
    return b.diagnosis.matchRate - a.diagnosis.matchRate;
  });

  // 3. 통계 데이터 계산 (실제 유저 피드에 노출되는 activeOnly 추천 정책 리스트 기준 100% 수치 동기화)
  const eligiblePolicies = activeOnly.filter(p => !p.diagnosis.hasFail);
  const eligibleCount = eligiblePolicies.length;
  
  // 예상 혜택 합계 (순수 지원금/수당/할인 혜택만 합산, 대출 상환금은 제외)
  const totalEstimatedAmount = eligiblePolicies
    .filter(p => !p.isLoan && !p.title.includes('대출'))
    .reduce((sum, p) => sum + (p.amountValue || 0), 0);

  // 이번주 마감 건수 (상시 제외, D-7 이내 마감)
  const expiringThisWeekCount = activeOnly.filter(p => {
    if (p.ddayDate === '상시' || !p.ddayLabel.includes('D-')) return false;
    const days = parseInt(p.ddayLabel.replace('D-', ''), 10);
    return !isNaN(days) && days <= 7;
  }).length;

  return (
    <div className="flex-1 bg-[#F8FAFC] pb-12 animate-fade-up">
      
      {/* 1. Greeting Bar (Precisely matching screenshot 2) */}
      <div className="px-5 pt-5 pb-3">
        <h2 className="text-[24px] font-[900] text-slate-900 tracking-tight flex items-center gap-1.5">
          안녕하세요, {profile.name}님 <span className="animate-pulse">👏</span>
        </h2>
        <p className="text-[13.5px] text-slate-500 font-[600] mt-1">
          AI가 분석한 {profile.name}님의 맞춤 혜택 리스트입니다.
        </p>
      </div>

      {/* 2. AI 혜택 리포트 카드 (Precisely matching screenshot 2) */}
      <div className="px-5 mb-6">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#4F7CF7] via-[#4F7CF7] to-[#365EC9] text-white p-5 rounded-[24px] shadow-custom-md">
          {/* Decorative Circle Graphic */}
          <div className="absolute right-[-20px] bottom-[-20px] w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
          
          <div className="flex items-center gap-1 text-white/90 text-[12px] font-[800] tracking-wider mb-4">
            <Sparkles className="w-4 h-4 fill-white/10" />
            AI 혜택 리포트
          </div>

          <div className="grid grid-cols-3 gap-2 divide-x divide-white/15 text-center">
            <div className="flex flex-col items-center">
              <span className="text-[12.5px] text-white/80 font-[600] mb-1">신청 가능</span>
              <span className="text-[20px] font-[900] tracking-tight text-white">
                {eligibleCount}개
              </span>
            </div>
            <div className="flex flex-col items-center px-1">
              <span className="text-[12.5px] text-white/80 font-[600] mb-1">예상 혜택</span>
              <span className="text-[19px] font-[900] text-[#FFE600] tracking-tight leading-none block">
                {totalEstimatedAmount.toLocaleString()}
              </span>
              <span className="text-[11px] text-white/90 font-[700] mt-0.5">원</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[12.5px] text-white/80 font-[600] mb-1">이번주 마감</span>
              <span className="text-[20px] font-[900] text-rose-200 tracking-tight">
                {expiringThisWeekCount}건
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-5. 정책 검색 바 (IA의 검색 흐름 반영) */}
      <div className="px-5 mb-5">
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="정책명, 지원 혜택, 주관 기관을 검색해 보세요..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-100/90 rounded-full pl-11 pr-11 py-3 text-[13px] font-[600] text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#4F7CF7]/40 focus:ring-2 focus:ring-[#4F7CF7]/5 shadow-custom-sm transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3. AI 맞춤 추천 정책 타이틀 */}
      <div className="px-5 mb-4 flex items-center justify-between">
        <h3 className="text-[17px] font-[900] text-slate-800 tracking-tight">
          AI 맞춤 추천 정책
        </h3>
        <span className="text-[12px] font-[600] text-slate-400">
          적합도 높은 순
        </span>
      </div>

      {/* 4. 카테고리 필터 칩 (마우스 휠 및 마우스 드래그 가로 스크롤 완전 지원) */}
      <div
        onWheel={(e) => {
          if (e.deltaY !== 0) {
            e.currentTarget.scrollLeft += e.deltaY;
          }
        }}
        onMouseDown={(e) => {
          const el = e.currentTarget;
          el.dataset.isDown = 'true';
          el.dataset.startX = String(e.pageX - el.offsetLeft);
          el.dataset.scrollLeft = String(el.scrollLeft);
        }}
        onMouseLeave={(e) => { e.currentTarget.dataset.isDown = 'false'; }}
        onMouseUp={(e) => { e.currentTarget.dataset.isDown = 'false'; }}
        onMouseMove={(e) => {
          const el = e.currentTarget;
          if (el.dataset.isDown !== 'true') return;
          e.preventDefault();
          const x = e.pageX - el.offsetLeft;
          const walk = (x - Number(el.dataset.startX)) * 1.5;
          el.scrollLeft = Number(el.dataset.scrollLeft) - walk;
        }}
        className="px-5 mb-4 overflow-x-auto scrollbar-none flex gap-2 select-none cursor-grab active:cursor-grabbing touch-pan-x"
      >
        {[
          { label: '✨ 전체', value: '전체' },
          { label: '💼 취업', value: '취업' },
          { label: '🎓 교육', value: '교육' },
          { label: '🚍 교통', value: '교통' },
          { label: '🏠 주거', value: '주거' },
          { label: '💰 금융', value: '금융' },
          { label: '🚀 창업', value: '창업' },
          { label: '❤️ 복지', value: '복지' },
          { label: '🎭 문화', value: '문화' },
          { label: '🏃 건강', value: '건강' },
          { label: '🌱 자기계발', value: '자기계발' }
        ].map(cat => {
          const isSelected = selectedCategory === cat.value;
          return (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-[15px] py-2.5 rounded-full text-[13px] font-[700] shrink-0 transition-premium active-scale cursor-pointer shadow-custom-sm ${
                isSelected
                  ? 'bg-[#4F7CF7] text-white'
                  : 'bg-white border border-slate-100 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 5. 피드 카드 리스트 */}
      {policiesLoading ? (
        /* 로딩 스켈레톤 */
        <div className="px-5 space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white border border-slate-100 rounded-[24px] p-5 shadow-custom-sm animate-pulse">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-6 w-16 bg-slate-100 rounded-full" />
                <div className="h-6 w-20 bg-slate-100 rounded-full" />
                <div className="h-6 w-12 bg-rose-50 rounded-full ml-auto" />
              </div>
              <div className="h-5 bg-slate-100 rounded-lg w-3/4 mb-2" />
              <div className="h-4 bg-blue-50 rounded-lg w-1/2 mb-3" />
              <div className="bg-slate-50 rounded-[16px] p-4 space-y-2">
                <div className="h-3 bg-slate-100 rounded w-4/5" />
                <div className="h-3 bg-slate-100 rounded w-3/5" />
              </div>
            </div>
          ))}
          <p className="text-center text-[12px] text-slate-400 font-[600] pt-2">
            🔄 온통청년 실데이터 로딩 중...
          </p>
        </div>
      ) : sortedPolicies.length === 0 ? (
        <div className="mx-5 bg-white border border-slate-100 rounded-[24px] p-8 text-center shadow-sm">
          <p className="text-[32px] mb-3">🔍</p>
          <p className="text-[14px] font-bold text-slate-800">현재 조건에 맞는 혜택이 없어요.</p>
          <button
            onClick={onNavigateToMyPage}
            className="mt-4 px-4 py-2.5 bg-[#4F7CF7] text-white text-[13px] font-bold rounded-xl shadow-md cursor-pointer"
          >
            프로필 설정하러 가기
          </button>
        </div>
      ) : (
        <div className="px-5 space-y-4">
          {sortedPolicies.map(policy => {
            const isScrapped = scrappedPolicyIds.includes(policy.id);
            const { matchRate, hasFail } = policy.diagnosis;

            const CATEGORY_EMOJI_MAP: Record<string, string> = {
              '주거': '🏠',
              '금융': '💰',
              '취업': '💼',
              '교통': '🚍',
              '교육': '🎓',
              '창업': '🚀',
              '복지': '❤️',
              '문화': '🎭',
              '건강': '🏃',
              '자기계발': '🌱',
            };
            const categoryEmoji = CATEGORY_EMOJI_MAP[policy.category] || '✨';

            return (
              <div
                key={policy.id}
                onClick={() => onSelectPolicy(policy)}
                className="group relative bg-white border border-slate-100/80 rounded-[24px] p-5 shadow-custom-sm hover:translate-y-[-2px] hover:shadow-custom-md hover:border-[#4F7CF7]/20 transition-premium cursor-pointer flex flex-col"
              >
                {/* Upper line: Category Tag & Match Rate Badge */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-1 rounded-full bg-[#EDF4FF] text-[#4F7CF7] text-[11.5px] font-[800]">
                      {categoryEmoji} {policy.category}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-[800] ${
                      hasFail 
                        ? 'bg-slate-100 text-slate-500' 
                        : matchRate >= 90 
                          ? 'bg-[#E6F8F1] text-[#30C48D]' 
                          : 'bg-amber-50 text-amber-600'
                    }`}>
                      ✨ 적합도 {matchRate}%
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-100 text-rose-500 text-[11.5px] font-[800]">
                      {policy.ddayLabel}
                    </span>
                  </div>

                  {/* Bookmark Option */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleScrap(policy.id);
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-premium ${
                      isScrapped 
                        ? 'bg-amber-50 text-amber-500' 
                        : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                    } cursor-pointer`}
                  >
                    <Bookmark className={`w-4 h-4 ${isScrapped ? 'fill-amber-500' : ''}`} />
                  </button>
                </div>

                {/* Policy Core Information */}
                <h4 className="text-[16px] font-[850] text-slate-900 leading-snug">
                  {policy.title}
                </h4>
                
                {/* Benefit Amount (Styled in blue matching screenshot 2) */}
                <p className="text-[14px] font-[700] text-[#4F7CF7] mt-1">
                  {policy.amountSummary}
                </p>

                {/* 자격 조건 검증 요약 박스 */}
                <div className="bg-[#F8FAFC] rounded-[16px] p-4 space-y-1.5 mt-3">
                  <div className="flex items-start gap-1.5">
                    <span className={`font-bold text-[12.5px] leading-tight shrink-0 ${policy.diagnosis.ageStatus === 'X' ? 'text-rose-500' : 'text-[#64748B]'}`}>
                      {policy.diagnosis.ageStatus === 'X' ? '✕' : '✓'}
                    </span>
                    <p className={`text-[12.5px] font-[600] leading-snug ${policy.diagnosis.ageStatus === 'X' ? 'text-rose-600' : 'text-slate-600'}`}>
                      만 {policy.minAge}~{policy.maxAge}세 연령 기준 {policy.diagnosis.ageStatus === 'X' ? '미달' : '충족'} (만 {profile.age || 25}세)
                    </p>
                  </div>

                  <div className="flex items-start gap-1.5">
                    <span className={`font-bold text-[12.5px] leading-tight shrink-0 ${policy.diagnosis.regionStatus === 'X' ? 'text-rose-500' : 'text-[#64748B]'}`}>
                      {policy.diagnosis.regionStatus === 'X' ? '✕' : '✓'}
                    </span>
                    <p className={`text-[12.5px] font-[600] leading-snug ${policy.diagnosis.regionStatus === 'X' ? 'text-rose-600' : 'text-slate-600'}`}>
                      {policy.diagnosis.regionStatus === 'X'
                        ? `${policy.targetRegions.join(', ')} 대상 (거주지 미해당)`
                        : `${profile.regionProvince || '서울특별시'} ${profile.regionDistrict || '강남구'} 거주지 요건 충족`}
                    </p>
                  </div>

                  {policy.maxIncome > 0 && (
                    <div className="flex items-start gap-1.5">
                      <span className={`font-bold text-[12.5px] leading-tight shrink-0 ${policy.diagnosis.incomeStatus === 'X' ? 'text-rose-500' : 'text-[#64748B]'}`}>
                        {policy.diagnosis.incomeStatus === 'X' ? '✕' : '✓'}
                      </span>
                      <p className={`text-[12.5px] font-[600] leading-snug ${policy.diagnosis.incomeStatus === 'X' ? 'text-rose-600' : 'text-slate-600'}`}>
                        가구소득 제한 요건 ({policy.maxIncome}만원 이하) {policy.diagnosis.incomeStatus === 'X' ? '초과' : '합치'}
                      </p>
                    </div>
                  )}
                </div>

                {/* raised 자세히 보기 to reduce white space */}
                <div className="mt-3 flex items-center justify-end">
                  <div className="flex items-center gap-0.5 text-[#4F7CF7] text-[12.5px] font-[800] hover:underline">
                    자세히 보기
                    <ChevronRight className="w-3.5 h-3.5 stroke-[2.8]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
