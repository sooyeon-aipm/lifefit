import React, { useState } from 'react';
import { 
  User, MapPin, Briefcase, Wallet, Sparkles, Settings, Bell, 
  MessageSquare, Shield, HelpCircle, ChevronRight, Bookmark, Coins, Trash2, FileEdit, X
} from 'lucide-react';
import { UserProfile, Policy, AppliedPolicy } from '../types';

interface MyPageViewProps {
  profile: UserProfile;
  policies: Policy[];
  scrappedPolicyIds: string[];
  appliedPolicies: AppliedPolicy[];
  onUpdateProfile: (updated: UserProfile) => void;
  onTriggerToast: (msg: string) => void;
  onToggleScrap: (policyId: string) => void;
  onUpdateAppliedStatus: (policyId: string, status: AppliedPolicy['status']) => void;
  onUpdateAppliedMemo: (policyId: string, memo: string) => void;
  onCancelApplication: (policyId: string) => void;
  onSelectPolicy: (policy: Policy) => void;
  onLogout?: () => void;
}

const REGIONS = [
  { province: '서울특별시', districts: ['강남구', '관악구', '마포구', '서대문구', '송파구', '종로구'] },
  { province: '경기도', districts: ['수원시', '성남시', '고양시', '용인시', '부천시', '안양시'] },
  { province: '부산광역시', districts: ['해운대구', '부산진구', '수영구', '동래구', '사하구'] },
  { province: '인천광역시', districts: ['연수구', '남동구', '부평구', '서구', '미추홀구'] },
  { province: '대구광역시', districts: ['수성구', '달서구', '중구', '동구'] },
  { province: '광주광역시', districts: ['서구', '남구', '북구', '광산구'] },
  { province: '대전광역시', districts: ['유성구', '서구', '중구', '동구'] },
  { province: '전국', districts: ['전체'] }
];

const JOB_STATUSES = ['취준생', '재직자', '창업자', '제한없음'];
const INTEREST_EMOJIS: Record<string, string> = {
  '주거': '🏠',
  '금융': '💰',
  '취업': '💼',
  '창업': '🚀',
  '교육': '🎓',
  '교통': '🚍',
  '복지': '❤️',
  '문화': '🎭',
  '건강': '🏃',
  '자기계발': '🌱'
};
const INTEREST_TAGS = ['주거', '금융', '취업', '창업', '교육', '교통', '복지', '문화', '건강', '자기계발'];

export default function MyPageView({ 
  profile, 
  policies,
  scrappedPolicyIds,
  appliedPolicies,
  onUpdateProfile, 
  onTriggerToast,
  onToggleScrap,
  onUpdateAppliedStatus,
  onUpdateAppliedMemo,
  onCancelApplication,
  onSelectPolicy,
  onLogout
}: MyPageViewProps) {
  // 메인 서브 탭 상태 (스크랩 관리, 신청 내역 두 개 기능 노출)
  const [activeSubTab, setActiveSubTab] = useState<'scrap' | 'apply'>('scrap');

  // 프로필 편집 모달 상태
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  // 1. 프로필 수정용 상태
  const [name, setName] = useState(profile.name);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [province, setProvince] = useState(profile.regionProvince);
  const [district, setDistrict] = useState(profile.regionDistrict);
  const [jobStatus, setJobStatus] = useState<UserProfile['jobStatus']>(profile.jobStatus);
  const [income, setIncome] = useState<string>(profile.incomeRange ? String(profile.incomeRange) : '');
  const [housing, setHousing] = useState<UserProfile['housingType']>(profile.housingType);
  const [household, setHousehold] = useState<UserProfile['householdType']>(profile.householdType);
  const [householdRole, setHouseholdRole] = useState<string>(profile.householdRole || '세대원');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile.interests || []);

  // 2. 스크랩 및 신청 관리용 로컬 편집 상태
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null);
  const [tempMemo, setTempMemo] = useState<string>('');

  const availableDistricts = REGIONS.find(r => r.province === province)?.districts || [];

  const handleInterestToggle = (tag: string) => {
    if (selectedInterests.includes(tag)) {
      setSelectedInterests(selectedInterests.filter(t => t !== tag));
    } else {
      setSelectedInterests([...selectedInterests, tag]);
    }
  };

  const calculateAge = (dateString: string) => {
    if (!dateString) return 0;
    const today = new Date();
    const birthDate = new Date(dateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const isFormValid = 
    name.trim() !== '' &&
    birthDate !== '' &&
    province !== '' &&
    district !== '' &&
    jobStatus !== '';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    const age = calculateAge(birthDate);
    const updated: UserProfile = {
      name: name.trim(),
      birthDate,
      age,
      regionProvince: province,
      regionDistrict: district,
      jobStatus,
      incomeRange: income ? Number(income) : 0,
      housingType: housing,
      householdType: household,
      householdRole: householdRole,
      interests: selectedInterests
    };

    onUpdateProfile(updated);
    onTriggerToast('🎉 내 프로필 조건이 성공적으로 변경되었습니다. 맞춤 혜택 알고리즘이 재배치됩니다.');
    setShowEditProfileModal(false);
  };

  // 3. 관심 혜택 (스크랩) 데이터 추출
  const scrappedPolicies = policies.filter(p => scrappedPolicyIds.includes(p.id));
  const sortedScrappedPolicies = [...scrappedPolicies].sort((a, b) => {
    const aIsExpired = a.ddayLabel === '마감됨';
    const bIsExpired = b.ddayLabel === '마감됨';
    if (aIsExpired && !bIsExpired) return 1;
    if (!aIsExpired && bIsExpired) return -1;
    return 0;
  });

  // 4. 신청 내역 데이터 추출
  const appliedList = appliedPolicies.map(ap => {
    const policy = policies.find(p => p.id === ap.policyId);
    return {
      ...ap,
      policy
    };
  }).filter(item => item.policy !== undefined) as (AppliedPolicy & { policy: Policy })[];

  // 5. 총 수혜 확정 금액 계산
  const totalBenefittedAmount = appliedList
    .filter(item => item.status === '수혜 중')
    .reduce((sum, item) => sum + item.policy.amountValue, 0);

  const handleEditMemoStart = (id: string, currentMemo: string) => {
    setEditingMemoId(id);
    setTempMemo(currentMemo);
  };

  const handleSaveMemo = (policyId: string) => {
    onUpdateAppliedMemo(policyId, tempMemo.trim());
    setEditingMemoId(null);
  };

  return (
    <div className="flex-1 bg-[#F8FAFC] pb-24 flex flex-col animate-[fadeUp_0.35s_cubic-bezier(0.16,1,0.3,1)_forwards] pt-4">
      {/* User Card Summary */}
      <div className="px-5 mb-4">
        <div className="bg-white border border-slate-100 rounded-[22px] p-4 flex items-center justify-between shadow-custom-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#EDF4FF] flex items-center justify-center text-[19px]">
              👤
            </div>
            <div>
              <h3 className="text-[14px] font-[800] text-slate-800">{profile.name}님</h3>
              <span className="text-[10.5px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md mt-0.5 inline-block">
                만 {profile.age}세 · {profile.regionProvince} 거주
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setName(profile.name);
                setBirthDate(profile.birthDate);
                setProvince(profile.regionProvince);
                setDistrict(profile.regionDistrict);
                setJobStatus(profile.jobStatus);
                setIncome(profile.incomeRange ? String(profile.incomeRange) : '');
                setHousing(profile.housingType);
                setHousehold(profile.householdType);
                setHouseholdRole(profile.householdRole || '세대원');
                setSelectedInterests(profile.interests || []);
                setShowEditProfileModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#EDF4FF] hover:bg-[#DCE7FF] text-[#4F7CF7] text-[11.5px] font-extrabold rounded-xl transition-all cursor-pointer"
            >
              <FileEdit className="w-3.5 h-3.5" />
              편집
            </button>
            {onLogout && (
              <button
                onClick={onLogout}
                className="px-3 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 text-[11.5px] font-extrabold rounded-xl transition-all cursor-pointer"
              >
                로그아웃
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 서브 탭 세그먼트 (스크랩 관리 | 신청 내역) */}
      <div className="px-5 mb-5">
        <div className="bg-white p-1 rounded-[16px] border border-slate-100 flex shadow-custom-sm">
          <button
            onClick={() => setActiveSubTab('scrap')}
            className={`flex-1 py-2.5 text-[12.5px] font-[800] text-center rounded-[12px] transition-all cursor-pointer ${
              activeSubTab === 'scrap'
                ? 'bg-[#4F7CF7] text-white shadow-custom-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            스크랩 관리 ({scrappedPolicies.length})
          </button>
          <button
            onClick={() => setActiveSubTab('apply')}
            className={`flex-1 py-2.5 text-[12.5px] font-[800] text-center rounded-[12px] transition-all cursor-pointer ${
              activeSubTab === 'apply'
                ? 'bg-[#4F7CF7] text-white shadow-custom-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            신청 내역 ({appliedList.length})
          </button>
        </div>
      </div>

      <div className="px-5 space-y-4 overflow-y-auto max-h-[600px] pb-4">
        
        {/* TAB 2: 스크랩 관리 (북마크 관심 혜택 목록) */}
        {activeSubTab === 'scrap' && (
          <div className="space-y-4 animate-fade-up">
            {sortedScrappedPolicies.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-[24px] p-8 text-center shadow-custom-sm">
                <span className="text-[34px] block mb-2">⭐</span>
                <p className="text-[14px] font-[800] text-slate-800">관심 혜택 보관함이 비어있어요.</p>
                <p className="text-[11.5px] text-slate-400 font-[600] leading-relaxed mt-2">
                  홈 피드에서 마음에 드는 청년 정책의 북마크를 눌러주시면<br />
                  여기에 실시간 보관 및 캘린더에 연동됩니다.
                </p>
              </div>
            ) : (
              sortedScrappedPolicies.map(policy => {
                const isExpired = policy.ddayLabel === '마감됨';
                const pEmoji = policy.category === '주거' ? '🏠' : policy.category === '금융' ? '💰' : policy.category === '취업' ? '💼' : '✨';
                return (
                  <div
                    key={policy.id}
                    onClick={() => onSelectPolicy(policy)}
                    className={`bg-white border rounded-[22px] p-4.5 flex items-center justify-between gap-4 shadow-custom-sm hover:border-[#4F7CF7]/25 transition-premium cursor-pointer relative ${
                      isExpired ? 'opacity-60 bg-slate-50/50' : 'border-slate-100/85'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#EDF4FF] text-[#4F7CF7] text-[10px] font-[800]">
                          {pEmoji} {policy.category}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-[800] ${
                          isExpired ? 'bg-slate-200 text-slate-500' : 'bg-rose-50 text-rose-500'
                        }`}>
                          {policy.ddayLabel}
                        </span>
                      </div>
                      <h4 className="text-[14.5px] font-[850] text-slate-800 truncate mt-2 leading-none">
                        {policy.title}
                      </h4>
                      <p className="text-[12.5px] text-[#4F7CF7] font-[750] mt-1.5">
                        {policy.amountSummary}
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleScrap(policy.id);
                      }}
                      className="w-9 h-9 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-500 flex items-center justify-center shrink-0 cursor-pointer transition-premium"
                    >
                      <Bookmark className="w-4.5 h-4.5 fill-amber-500" />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* TAB 3: 신청 내역 (진행 중 혜택 현황 파이프라인) */}
        {activeSubTab === 'apply' && (
          <div className="space-y-4 animate-fade-up">
            {/* 누적 혜택 총 금액 요약 */}
            <div className="bg-gradient-to-br from-[#10B981] via-[#059669] to-[#047857] text-white p-4.5 rounded-[22px] shadow-custom-sm flex items-center justify-between relative overflow-hidden">
              <div className="absolute right-[-20px] bottom-[-20px] w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
              <div className="flex items-center gap-3">
                <Coins className="w-5 h-5 text-yellow-300" />
                <div>
                  <span className="text-[11px] text-white/80 font-bold block">누적 수혜 확정액</span>
                  <span className="text-[14px] font-[900] text-white tracking-tight">수혜 완료된 총 혜택금</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[19px] font-[950] text-yellow-300 tracking-tight block">
                  {totalBenefittedAmount ? `${(totalBenefittedAmount / 10000).toLocaleString()}만원` : '0원'}
                </span>
                <span className="text-[9.5px] text-emerald-100 font-semibold block mt-0.5">
                  * '수혜 중' 선택 시 실시간 합산
                </span>
              </div>
            </div>

            {appliedList.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-[24px] p-8 text-center shadow-custom-sm">
                <span className="text-[34px] block mb-2">🚀</span>
                <p className="text-[14px] font-[800] text-slate-800">신청 완료한 정책이 없어요.</p>
                <p className="text-[11.5px] text-slate-400 font-[600] leading-relaxed mt-2">
                  정책 공고 상세 페이지에서 '바로 신청하기'를 완료하고<br />
                  복귀 팝업에서 신청 완료를 체크하면 자동으로 수집됩니다.
                </p>
              </div>
            ) : (
              appliedList.map(item => {
                return (
                  <div
                    key={item.policyId}
                    className="bg-white border border-slate-100 rounded-[24px] p-4.5 shadow-custom-sm flex flex-col hover:border-[#4F7CF7]/15 transition-premium"
                  >
                    {/* Header line */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onSelectPolicy(item.policy)}>
                        <span className="px-2 py-0.5 rounded-md bg-[#EDF4FF] text-[#4F7CF7] text-[9.5px] font-[800]">
                          {item.policy.category}
                        </span>
                        <h4 className="text-[14px] font-[850] text-slate-800 truncate mt-1 leading-tight">
                          {item.policy.title}
                        </h4>
                      </div>

                      {/* Cancel option */}
                      <button
                        onClick={() => {
                          if (confirm('이 혜택 신청 내역을 내 보관함에서 삭제하고 관심 혜택 스크랩으로 원복할까요?')) {
                            onCancelApplication(item.policyId);
                          }
                        }}
                        className="w-7.5 h-7.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0 transition-premium cursor-pointer"
                        title="신청 취소 및 원복"
                      >
                        <Trash2 className="w-4 h-4 stroke-[2.2]" />
                      </button>
                    </div>

                    {/* Interactive Dropdown for Stage */}
                    <div className="grid grid-cols-2 gap-3 mb-3.5 border-t border-slate-50 pt-3">
                      <div>
                        <label className="block text-[10px] font-[800] text-slate-400 mb-1 tracking-wider uppercase">
                          지원 심사 단계
                        </label>
                        <select
                          value={item.status}
                          onChange={(e) => onUpdateAppliedStatus(item.policyId, e.target.value as AppliedPolicy['status'])}
                          className="w-full bg-[#F8FAFC] border border-slate-100 rounded-xl px-2.5 py-1.8 text-[12px] font-[800] text-slate-700 focus:outline-none focus:bg-white focus:border-[#4F7CF7]"
                        >
                          <option value="신청 완료">신청 완료</option>
                          <option value="서류 심사 중">서류 심사 중</option>
                          <option value="수혜 중">수혜 중</option>
                          <option value="종료">종료</option>
                        </select>
                      </div>
                      
                      <div className="flex flex-col justify-end text-right">
                        <span className="text-[10px] font-[800] text-slate-400 tracking-wider uppercase">예상 지원 혜택</span>
                        <span className="text-[13px] font-[800] text-[#4F7CF7] mt-0.5">{item.policy.amountSummary}</span>
                      </div>
                    </div>

                    {/* Elegant Memo Feature */}
                    <div className="bg-[#FAFBFD] border border-slate-100/50 rounded-xl p-3">
                      {editingMemoId === item.policyId ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={tempMemo}
                            onChange={(e) => setTempMemo(e.target.value)}
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[12px] font-[600] text-slate-700 focus:outline-none focus:border-[#4F7CF7]"
                            placeholder="메모를 작성해 주세요."
                          />
                          <button
                            onClick={() => handleSaveMemo(item.policyId)}
                            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[11.5px] font-bold rounded-lg shrink-0 cursor-pointer"
                          >
                            저장
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[11.5px] text-slate-500 font-[600] truncate flex-1 leading-normal">
                            {item.memo ? `📝 ${item.memo}` : '추가 메모 또는 신청 특이사항을 기록해 보세요.'}
                          </p>
                          <button
                            onClick={() => handleEditMemoStart(item.policyId, item.memo)}
                            className="text-slate-400 hover:text-[#4F7CF7] p-1 cursor-pointer transition-colors"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Sub settings option menu list (언제나 노출되어 편의 증진) */}
        <div className="bg-white border border-slate-100 rounded-[24px] p-4 shadow-custom-sm divide-y divide-slate-50">
          <div className="flex items-center justify-between py-3 cursor-pointer" onClick={() => alert('가상 기기 설정: 알림 수신 권한이 활성화되어 있습니다.')}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center">
                <Bell className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-[12.5px] text-slate-700 font-extrabold">앱 알림 / 푸시 권한 세부 설정</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex items-center justify-between py-3 cursor-pointer" onClick={() => alert('LifeFit 24시간 실시간 카카오 상담 연결을 모사합니다.')}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-[12.5px] text-slate-700 font-extrabold">고객센터 및 1:1 상담 카톡 문의</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex items-center justify-between py-3 cursor-pointer" onClick={() => alert('본 라이센스는 하이엔드 청년 혜택 분석 모의 프로토타입용 라이센스입니다.')}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center">
                <Shield className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-[12.5px] text-slate-700 font-extrabold">개인정보 처리 및 위치 기반 가입 약관</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex items-center justify-between py-3 cursor-pointer" onClick={() => alert('LifeFit App version: 1.0.5 (MVP Prototype)')}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center">
                <HelpCircle className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-[12.5px] text-slate-700 font-extrabold">서비스 정보 및 버전 정보</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* 프로필 편집 모달 */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-[fadeIn_0.2s_ease-out_forwards]">
          <div className="bg-white border border-slate-100 rounded-[24px] p-5 shadow-2xl max-h-[90vh] overflow-y-auto max-w-sm w-full mx-4 space-y-4 animate-[scaleUp_0.2s_ease-out_forwards]">
            <div className="flex items-center justify-between border-b border-slate-50 pb-2.5">
              <h4 className="text-[14px] font-[800] text-slate-800 flex items-center gap-2">
                <User className="w-4 h-4 text-[#4F7CF7]" />
                매칭 조건 변경/수정
              </h4>
              <button
                onClick={() => setShowEditProfileModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[2.2]" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Name & Birth Date */}
              <div className="grid grid-cols-2 gap-3 text-[13px] font-semibold">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">성명</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-[#4F7CF7] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">생년월일</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={e => setBirthDate(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-[#4F7CF7] focus:bg-white"
                    required
                  />
                </div>
              </div>

              {/* Region */}
              <div className="text-[13px] font-semibold">
                <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" /> 거주 주소
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={province}
                    onChange={e => {
                      setProvince(e.target.value);
                      setDistrict('');
                    }}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none"
                    required
                  >
                    <option value="">시/도 선택</option>
                    {REGIONS.map(r => (
                      <option key={r.province} value={r.province}>{r.province}</option>
                    ))}
                  </select>

                  <select
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none"
                    disabled={!province}
                    required
                  >
                    <option value="">구/군 선택</option>
                    {availableDistricts.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Job & Monthly Income */}
              <div className="grid grid-cols-2 gap-3 text-[13px] font-semibold">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-0.5">
                    <Briefcase className="w-3 h-3" /> 직업 구분
                  </label>
                  <select
                    value={jobStatus}
                    onChange={e => setJobStatus(e.target.value as UserProfile['jobStatus'])}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none"
                    required
                  >
                    <option value="">선택</option>
                    {JOB_STATUSES.map(job => (
                      <option key={job} value={job}>{job}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-0.5">
                    <Wallet className="w-3 h-3" /> 월 평균 소득 (세전)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="미입력"
                      value={income}
                      onChange={e => setIncome(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-100 rounded-xl pl-3 pr-8 py-2 text-slate-800 focus:outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">만원</span>
                  </div>
                </div>
              </div>

              {/* Housing, Household & Household Role */}
              <div className="grid grid-cols-3 gap-2 text-[12px] font-semibold">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">주거 형태</label>
                  <select
                    value={housing}
                    onChange={e => setHousing(e.target.value as UserProfile['housingType'])}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-1.5 py-2 text-slate-800 focus:outline-none"
                  >
                    <option value="">선택 안 함</option>
                    <option value="월세">월세</option>
                    <option value="전세">전세</option>
                    <option value="자가">자가</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">가구 형태</label>
                  <select
                    value={household}
                    onChange={e => setHousehold(e.target.value as UserProfile['householdType'])}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-1.5 py-2 text-slate-800 focus:outline-none"
                  >
                    <option value="">선택 안 함</option>
                    <option value="1인 가구">1인 가구</option>
                    <option value="부모님 동거">부모님 동거</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">세대 지위</label>
                  <select
                    value={householdRole}
                    onChange={e => setHouseholdRole(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl px-1.5 py-2 text-slate-800 focus:outline-none"
                  >
                    <option value="세대주">세대주</option>
                    <option value="세대원">세대원</option>
                  </select>
                </div>
              </div>

              {/* Interests Tags */}
              <div className="text-[13px] font-semibold pt-1">
                <label className="block text-[11px] font-bold text-slate-400 mb-2">관심사 카테고리 (다중 선택)</label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_TAGS.map(tag => {
                    const isSelected = selectedInterests.includes(tag);
                    const emoji = INTEREST_EMOJIS[tag] || '';
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleInterestToggle(tag)}
                        className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#EEF2FF] to-[#E2E8F0] border-[#4F7CF7] text-[#4F7CF7] shadow-sm font-extrabold ring-1 ring-[#4F7CF7]/20'
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100/80 hover:text-slate-600'
                        }`}
                      >
                        {emoji} {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save Button */}
              <button
                type="submit"
                disabled={!isFormValid}
                className={`w-full py-3.5 rounded-xl text-[14px] font-bold text-white shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  isFormValid 
                    ? 'bg-[#4F7CF7] hover:bg-[#3B66DF] shadow-[#4F7CF7]/15' 
                    : 'bg-slate-300 text-slate-100 cursor-not-allowed shadow-none'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                내 조건 수정
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
