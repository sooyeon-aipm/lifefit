import React, { useState } from 'react';
import { Sparkles, MapPin, User, Wallet, Briefcase, Heart, Check } from 'lucide-react';
import { UserProfile } from '../types';
import { REGION_DATA } from '../data/regions';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
  initialProfile?: UserProfile;
}

const JOB_OPTIONS = [
  { value: '취준생', label: '취업준비생 (구직중)' },
  { value: '재직자', label: '직장인 (재직자)' },
  { value: '대학생', label: '대학생 / 대학원생' },
  { value: '창업자', label: '청년 창업가' },
  { value: '프리랜서', label: '프리랜서' }
];

const INCOME_OPTIONS = [
  { label: '알바 소득 월 90만원 선', value: 90 },
  { label: '2,400만원 이하 (기준 중위소득 60%)', value: 140 },
  { label: '2,400만원 ~ 3,600만원', value: 250 },
  { label: '3,600만원 ~ 5,000만원', value: 400 },
  { label: '5,000만원 초과', value: 550 }
];

const INTEREST_OPTIONS = [
  { label: '🏠 주거', value: '주거' },
  { label: '💰 금융', value: '금융' },
  { label: '💼 취업', value: '취업' },
  { label: '🚀 창업', value: '창업' },
  { label: '🎓 교육', value: '교육' },
  { label: '🚍 교통', value: '교통' },
  { label: '❤️ 복지', value: '복지' },
  { label: '🎭 문화', value: '문화' },
  { label: '🏃 건강', value: '건강' },
  { label: '🌱 자기계발', value: '자기계발' }
];

export default function Onboarding({ onComplete, initialProfile }: OnboardingProps) {
  // 성명
  const [name, setName] = useState(initialProfile?.name || '');
  // 생년월일 & 나이
  const [birthDate, setBirthDate] = useState(initialProfile?.birthDate || '');
  const [ageInput, setAgeInput] = useState(initialProfile?.age ? String(initialProfile.age) : '');
  // 거주지역 2단계
  const [selectedProvince, setSelectedProvince] = useState(initialProfile?.regionProvince || '');
  const [selectedDistrict, setSelectedDistrict] = useState(initialProfile?.regionDistrict || '');
  // 직업 구분
  const [selectedJob, setSelectedJob] = useState(initialProfile?.jobStatus || '');
  // 월 평균 소득 (세전)
  const [incomeVal, setIncomeVal] = useState<string>(initialProfile?.incomeRange ? String(initialProfile.incomeRange) : '');
  // 주거 형태, 가구 형태, 세대 지위
  const [housingType, setHousingType] = useState<string>(initialProfile?.housingType || '');
  const [householdType, setHouseholdType] = useState<string>(initialProfile?.householdType || '');
  const [householdRole, setHouseholdRole] = useState<string>(initialProfile?.householdRole || '');
  // 관심사
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    initialProfile?.interests && initialProfile.interests.length > 0 
      ? initialProfile.interests 
      : ['취업', '교육', '교통']
  );

  const availableDistricts = REGION_DATA.find(r => r.province === selectedProvince)?.districts || ['전체'];

  const handleProvinceChange = (province: string) => {
    setSelectedProvince(province);
    const districts = REGION_DATA.find(r => r.province === province)?.districts || ['전체'];
    setSelectedDistrict(districts[0]);
  };

  const handleBirthDateChange = (val: string) => {
    setBirthDate(val);
    if (val) {
      const today = new Date();
      const bDate = new Date(val);
      let age = today.getFullYear() - bDate.getFullYear();
      const m = today.getMonth() - bDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
        age--;
      }
      if (age >= 0) {
        setAgeInput(String(age));
      }
    }
  };

  const handleInterestToggle = (val: string) => {
    if (selectedInterests.includes(val)) {
      setSelectedInterests(selectedInterests.filter(t => t !== val));
    } else {
      setSelectedInterests([...selectedInterests, val]);
    }
  };

  const isFormValid = name.trim() !== '' && ageInput.trim() !== '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    const age = Number(ageInput);

    const profile: UserProfile = {
      name: name.trim() || '사용자',
      birthDate: birthDate || '2001-01-01',
      age,
      regionProvince: selectedProvince,
      regionDistrict: selectedDistrict,
      jobStatus: selectedJob,
      incomeRange: incomeVal ? Number(incomeVal) : 0,
      housingType: housingType,
      householdType: householdType,
      householdRole: householdRole,
      interests: selectedInterests
    };

    onComplete(profile);
  };

  return (
    <div className="flex-1 bg-white flex flex-col p-5 overflow-y-auto scrollbar-none animate-fade-up">
      {/* Brand Header */}
      <div className="text-left mt-3 mb-6 px-1">
        <h1 className="text-[32px] font-[900] text-[#4F7CF7] tracking-tight flex items-center gap-1.5 mb-1.5">
          <Sparkles className="w-8 h-8 stroke-[2.8] text-[#4F7CF7] fill-[#4F7CF7]/10" />
          LifeFit
        </h1>
        <p className="text-[14.5px] text-slate-500 font-[600] tracking-tight">
          당신에게 딱 맞는 혜택을 AI가 찾아드립니다.
        </p>
      </div>

      {/* Onboarding Input Card */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
        <div className="bg-[#FAFBFD]/60 p-5 rounded-[24px] border border-slate-100 shadow-custom-sm space-y-4">
          
          {/* 1. Name */}
          <div>
            <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
              성명
            </label>
            <input
              type="text"
              placeholder="홍길동"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3.5 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium"
              required
            />
          </div>

          {/* 2. BirthDate & Age */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
                생년월일
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={e => handleBirthDateChange(e.target.value)}
                className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3 py-3 text-[13px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium"
                required
              />
            </div>
            <div>
              <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
                만 나이
              </label>
              <input
                type="number"
                placeholder="25"
                value={ageInput}
                onChange={e => setAgeInput(e.target.value)}
                className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium"
                required
              />
            </div>
          </div>

          {/* 3. Region (2-stage Province & District) */}
          <div>
            <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
              거주지역 (시/도 및 시/군/구)
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative">
                <select
                  value={selectedProvince}
                  onChange={e => handleProvinceChange(e.target.value)}
                  className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%231E293B' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '14px'
                  }}
                >
                  <option value="">시/도 선택</option>
                  {REGION_DATA.map(r => (
                    <option key={r.province} value={r.province}>{r.province}</option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <select
                  value={selectedDistrict}
                  onChange={e => setSelectedDistrict(e.target.value)}
                  className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%231E293B' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '14px'
                  }}
                >
                  <option value="">시/군/구 선택</option>
                  {availableDistricts.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4. Job Status & Income */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
                직업 구분
              </label>
              <div className="relative">
                <select
                  value={selectedJob}
                  onChange={e => setSelectedJob(e.target.value)}
                  className="w-full bg-white border border-slate-200/80 rounded-[14px] px-3 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%231E293B' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '14px'
                  }}
                >
                  <option value="">직업 선택</option>
                  {JOB_OPTIONS.map(job => (
                    <option key={job.value} value={job.value}>{job.value}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-[700] text-[#1E293B] mb-1.5">
                월 평균 소득 (세전)
              </label>
              <div className="relative">
                <input
                  type="number"
                  placeholder="예: 200"
                  value={incomeVal}
                  onChange={e => setIncomeVal(e.target.value)}
                  className="w-full bg-white border border-slate-200/80 rounded-[14px] pl-3 pr-8 py-3 text-[13.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] transition-premium"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-slate-400">만원</span>
              </div>
            </div>
          </div>

          {/* 5. Housing, Household & Household Role */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[12px] font-[700] text-[#1E293B] mb-1.5">
                주거 형태
              </label>
              <select
                value={housingType}
                onChange={e => setHousingType(e.target.value)}
                className="w-full bg-white border border-slate-200/80 rounded-[14px] px-2 py-3 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7]"
              >
                <option value="">선택</option>
                <option value="월세">월세</option>
                <option value="전세">전세</option>
                <option value="자가">자가</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-[700] text-[#1E293B] mb-1.5">
                가구 형태
              </label>
              <select
                value={householdType}
                onChange={e => setHouseholdType(e.target.value)}
                className="w-full bg-white border border-slate-200/80 rounded-[14px] px-2 py-3 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7]"
              >
                <option value="">선택</option>
                <option value="1인 가구">1인 가구</option>
                <option value="부모님 동거">부모님 동거</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-[700] text-[#1E293B] mb-1.5">
                세대 지위
              </label>
              <select
                value={householdRole}
                onChange={e => setHouseholdRole(e.target.value)}
                className="w-full bg-white border border-slate-200/80 rounded-[14px] px-2 py-3 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7]"
              >
                <option value="">선택</option>
                <option value="세대주">세대주</option>
                <option value="세대원">세대원</option>
              </select>
            </div>
          </div>

          {/* 6. Multi-select Interest Chips */}
          <div>
            <label className="block text-[13px] font-[700] text-[#1E293B] mb-2.5">
              관심사 선택 (다중 선택)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map(opt => {
                const isSelected = selectedInterests.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleInterestToggle(opt.value)}
                    className={`px-[12px] py-[8px] rounded-full text-[12.5px] font-[700] border transition-premium flex items-center gap-1 active-scale cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#EEF2FF] to-[#E2E8F0] border-[#4F7CF7] text-[#4F7CF7] shadow-sm font-extrabold ring-1 ring-[#4F7CF7]/20'
                        : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Submit Button */}
        <div className="mt-8 mb-4">
          <button
            type="submit"
            disabled={!isFormValid}
            className={`w-full py-4 rounded-[16px] text-[15.5px] font-[850] text-white shadow-custom-md transition-premium flex items-center justify-center gap-2 active-scale ${
              isFormValid
                ? 'bg-[#4F7CF7] hover:bg-[#3B66DF] cursor-pointer'
                : 'bg-slate-300 text-slate-100 cursor-not-allowed shadow-none'
            }`}
          >
            <Sparkles className="w-5 h-5 fill-white/10" />
            AI 추천 시작하기
          </button>
        </div>
      </form>
    </div>
  );
}
