import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, Share2, Bookmark, CheckCircle2, FileText, Calendar, 
  Send, ExternalLink, ArrowRight, Check, Sparkles, MapPin, Info, X
} from 'lucide-react';
import { Policy, UserProfile } from '../types';
import { diagnosePolicy } from '../data/policies';

interface PolicyDetailProps {
  policy: Policy;
  profile: UserProfile;
  isScrapped: boolean;
  onToggleScrap: () => void;
  onBack: () => void;
  onUpdateProfile: (updated: UserProfile) => void;
  onApplyComplete: () => void;
  similarPolicies: Policy[];
  onSelectSimilarPolicy: (p: Policy) => void;
}

export default function PolicyDetail({
  policy,
  profile,
  isScrapped,
  onToggleScrap,
  onBack,
  onUpdateProfile,
  onApplyComplete,
  similarPolicies,
  onSelectSimilarPolicy
}: PolicyDetailProps) {
  
  // 인앱 브라우저 (신청 웹뷰) 상태
  const [showInAppBrowser, setShowInAppBrowser] = useState(false);
  const [browserStep, setBrowserStep] = useState<number>(1);
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);

  // 실시간 자격 진단 계산
  const diagnosis = diagnosePolicy(policy, {
    age: profile.age || 25,
    regionProvince: profile.regionProvince || '서울특별시',
    regionDistrict: profile.regionDistrict || '강남구',
    jobStatus: profile.jobStatus || '취준생',
    incomeRange: profile.incomeRange || 140
  });

  const { matchRate, hasFail } = diagnosis;
  const aiReason = (policy as any).aiReason || '';

  // 해당 정책 주관처 공식 홈페이지 외부 URL 새 창 열기
  const handleOpenBrowser = () => {
    if (policy.ddayLabel === '마감됨') {
      alert('신청 기간이 아닙니다.');
      return;
    }
    const targetUrl = policy.officialUrl || 'https://www.youthcenter.go.kr';
    window.open(targetUrl, '_blank');
    setShowConfirmPopup(true);
  };

  // 가상 신청 완료
  const handleBrowserSubmit = () => {
    setBrowserStep(3);
  };

  // 인앱 브라우저 종료
  const handleCloseBrowser = (completed: boolean) => {
    setShowInAppBrowser(false);
    setShowConfirmPopup(true);
  };

  // 신청 확인 팝업 확정
  const handleConfirmApply = (completed: boolean) => {
    setShowConfirmPopup(false);
    if (completed) {
      onApplyComplete();
    }
  };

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
    <div className="flex-1 bg-[#F8FAFC] pb-10 flex flex-col min-h-full animate-fade-up">
      
      {/* 1. Header Bar: App.tsx에서 렌더링되므로, detail 자체의 콘텐츠만 유려하게 스크롤 영역에 배열합니다 */}
      <div className="flex-1 overflow-y-auto scrollbar-none px-5 py-4 space-y-5">
        
        {/* 2. Main Detail Header Card (Precisely matching screenshot 3) */}
        <div className="bg-white border border-slate-100 rounded-[28px] p-5 shadow-custom-sm flex flex-col items-center text-center">
          
          {/* Category Tag */}
          <span className="px-3.5 py-1.5 rounded-full bg-[#EDF4FF] text-[#4F7CF7] text-[11.5px] font-[800] mb-3">
            {categoryEmoji} {policy.category}
          </span>
          
          {/* Title */}
          <h2 className="text-[20px] font-[900] text-slate-900 leading-snug tracking-tight max-w-[90%]">
            {policy.title}
          </h2>

          {/* AI Match Ring (Exactly styled to matching ring in screenshot 3) */}
          <div className="relative w-[135px] h-[135px] my-5.5 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="67.5"
                cy="67.5"
                r="54"
                className="stroke-slate-100 fill-transparent"
                strokeWidth="8"
              />
              <circle
                cx="67.5"
                cy="67.5"
                r="54"
                className="fill-transparent stroke-[#4F7CF7] transition-all duration-1000 ease-out"
                strokeWidth="8"
                strokeDasharray="339.3"
                strokeDashoffset={339.3 - (339.3 * (matchRate / 100))}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-[28px] font-[900] text-[#4F7CF7] tracking-tight">
                {matchRate}%
              </span>
              <span className="text-[10px] text-slate-400 font-[800] tracking-wider uppercase mt-[-1px]">
                AI 적합도
              </span>
            </div>
          </div>

          {/* Grid Info Boxes */}
          <div className="grid grid-cols-2 gap-3.5 w-full">
            <div className="bg-[#FAFBFD]/90 rounded-[20px] p-4 text-center border border-slate-100/60 shadow-custom-sm">
              <span className="text-[11.5px] text-slate-400 font-[700] block mb-1">예상 지원 혜택</span>
              <span className="text-[13px] font-[800] text-[#4F7CF7] leading-tight">
                {policy.amountSummary}
              </span>
            </div>
            <div className="bg-[#FAFBFD]/90 rounded-[20px] p-4 text-center border border-slate-100/60 shadow-custom-sm">
              <span className="text-[11.5px] text-slate-400 font-[700] block mb-1">신청 마감일</span>
              <span className={`text-[13px] font-[800] leading-tight ${
                policy.ddayLabel === '마감됨' ? 'text-slate-400' :
                policy.ddayLabel === '상시' ? 'text-emerald-500' : 'text-rose-500'
              }`}>
                {policy.ddayLabel === '상시' ? '상시 모집' :
                 policy.ddayLabel === '마감됨' ? '마감됨' :
                 `${policy.ddayLabel} 마감임박`}
              </span>
            </div>
          </div>
        </div>

        {/* 2.5 Potens AI 추천 분석 사유 카드 */}
        {aiReason ? (
          <div className="bg-gradient-to-r from-[#EDF4FF] via-[#F0F5FF] to-[#EBF2FF] border border-[#4F7CF7]/30 rounded-[28px] p-5 shadow-custom-sm space-y-2">
            <div className="flex items-center gap-2 font-[900] text-[#4F7CF7] text-[15px]">
              <div className="w-6 h-6 rounded-full bg-[#4F7CF7]/10 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-[#4F7CF7] fill-[#4F7CF7]/20" />
              </div>
              AI 맞춤 추천 분석 사유
            </div>
            <p className="text-[13.5px] text-slate-700 font-[700] leading-relaxed pl-1 pt-1">
              {aiReason}
            </p>
          </div>
        ) : null}

        {/* 3. 자격 조건 세부 판정 리포트 Card */}
        <div className="bg-white border border-slate-100 rounded-[28px] p-5 shadow-custom-sm space-y-4">
          <div className="flex items-center gap-2 font-[900] text-slate-800 text-[15.5px]">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${hasFail ? 'bg-rose-100' : 'bg-[#E6F8F1]'}`}>
              {hasFail ? (
                <X className="w-3.5 h-3.5 stroke-[3] text-rose-500" />
              ) : (
                <Check className="w-3.5 h-3.5 stroke-[3] text-[#30C48D]" />
              )}
            </div>
            자격 조건 검증 리포트
          </div>

          {/* Dotted Divided Checklists */}
          <div className="space-y-3 pt-1">
            <div className="flex items-start gap-2.5 pb-3 border-b border-dashed border-slate-100">
              {diagnosis.ageStatus === 'X' ? (
                <X className="w-4 h-4 text-rose-500 stroke-[2.8] shrink-0 mt-0.5" />
              ) : (
                <Check className="w-4 h-4 text-[#30C48D] stroke-[2.8] shrink-0 mt-0.5" />
              )}
              <span className={`text-[13px] font-[600] leading-snug ${diagnosis.ageStatus === 'X' ? 'text-rose-600' : 'text-slate-700'}`}>
                만 {policy.minAge}~{policy.maxAge}세 연령 기준 {diagnosis.ageStatus === 'X' ? '미달' : '충족'} (만 {profile.age || 25}세)
              </span>
            </div>

            <div className="flex items-start gap-2.5 pb-3 border-b border-dashed border-slate-100">
              {diagnosis.regionStatus === 'X' ? (
                <X className="w-4 h-4 text-rose-500 stroke-[2.8] shrink-0 mt-0.5" />
              ) : (
                <Check className="w-4 h-4 text-[#30C48D] stroke-[2.8] shrink-0 mt-0.5" />
              )}
              <span className={`text-[13px] font-[600] leading-snug ${diagnosis.regionStatus === 'X' ? 'text-rose-600' : 'text-slate-700'}`}>
                {diagnosis.regionStatus === 'X'
                  ? `${policy.targetRegions.join(', ')} 대상 정책 (거주지 미해당)`
                  : `${profile.regionProvince || '서울특별시'} ${profile.regionDistrict || '강남구'} 거주지 요건 충족`}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              {diagnosis.incomeStatus === 'X' ? (
                <X className="w-4 h-4 text-rose-500 stroke-[2.8] shrink-0 mt-0.5" />
              ) : (
                <Check className="w-4 h-4 text-[#30C48D] stroke-[2.8] shrink-0 mt-0.5" />
              )}
              <span className={`text-[13px] font-[600] leading-snug ${diagnosis.incomeStatus === 'X' ? 'text-rose-600' : 'text-slate-700'}`}>
                {policy.maxIncome > 0
                  ? `가구소득 제한 요건 (${policy.maxIncome}만원 이하) ${diagnosis.incomeStatus === 'X' ? '초과' : '합치'}`
                  : '소득 제한 없음 (누구나 신청 가능)'}
              </span>
            </div>
          </div>
        </div>

        {/* 4. 준비 서류 Card (Precisely matching screenshot 3 & 4) */}
        <div className="bg-white border border-slate-100 rounded-[28px] p-5 shadow-custom-sm space-y-4">
          <div className="flex items-center gap-2 font-[900] text-slate-800 text-[15.5px]">
            <FileText className="w-5 h-5 text-[#4F7CF7] fill-[#4F7CF7]/10" />
            준비 서류
          </div>

          {/* Horizontal Badges representing required docs */}
          <div className="flex flex-wrap gap-2 pt-1">
            {policy.requiredDocs.map((doc, idx) => (
              <div 
                key={idx}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#F1F5F9]/60 border border-transparent rounded-[12px] text-[12px] font-[700] text-slate-700 hover:bg-[#E2E8F0] transition-premium"
              >
                <FileText className="w-3.5 h-3.5 text-[#4F7CF7]" />
                {doc.name}
              </div>
            ))}
            {policy.requiredDocs.length === 3 && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-[#F1F5F9]/60 border border-transparent rounded-[12px] text-[12px] font-[700] text-slate-700">
                <FileText className="w-3.5 h-3.5 text-[#4F7CF7]" />
                소득증빙서류
              </div>
            )}
          </div>
        </div>

        {/* 5. 신청 기간 Card (Precisely matching screenshot 4) */}
        <div className="bg-white border border-slate-100 rounded-[28px] p-5 shadow-custom-sm space-y-3.5">
          <div className="flex items-center gap-2 font-[900] text-slate-800 text-[15.5px]">
            <Calendar className="w-5 h-5 text-orange-500" />
            신청 기간
          </div>
          <p className="text-[13.5px] text-slate-500 font-[700] pl-1 pt-0.5">
            {policy.applicationPeriod || '상시 모집'}
          </p>
          {policy.ddayLabel !== '상시' && policy.ddayLabel !== '마감됨' && (
            <span className="inline-block px-3 py-1 bg-rose-50 text-rose-500 text-[11.5px] font-[800] rounded-full">
              {policy.ddayLabel} 마감 임박
            </span>
          )}
          {policy.ddayLabel === '마감됨' && (
            <span className="inline-block px-3 py-1 bg-slate-100 text-slate-400 text-[11.5px] font-[800] rounded-full">
              신청 마감
            </span>
          )}
        </div>

        {/* 6. Action Button Group matching screenshot 4 */}
        <div className="pt-2 flex flex-col gap-3">
          <button
            onClick={handleOpenBrowser}
            className="w-full py-4 bg-[#4F7CF7] hover:bg-[#3B66DF] text-white text-[15.5px] font-[850] rounded-[16px] flex items-center justify-center gap-2 transition-premium active-scale shadow-custom-md cursor-pointer"
          >
            <ExternalLink className="w-[18px] h-[18px]" />
            신청하러 가기
          </button>
          
          <div className="flex gap-3">
            <button
              onClick={() => {
                onToggleScrap();
                alert('📅 관심 혜택으로 내 보관함에 등록 및 캘린더 자동 동기화되었습니다.');
              }}
              className="flex-1 py-3.5 bg-[#EDF4FF] hover:bg-[#DBE7FF] text-[#4F7CF7] text-[13.5px] font-[800] rounded-[16px] flex items-center justify-center gap-1.5 transition-premium active-scale cursor-pointer"
            >
              <Calendar className="w-4 h-4 stroke-[2.4]" />
              캘린더 등록
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('🔗 공유 링크가 클립보드에 복사되었습니다.');
              }}
              className="flex-1 py-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[13.5px] font-[800] rounded-[16px] flex items-center justify-center gap-1.5 transition-premium active-scale cursor-pointer"
            >
              <Share2 className="w-4 h-4 stroke-[2.4]" />
              공유하기
            </button>
          </div>
        </div>

        {/* 7. 비슷한 유형의 추천 정책 (Precisely matching screenshot 4) */}
        <div className="pt-4 pb-4">
          <div className="flex justify-between items-center mb-4 pl-1">
            <h4 className="text-[15.5px] font-[900] text-slate-800 tracking-tight">
              비슷한 유형의 추천 정책
            </h4>
            <span className="text-[11.5px] font-[700] text-slate-400">
              AI 연관 분석
            </span>
          </div>

          <div className="flex gap-3.5 overflow-x-auto pb-4 scrollbar-none px-0.5">
            {similarPolicies.map(sp => {
              const spEmoji = sp.category === '주거' ? '🏠' : sp.category === '금융' ? '💰' : sp.category === '취업' ? '💼' : '✨';
              return (
                <div
                  key={sp.id}
                  onClick={() => onSelectSimilarPolicy(sp)}
                  className="w-[210px] shrink-0 bg-white border border-slate-100/80 rounded-[20px] p-4 shadow-custom-sm hover:border-[#4F7CF7]/20 transition-premium cursor-pointer"
                >
                  <div className="mb-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#EDF4FF] text-[#4F7CF7] text-[10px] font-[800]">
                      {spEmoji} {sp.category}
                    </span>
                  </div>
                  <h5 className="text-[13.5px] font-[850] text-slate-800 truncate mt-1">
                    {sp.title}
                  </h5>
                  <p className="text-[12px] text-[#4F7CF7] font-[700] mt-2">
                    {sp.amountSummary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 8. Virtual In-App Browser Simulation (PRD & 기능명세 부합) */}
      {showInAppBrowser && (
        <div className="absolute inset-0 bg-slate-900 z-50 flex flex-col animate-fade-up">
          {/* Browser Header Bar */}
          <div className="h-14 bg-slate-800 px-4 flex items-center justify-between text-white border-b border-slate-700 select-none">
            <div className="flex items-center gap-2 max-w-[70%]">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-[12px] text-slate-300 truncate font-semibold ml-2">
                {policy.officialUrl}
              </span>
            </div>
            <button 
              onClick={() => handleCloseBrowser(browserStep === 3)} 
              className="text-slate-300 hover:text-white text-[13px] font-bold cursor-pointer"
            >
              종료 (X)
            </button>
          </div>

          {/* Browser Content */}
          <div className="flex-1 bg-[#F1F5F9] p-5 overflow-y-auto flex flex-col justify-between">
            {browserStep === 1 && (
              <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="text-center pb-4 border-b border-slate-100">
                    <span className="text-[10px] uppercase font-[800] tracking-wider text-[#4F7CF7] block">정부 복지 수혜 신청 포털</span>
                    <h3 className="text-[17px] font-[900] text-slate-800 mt-1">{policy.title} 공식 접수</h3>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl space-y-2 text-[12px] text-slate-600 font-semibold">
                    <p><b>🏢 주관처:</b> {policy.agencyName}</p>
                    <p><b>💰 지급 혜택:</b> {policy.amountSummary}</p>
                  </div>

                  <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-[12px] text-slate-500 leading-relaxed font-semibold">
                    💡 <b>신청 연동 팁:</b><br />
                    LifeFit을 통해 오신 것을 환영합니다! 작성 양식에 맞추어 정보를 제출하면 간편 전산 자격 검증이 시작됩니다.
                  </div>
                </div>

                <button
                  onClick={() => setBrowserStep(2)}
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[14px] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  온라인 신청 양식 작성하기 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {browserStep === 2 && (
              <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <h4 className="text-[15px] font-[800] text-slate-800 border-b border-slate-100 pb-2">
                    신청서 작성 (가상 데모)
                  </h4>

                  <div className="space-y-3 text-[12.5px] font-semibold">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">성명 및 주민등록번호</label>
                      <input 
                        type="text" 
                        value={`${profile.name} (만 ${profile.age}세)`} 
                        readOnly 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">관할 주민등록 거주지</label>
                      <input 
                        type="text" 
                        value={`${profile.regionProvince} ${profile.regionDistrict}`} 
                        readOnly 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">제출 서류 자동 연동 동의</label>
                      <div className="p-2.5 bg-emerald-50/30 border border-emerald-100/60 rounded-lg text-[11.5px] text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>주민등록등본 및 소득 확인 서류 자동 확인 동의됨</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleBrowserSubmit}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-[14px] cursor-pointer shadow-md"
                >
                  가상 온라인 신청서 최종 제출
                </button>
              </div>
            )}

            {browserStep === 3 && (
              <div className="bg-white rounded-2xl p-6 shadow-sm space-y-5 text-center flex-1 flex flex-col justify-between">
                <div className="my-auto space-y-3">
                  <span className="text-[44px] block">🎉</span>
                  <h4 className="text-[18px] font-[900] text-slate-800">정부 지원금 신청 접수 완료</h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed font-semibold">
                    정부 공식 자격 대조 및 소득 검증 연동 시스템에<br />
                    성공적으로 신청 데이터가 전달되었습니다.<br />
                    결과 심사는 약 2~4주가 소요됩니다.
                  </p>
                </div>

                <button
                  onClick={() => handleCloseBrowser(true)}
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[14px] cursor-pointer"
                >
                  확인하고 LifeFit 앱으로 복귀
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. Apply Complete Confirmation Popup (PRD 만족) */}
      {showConfirmPopup && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl w-full max-w-[340px] p-5 text-center shadow-2xl animate-fade-up">
            <span className="text-[34px] block mb-2">📋</span>
            <h4 className="text-[16px] font-[900] text-slate-800 leading-tight">
              신청을 완료하셨나요?
            </h4>
            <p className="text-[12.5px] text-slate-400 font-semibold mt-2.5 leading-relaxed">
              방금 진행하신 <b>{policy.title}</b> 신청 완료 내역을<br />
              LifeFit 보관함의 <b>내 혜택 관리</b> 파이프라인에 추가할까요?
            </p>

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => handleConfirmApply(false)}
                className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold rounded-xl text-[13px] cursor-pointer"
              >
                아니요, 아직이요
              </button>
              <button
                onClick={() => handleConfirmApply(true)}
                className="flex-1 py-3 bg-[#4F7CF7] hover:bg-[#3B66DF] text-white font-bold rounded-xl text-[13px] cursor-pointer shadow-md shadow-[#4F7CF7]/15"
              >
                네, 신청 완료했어요!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
